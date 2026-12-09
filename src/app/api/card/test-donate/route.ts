import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthenticatedUser,
  isEmailInAdminAllowlist,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const testDonateSchema = z.object({
  targetUsername: z.string().trim().toLowerCase().max(60).optional(),
  amountUzs: z.number().int().min(1000).max(10000000).default(50000),
  donorName: z.string().trim().max(50).optional().default("Test Donator"),
  message: z.string().trim().max(240).optional().default("Ajoyib kontent uchun rahmat!"),
});

async function requireAdminContext() {
  const [baseUser, activeUser] = await Promise.all([
    getAuthenticatedUser({ ignoreWorkspaceSwitch: true }),
    getAuthenticatedUser(),
  ]);

  if (!baseUser || !activeUser) return null;

  const isAdmin =
    baseUser.role === "SUPER_ADMIN" ||
    baseUser.role === "ADMIN" ||
    isEmailInAdminAllowlist(baseUser.email);

  if (!isAdmin) return null;
  return { baseUser, activeUser };
}

/**
 * POST /api/card/test-donate
 * Admin-only helper that creates a real COMPLETED unclaimed ProfileDonation
 * so the admin can test the full 3D Gift Claim flow end-to-end.
 */
export async function POST(request: NextRequest) {
  try {
    const ctx = await requireAdminContext();
    if (!ctx) {
      return NextResponse.json(
        { error: "Faqat adminlar test donat yubora oladi." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = testDonateSchema.safeParse({
      targetUsername: body.targetUsername || undefined,
      amountUzs: Number(body.amountUzs || 50000),
      donorName: body.donorName || "Test Donator",
      message: body.message || "Ajoyib kontent uchun rahmat!",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Noto'g'ri ma'lumot" },
        { status: 400 }
      );
    }

    const { targetUsername, amountUzs, donorName, message } = parsed.data;

    const targetProfile = targetUsername
      ? await prisma.profile.findUnique({
          where: { username: targetUsername },
          select: { id: true, userId: true, username: true, cardBalanceUzs: true },
        })
      : ctx.activeUser.profile
        ? await prisma.profile.findUnique({
            where: { id: ctx.activeUser.profile.id },
            select: { id: true, userId: true, username: true, cardBalanceUzs: true },
          })
        : null;

    if (!targetProfile) {
      return NextResponse.json(
        { error: targetUsername ? `@${targetUsername} profili topilmadi` : "Profil topilmadi" },
        { status: 404 }
      );
    }

    const now = new Date();
    const donation = await prisma.$transaction(async (tx) => {
      const created = await tx.profileDonation.create({
        data: {
          profileId: targetProfile.id,
          recipientUserId: targetProfile.userId,
          grossAmountUzs: amountUzs,
          commissionPercent: 0,
          platformFeeUzs: 0,
          netCreatorUzs: amountUzs,
          donorName: donorName || "Test Donator",
          message: message || null,
          paymentMethod: "TEST",
          paymentReference: `TEST_${Date.now()}`,
          status: "COMPLETED",
          completedAt: now,
          claimedAt: null,
        },
      });

      await tx.profile.update({
        where: { id: targetProfile.id },
        data: {
          cardBalanceUzs: { increment: amountUzs },
          cardTotalDonatedUzs: { increment: amountUzs },
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        isSelf: targetProfile.id === ctx.activeUser.profile?.id,
        targetUsername: targetProfile.username,
        donation: {
          id: donation.id,
          netCreatorUzs: donation.netCreatorUzs,
          donorName: donation.donorName,
          message: donation.message,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/card/test-donate error:", error);
    return NextResponse.json(
      { error: "Test donat yuborib bo'lmadi" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/card/test-donate
 * Admin-only cleanup: removes all TEST donations on the active profile and subtracts their balance.
 */
export async function DELETE() {
  try {
    const ctx = await requireAdminContext();
    if (!ctx || !ctx.activeUser.profile) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const profileId = ctx.activeUser.profile.id;
    const testDonations = await prisma.profileDonation.findMany({
      where: { profileId, paymentMethod: "TEST" },
      select: { id: true, netCreatorUzs: true },
    });

    if (testDonations.length === 0) {
      return NextResponse.json({ success: true, removedCount: 0, revertedUzs: 0 });
    }

    const totalTestUzs = testDonations.reduce((sum, d) => sum + d.netCreatorUzs, 0);

    await prisma.$transaction(async (tx) => {
      await tx.profileDonation.deleteMany({
        where: { id: { in: testDonations.map((d) => d.id) } },
      });

      const current = await tx.profile.findUnique({
        where: { id: profileId },
        select: { cardBalanceUzs: true, cardTotalDonatedUzs: true },
      });

      if (current) {
        await tx.profile.update({
          where: { id: profileId },
          data: {
            cardBalanceUzs: Math.max(0, current.cardBalanceUzs - totalTestUzs),
            cardTotalDonatedUzs: Math.max(0, current.cardTotalDonatedUzs - totalTestUzs),
          },
        });
      }
    });

    return NextResponse.json({
      success: true,
      removedCount: testDonations.length,
      revertedUzs: totalTestUzs,
    });
  } catch (error) {
    console.error("DELETE /api/card/test-donate error:", error);
    return NextResponse.json(
      { error: "Test donatlarni tozalab bo'lmadi" },
      { status: 500 }
    );
  }
}
