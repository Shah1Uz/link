import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, ensureUserProfile } from "@/lib/auth";
import { getClickConfig } from "@/lib/click";
import { getLiveExchangeMarket } from "@/lib/username-exchange";
import {
  detectCardBrand,
  formatMaskedCardNumber,
  getCardPlatformSettings,
  normalizeCardNumber,
  parseCardBadges,
  validateLuhnCardNumber,
} from "@/lib/creator-card";

export const dynamic = "force-dynamic";

const cardDesignSchema = z.object({
  cardEnabled: z.boolean().optional(),
  cardShowBalance: z.boolean().optional(),
  cardPreset: z
    .enum(["minimal", "obsidian", "emerald", "gold", "ocean", "crimson", "custom"])
    .optional(),
  cardBgColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  cardBgSecondary: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  cardTextColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  cardPattern: z
    .enum(["none", "butterfly", "diamond", "crown", "star", "sparkle"])
    .optional(),
  cardBadges: z.array(z.string().max(8)).max(3).optional(),
  cardCurrencyMode: z.enum(["UZS", "UZS_USD"]).optional(),
});

const payoutCardSchema = z.object({
  cardNumber: z.string().min(12).max(26),
  cardHolderName: z.string().trim().min(2).max(60),
});

async function resolveUserProfile(user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>) {
  const userWithProfile = await ensureUserProfile(user);
  if (userWithProfile?.profile) {
    return userWithProfile.profile;
  }
  return prisma.profile.findUnique({ where: { userId: user.id } });
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const [cardSettings, payoutAccount, donations, payouts, market] = await Promise.all([
      getCardPlatformSettings(),
      prisma.creatorPayoutAccount.findUnique({
        where: { userId: user.id },
      }),
      prisma.profileDonation.findMany({
        where: { profileId: profile.id, status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 30,
      }),
      prisma.cardPayoutRequest.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      getLiveExchangeMarket().catch(() => null),
    ]);

    const fullProfile = await prisma.profile.findUnique({
      where: { id: profile.id },
      select: {
        id: true,
        username: true,
        displayName: true,
        cardEnabled: true,
        cardBalanceUzs: true,
        cardTotalDonatedUzs: true,
        cardShowBalance: true,
        cardPreset: true,
        cardBgColor: true,
        cardBgSecondary: true,
        cardTextColor: true,
        cardPattern: true,
        cardBadgesJson: true,
        cardCurrencyMode: true,
      },
    });

    const clickCfg = getClickConfig();

    return NextResponse.json({
      profile: fullProfile
        ? {
            ...fullProfile,
            cardBadges: parseCardBadges(fullProfile.cardBadgesJson),
          }
        : null,
      payoutAccount: payoutAccount
        ? {
            id: payoutAccount.id,
            maskedNumber: formatMaskedCardNumber(payoutAccount.cardNumber),
            cardLast4: payoutAccount.cardLast4,
            cardBrand: payoutAccount.cardBrand,
            cardHolderName: payoutAccount.cardHolderName,
            updatedAt: payoutAccount.updatedAt,
          }
        : null,
      donations,
      payouts,
      platform: {
        commissionPercent: cardSettings.commissionPercent,
        minPayoutUzs: cardSettings.minPayoutUzs,
        clickConfigured: clickCfg.configured,
        usdUzsRate: market?.usdUzsRate || 12800,
      },
    });
  } catch (error) {
    console.error("Load creator card error:", error);
    return NextResponse.json({ error: "Karta ma'lumotlarini yuklab bo'lmadi" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    const body = await request.json();

    // Update payout card (Uzcard / Humo / Visa / Mastercard)
    if (body.action === "SAVE_PAYOUT_CARD") {
      const parsed = payoutCardSchema.safeParse({
        cardNumber: body.cardNumber,
        cardHolderName: body.cardHolderName,
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Karta raqami va karta egasining ismini to'g'ri kiriting" },
          { status: 400 }
        );
      }

      const cleanDigits = normalizeCardNumber(parsed.data.cardNumber);
      if (!validateLuhnCardNumber(cleanDigits)) {
        return NextResponse.json(
          { error: "Karta raqami noto'g'ri (16 ta raqamli Uzcard, Humo yoki Visa kiriting)" },
          { status: 400 }
        );
      }

      const brand = detectCardBrand(cleanDigits);
      const last4 = cleanDigits.slice(-4);
      const holder = parsed.data.cardHolderName.toUpperCase();

      const saved = await prisma.creatorPayoutAccount.upsert({
        where: { userId: user.id },
        update: {
          cardNumber: cleanDigits,
          cardLast4: last4,
          cardBrand: brand,
          cardHolderName: holder,
        },
        create: {
          userId: user.id,
          cardNumber: cleanDigits,
          cardLast4: last4,
          cardBrand: brand,
          cardHolderName: holder,
        },
      });

      return NextResponse.json({
        success: true,
        payoutAccount: {
          id: saved.id,
          maskedNumber: formatMaskedCardNumber(saved.cardNumber),
          cardLast4: saved.cardLast4,
          cardBrand: saved.cardBrand,
          cardHolderName: saved.cardHolderName,
          updatedAt: saved.updatedAt,
        },
        message: `${brand} (*${last4}) pul chiqarish kartasi xavfsiz saqlandi!`,
      });
    }

    // Update public card toggle & appearance
    const parsedDesign = cardDesignSchema.safeParse(body);
    if (!parsedDesign.success) {
      return NextResponse.json({ error: "Karta sozlamalari noto'g'ri formatda" }, { status: 400 });
    }

    const d = parsedDesign.data;
    const updateData: Record<string, any> = {};
    if (d.cardEnabled !== undefined) updateData.cardEnabled = d.cardEnabled;
    if (d.cardShowBalance !== undefined) updateData.cardShowBalance = d.cardShowBalance;
    if (d.cardPreset !== undefined) updateData.cardPreset = d.cardPreset;
    if (d.cardBgColor !== undefined) updateData.cardBgColor = d.cardBgColor;
    if (d.cardBgSecondary !== undefined) updateData.cardBgSecondary = d.cardBgSecondary;
    if (d.cardTextColor !== undefined) updateData.cardTextColor = d.cardTextColor;
    if (d.cardPattern !== undefined) updateData.cardPattern = d.cardPattern;
    if (d.cardBadges !== undefined) {
      updateData.cardBadgesJson = JSON.stringify(d.cardBadges.slice(0, 3));
    }
    if (d.cardCurrencyMode !== undefined) updateData.cardCurrencyMode = d.cardCurrencyMode;

    const updated = await prisma.profile.update({
      where: { id: profile.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        displayName: true,
        cardEnabled: true,
        cardBalanceUzs: true,
        cardTotalDonatedUzs: true,
        cardShowBalance: true,
        cardPreset: true,
        cardBgColor: true,
        cardBgSecondary: true,
        cardTextColor: true,
        cardPattern: true,
        cardBadgesJson: true,
        cardCurrencyMode: true,
      },
    });

    return NextResponse.json({
      success: true,
      profile: {
        ...updated,
        cardBadges: parseCardBadges(updated.cardBadgesJson),
      },
    });
  } catch (error: any) {
    console.error("Update creator card error:", error);
    return NextResponse.json({ error: error.message || "Saqlashda xatolik" }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    const body = await request.json();

    if (body.action !== "WITHDRAW") {
      return NextResponse.json({ error: "Noto'g'ri amal" }, { status: 400 });
    }

    const payoutAccount = await prisma.creatorPayoutAccount.findUnique({
      where: { userId: user.id },
    });
    if (!payoutAccount) {
      return NextResponse.json(
        { error: "Avval pul yechiladigan Uzcard, Humo yoki Visa kartangizni saqlang" },
        { status: 400 }
      );
    }

    const { minPayoutUzs } = await getCardPlatformSettings();
    const amountUzs = Math.round(Number(body.amountUzs || 0));

    if (!Number.isFinite(amountUzs) || amountUzs < minPayoutUzs) {
      return NextResponse.json(
        { error: `Minimal yechish summasi ${minPayoutUzs.toLocaleString("ru-RU")} so'm` },
        { status: 400 }
      );
    }

    const payoutRequest = await prisma.$transaction(async (tx) => {
      const deducted = await tx.profile.updateMany({
        where: {
          id: profile.id,
          cardBalanceUzs: { gte: amountUzs },
        },
        data: {
          cardBalanceUzs: { decrement: amountUzs },
        },
      });

      if (deducted.count === 0) {
        throw new Error("Kartadagi balans yetarli emas");
      }

      return tx.cardPayoutRequest.create({
        data: {
          userId: user.id,
          profileId: profile.id,
          amountUzs,
          cardNumber: payoutAccount.cardNumber,
          cardLast4: payoutAccount.cardLast4,
          cardBrand: payoutAccount.cardBrand,
          cardHolderName: payoutAccount.cardHolderName,
          status: "PENDING",
        },
      });
    });

    return NextResponse.json({
      success: true,
      payoutRequest,
      message: `${amountUzs.toLocaleString("ru-RU")} so'm ${payoutAccount.cardBrand} (*${payoutAccount.cardLast4}) kartangizga yechish uchun yuborildi!`,
    });
  } catch (error: any) {
    console.error("Card withdraw error:", error);
    return NextResponse.json({ error: error.message || "Yechishda xatolik" }, { status: 400 });
  }
}
