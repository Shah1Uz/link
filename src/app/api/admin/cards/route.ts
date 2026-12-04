import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/lib/auth";
import { getCardPlatformSettings } from "@/lib/creator-card";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const [settings, completedDonations, payouts, activeCardsCount] = await Promise.all([
      getCardPlatformSettings(),
      prisma.profileDonation.findMany({
        where: { status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 100,
        include: {
          profile: {
            select: { id: true, username: true, displayName: true },
          },
        },
      }),
      prisma.cardPayoutRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              profile: { select: { username: true, displayName: true } },
            },
          },
        },
      }),
      prisma.profile.count({ where: { cardEnabled: true } }),
    ]);

    const totalDonationsUzs = completedDonations.reduce((s, d) => s + d.grossAmountUzs, 0);
    const totalPlatformFeeUzs = completedDonations.reduce((s, d) => s + d.platformFeeUzs, 0);
    const totalNetCreatorUzs = completedDonations.reduce((s, d) => s + d.netCreatorUzs, 0);
    const pendingPayouts = payouts.filter((p) => p.status === "PENDING");
    const pendingPayoutsUzs = pendingPayouts.reduce((s, p) => s + p.amountUzs, 0);

    return NextResponse.json({
      settings,
      metrics: {
        activeCardsCount,
        totalDonationsCount: completedDonations.length,
        totalDonationsUzs,
        totalPlatformFeeUzs,
        totalNetCreatorUzs,
        pendingPayoutsCount: pendingPayouts.length,
        pendingPayoutsUzs,
      },
      donations: completedDonations,
      payouts,
    });
  } catch (error) {
    console.error("Admin fetch cards error:", error);
    return NextResponse.json({ error: "Karta statistikasi yuklanmadi" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await verifyAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await request.json();

    if (body.action === "UPDATE_SETTINGS") {
      const commissionPercent = Math.max(
        0,
        Math.min(30, Math.round(Number(body.commissionPercent ?? 10)))
      );
      const minPayoutUzs = Math.max(
        5000,
        Math.min(5000000, Math.round(Number(body.minPayoutUzs ?? 20000)))
      );

      await prisma.platformSettings.upsert({
        where: { id: "default" },
        update: {
          cardCommissionPercent: commissionPercent,
          cardMinPayoutUzs: minPayoutUzs,
        },
        create: {
          id: "default",
          cardCommissionPercent: commissionPercent,
          cardMinPayoutUzs: minPayoutUzs,
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: admin.id,
          adminEmail: admin.email,
          action: "CARD_DONATE_SETTINGS_UPDATED",
          targetResource: "PLATFORM_SETTINGS",
          targetId: "default",
          details: JSON.stringify({ commissionPercent, minPayoutUzs }),
        },
      });

      return NextResponse.json({
        success: true,
        settings: { commissionPercent, minPayoutUzs },
      });
    }

    if (body.payoutId && (body.action === "APPROVE_PAYOUT" || body.action === "REJECT_PAYOUT")) {
      const payoutId = String(body.payoutId);
      const existing = await prisma.cardPayoutRequest.findUnique({
        where: { id: payoutId },
      });
      if (!existing) {
        return NextResponse.json({ error: "Payout so'rovi topilmadi" }, { status: 404 });
      }
      if (existing.status !== "PENDING") {
        return NextResponse.json({ error: "Bu so'rov allaqachon ko'rib chiqilgan" }, { status: 400 });
      }

      const now = new Date();
      const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() || null : null;
      const paymentRef =
        typeof body.paymentRef === "string" ? body.paymentRef.trim() || null : null;

      if (body.action === "APPROVE_PAYOUT") {
        const updated = await prisma.$transaction(async (tx) => {
          const claimed = await tx.cardPayoutRequest.updateMany({
            where: { id: payoutId, status: "PENDING" },
            data: {
              status: "PAID",
              processedAt: now,
              paymentRef: paymentRef || `ADMIN-${admin.id.slice(0, 6)}`,
              adminNote: adminNote || "Kartaga o'tkazildi",
            },
          });
          if (claimed.count === 0) throw new Error("Allaqachon tasdiqlangan");

          await tx.notification
            .create({
              data: {
                userId: existing.userId,
                title: `${existing.amountUzs.toLocaleString("ru-RU")} so'm kartangizga o'tkazildi`,
                message: `${existing.cardBrand} (*${existing.cardLast4}) kartangizga payout muvaffaqiyatli yuborildi.`,
                type: "SUCCESS",
                link: "/dashboard/card",
              },
            })
            .catch(() => {});

          return tx.cardPayoutRequest.findUnique({ where: { id: payoutId } });
        });

        await prisma.adminAuditLog.create({
          data: {
            adminId: admin.id,
            adminEmail: admin.email,
            action: "CARD_PAYOUT_APPROVED",
            targetResource: "CARD_PAYOUT_REQUEST",
            targetId: payoutId,
            details: JSON.stringify({
              userId: existing.userId,
              amountUzs: existing.amountUzs,
              cardLast4: existing.cardLast4,
            }),
          },
        });

        return NextResponse.json({ success: true, payout: updated });
      }

      // REJECT_PAYOUT -> atomically refund back to Profile.cardBalanceUzs
      const rejected = await prisma.$transaction(async (tx) => {
        const claimed = await tx.cardPayoutRequest.updateMany({
          where: { id: payoutId, status: "PENDING" },
          data: {
            status: "REJECTED",
            processedAt: now,
            adminNote: adminNote || "Rad etildi — mablag' karta balansiga qaytarildi",
          },
        });
        if (claimed.count === 0) throw new Error("Allaqachon ko'rib chiqilgan");

        await tx.profile.update({
          where: { id: existing.profileId },
          data: {
            cardBalanceUzs: { increment: existing.amountUzs },
          },
        });

        await tx.notification
          .create({
            data: {
              userId: existing.userId,
              title: "Pul yechish so'rovi qaytarildi",
              message: `${existing.amountUzs.toLocaleString("ru-RU")} so'm kartadagi balansingizga qaytarildi. ${adminNote || ""}`,
              type: "WARNING",
              link: "/dashboard/card",
            },
          })
          .catch(() => {});

        return tx.cardPayoutRequest.findUnique({ where: { id: payoutId } });
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: admin.id,
          adminEmail: admin.email,
          action: "CARD_PAYOUT_REJECTED",
          targetResource: "CARD_PAYOUT_REQUEST",
          targetId: payoutId,
          details: JSON.stringify({
            userId: existing.userId,
            amountUzs: existing.amountUzs,
          }),
        },
      });

      return NextResponse.json({ success: true, payout: rejected });
    }

    return NextResponse.json({ error: "Noto'g'ri so'rov" }, { status: 400 });
  } catch (error: any) {
    console.error("Admin card action error:", error);
    return NextResponse.json({ error: error.message || "Xatolik" }, { status: 400 });
  }
}
