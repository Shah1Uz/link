import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { buildClickCheckoutUrl, getClickConfig } from "@/lib/click";
import {
  calculateDonateCommission,
  getCardPlatformSettings,
} from "@/lib/creator-card";

export const dynamic = "force-dynamic";

const donateSchema = z.object({
  username: z.string().trim().min(2).max(60),
  amountUzs: z.number().int().min(5000).max(50000000),
  donorName: z.string().trim().max(50).optional().nullable(),
  message: z.string().trim().max(240).optional().nullable(),
});

function resolveRequestOrigin(req: NextRequest): string {
  const originHeader = req.headers.get("origin");
  if (originHeader) return originHeader.replace(/\/+$/, "");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  }

  return (process.env.NEXT_PUBLIC_APP_URL || "https://biospace.site").replace(/\/+$/, "");
}

export async function GET(request: NextRequest) {
  try {
    const clickTx = request.nextUrl.searchParams.get("click_tx")?.trim();
    const username = request.nextUrl.searchParams.get("username")?.trim().toLowerCase();

    if (clickTx) {
      const tx = await prisma.clickTransaction.findUnique({
        where: { merchantTransId: clickTx },
        select: {
          merchantTransId: true,
          purpose: true,
          amount: true,
          status: true,
        },
      });
      return NextResponse.json({
        clickTransaction: tx,
        paid: tx?.status === "PAID",
      });
    }

    if (username) {
      const profile = await prisma.profile.findUnique({
        where: { username },
        select: {
          cardEnabled: true,
          cardBalanceUzs: true,
          cardTotalDonatedUzs: true,
          cardShowBalance: true,
        },
      });
      if (!profile) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json({
        cardEnabled: profile.cardEnabled,
        cardBalanceUzs: profile.cardShowBalance ? profile.cardBalanceUzs : null,
        cardShowBalance: profile.cardShowBalance,
      });
    }

    return NextResponse.json({ error: "click_tx or username required" }, { status: 400 });
  } catch (error) {
    console.error("Card donate status check error:", error);
    return NextResponse.json({ error: "Status check failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = donateSchema.safeParse({
      username: body.username,
      amountUzs: Number(body.amountUzs),
      donorName: body.donorName || null,
      message: body.message || null,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Donat summasi kamida 5 000 so'm bo'lishi kerak" },
        { status: 400 }
      );
    }

    const cleanUsername = parsed.data.username.toLowerCase();
    const profile = await prisma.profile.findUnique({
      where: { username: cleanUsername },
      select: {
        id: true,
        userId: true,
        username: true,
        displayName: true,
        isPublished: true,
        cardEnabled: true,
        user: { select: { isBanned: true, isSuspended: true } },
      },
    });

    if (!profile || !profile.isPublished || profile.user.isBanned || profile.user.isSuspended) {
      return NextResponse.json({ error: "Profil topilmadi" }, { status: 404 });
    }

    if (!profile.cardEnabled) {
      return NextResponse.json({ error: "Bu foydalanuvchi karta bo'limini yoqmagan" }, { status: 400 });
    }

    const clickCfg = getClickConfig();
    if (!clickCfg.configured) {
      return NextResponse.json(
        { error: "Click to'lov tizimi hozircha sozlanmagan" },
        { status: 400 }
      );
    }

    const { commissionPercent } = await getCardPlatformSettings();
    const { grossAmountUzs, platformFeeUzs, netCreatorUzs } = calculateDonateCommission(
      parsed.data.amountUzs,
      commissionPercent
    );

    const suffix = Math.floor(1000 + Math.random() * 9000);
    const merchantTransId = `DON_${Date.now()}_${suffix}`;

    const donation = await prisma.$transaction(async (tx) => {
      const createdDonation = await tx.profileDonation.create({
        data: {
          profileId: profile.id,
          recipientUserId: profile.userId,
          grossAmountUzs,
          commissionPercent,
          platformFeeUzs,
          netCreatorUzs,
          donorName: parsed.data.donorName || null,
          message: parsed.data.message || null,
          paymentMethod: "CLICK",
          clickMerchantTxId: merchantTransId,
          status: "PENDING",
        },
      });

      await tx.clickTransaction.create({
        data: {
          userId: profile.userId,
          merchantTransId,
          purpose: "PROFILE_DONATION",
          billingCycle: "monthly",
          amount: grossAmountUzs,
          currency: "UZS",
          status: "PENDING",
          metadata: JSON.stringify({
            kind: "PROFILE_DONATION",
            donationId: createdDonation.id,
            profileId: profile.id,
            username: profile.username,
          }),
        },
      });

      return createdDonation;
    });

    const origin = resolveRequestOrigin(request);
    const returnUrl = `${origin}/${encodeURIComponent(profile.username)}?donate_tx=${encodeURIComponent(
      merchantTransId
    )}`;
    const checkoutUrl = buildClickCheckoutUrl({
      merchantTransId,
      amountUzs: grossAmountUzs,
      returnUrl,
    });

    return NextResponse.json({
      success: true,
      mode: "CLICK",
      checkoutUrl,
      merchantTransId,
      donationId: donation.id,
      amountUzs: grossAmountUzs,
    });
  } catch (error: any) {
    console.error("Create profile donation error:", error);
    return NextResponse.json(
      { error: error.message || "Donat to'lovini yaratib bo'lmadi" },
      { status: 400 }
    );
  }
}
