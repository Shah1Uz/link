import { prisma } from "@/lib/prisma";
import { usernameRegex, isReservedUsername } from "@/lib/validations";
import {
  computeDynamicPriceQuote,
  getLiveExchangeMarket,
  getP2PVelocityBonusPct,
  recordPriceSnapshotTick,
  recordUsernameDemandSignal,
} from "@/lib/username-exchange";

export const USD_TO_UZS_RATE = 12800;

export function usdToUzs(usd: number): number {
  return Math.round((usd * USD_TO_UZS_RATE) / 5000) * 5000;
}

export type UsernameTier = "LEGENDARY" | "VIP" | "RARE" | "SHORT";
export type UsernameCategory = "SHORT" | "NUMERIC" | "REPEATING" | "BRAND";

export interface AutoRarityEvaluation {
  isPremium: boolean;
  price: number;
  priceUzs: number;
  tier: UsernameTier | null;
  category: UsernameCategory | null;
  reason: string | null;
}

export interface UsernameMarketplaceCheck {
  available: boolean;
  isCurrent?: boolean;
  isPrimary?: boolean;
  isPremium: boolean;
  ownedByUser: boolean;
  inAuction?: boolean;
  auctionId?: string | null;
  price: number;
  priceUzs: number;
  basePrice?: number;
  basePriceUzs?: number;
  change24hPct?: number;
  demandImpactPct?: number;
  cryptoImpactPct?: number;
  views24h?: number;
  tier: UsernameTier | string | null;
  category: UsernameCategory | string | null;
  source?: "CURATED" | "AUTO" | "FREE" | "P2P_AUCTION";
  listingId?: string | null;
  reasonCode?: "INVALID_FORMAT" | "RESERVED" | "TAKEN" | "SOLD" | "IN_AUCTION";
  message: string;
}

const PREMIUM_BRAND_KEYWORDS = new Set([
  "vip",
  "king",
  "boss",
  "crypto",
  "music",
  "news",
  "star",
  "gold",
  "shop",
  "club",
  "love",
  "game",
  "code",
  "tech",
  "uzbek",
  "tashkent",
  "studio",
  "creator",
  "luxury",
  "founder",
  "money",
  "invest",
  "media",
  "brand",
  "store",
  "alpha",
  "sigma",
  "omega",
  "uzbekistan",
]);

export const DEFAULT_SHOWCASE_USERNAMES: Array<{
  username: string;
  price: number;
  priceUzs: number;
  tier: UsernameTier;
  category: UsernameCategory;
  isFeatured?: boolean;
  notes?: string;
}> = [
  { username: "uz", price: 59, priceUzs: 750000, tier: "LEGENDARY", category: "SHORT", isFeatured: true, notes: "Milliy 2 harfli noyob manzil" },
  { username: "ai", price: 79, priceUzs: 1000000, tier: "LEGENDARY", category: "SHORT", isFeatured: true, notes: "Sun'iy intellekt va texnologiya brendi" },
  { username: "777", price: 29, priceUzs: 370000, tier: "VIP", category: "REPEATING", isFeatured: true, notes: "Omadli uch yetti kombinatsiyasi" },
  { username: "aaa", price: 25, priceUzs: 320000, tier: "VIP", category: "REPEATING", isFeatured: false, notes: "Uchta bir xil harfli manzil" },
  { username: "007", price: 35, priceUzs: 450000, tier: "VIP", category: "NUMERIC", isFeatured: true, notes: "Afsonaviy agent raqami" },
  { username: "vip", price: 29, priceUzs: 370000, tier: "VIP", category: "BRAND", isFeatured: true, notes: "Premium shaxsiy brend uchun" },
  { username: "pro", price: 25, priceUzs: 320000, tier: "SHORT", category: "SHORT", isFeatured: false, notes: "Mutaxassis va ekspertlar uchun" },
  { username: "dev", price: 25, priceUzs: 320000, tier: "SHORT", category: "SHORT", isFeatured: false, notes: "Dasturchilar uchun qisqa link" },
  { username: "top", price: 19, priceUzs: 245000, tier: "SHORT", category: "SHORT", isFeatured: false, notes: "Qisqa va esda qolarli nom" },
  { username: "king", price: 29, priceUzs: 370000, tier: "VIP", category: "BRAND", isFeatured: false, notes: "Liderlar uchun brend nom" },
  { username: "music", price: 25, priceUzs: 320000, tier: "RARE", category: "BRAND", isFeatured: false, notes: "Musiqachi va ijodkorlar uchun" },
  { username: "crypto", price: 39, priceUzs: 500000, tier: "VIP", category: "BRAND", isFeatured: true, notes: "Web3 va treyderlar uchun" },
  { username: "tashkent", price: 35, priceUzs: 450000, tier: "VIP", category: "BRAND", isFeatured: false, notes: "Poytaxt brendi" },
  { username: "7777", price: 19, priceUzs: 245000, tier: "RARE", category: "REPEATING", isFeatured: false, notes: "To'rtta bir xil raqam" },
  { username: "boss", price: 25, priceUzs: 320000, tier: "RARE", category: "BRAND", isFeatured: false, notes: "Biznes va rahbarlar uchun" },
  { username: "ok", price: 49, priceUzs: 625000, tier: "LEGENDARY", category: "SHORT", isFeatured: false, notes: "2 harfli universal manzil" },
];

/**
 * Evaluates Fragment-style automatic rarity pricing for any handle not overridden in DB.
 */
export function getAutoRareEvaluation(rawUsername: string): AutoRarityEvaluation {
  const clean = (rawUsername || "").trim().toLowerCase();
  if (!clean || !usernameRegex.test(clean)) {
    return { isPremium: false, price: 0, priceUzs: 0, tier: null, category: null, reason: null };
  }

  // 1. Two-character handles
  if (clean.length === 2) {
    const isRepeat = clean[0] === clean[1];
    return {
      isPremium: true,
      price: isRepeat ? 69 : 49,
      priceUzs: isRepeat ? 880000 : 625000,
      tier: "LEGENDARY",
      category: isRepeat ? "REPEATING" : "SHORT",
      reason: isRepeat ? "2 belgili takroriy noyob username" : "2 belgili ultra-qisqa username",
    };
  }

  // 2. Repeating single character (e.g. aaa, 777, 0000, zzzz)
  if (/^([a-z0-9])\1{2,}$/.test(clean)) {
    const price = clean.length === 3 ? 35 : 19;
    return {
      isPremium: true,
      price,
      priceUzs: usdToUzs(price),
      tier: clean.length === 3 ? "VIP" : "RARE",
      category: "REPEATING",
      reason: "Bir xil belgilardan iborat noyob username",
    };
  }

  // 3. Pure numeric 3-4 digits (e.g. 007, 100, 2026)
  if (/^\d{3,4}$/.test(clean)) {
    const price = clean.length === 3 ? 25 : 15;
    return {
      isPremium: true,
      price,
      priceUzs: usdToUzs(price),
      tier: "RARE",
      category: "NUMERIC",
      reason: "Qisqa raqamli noyob username",
    };
  }

  // 4. Short 3-character handles (e.g. pro, dev, ali)
  if (clean.length === 3) {
    const isBrand = PREMIUM_BRAND_KEYWORDS.has(clean);
    const price = isBrand ? 29 : 19;
    return {
      isPremium: true,
      price,
      priceUzs: usdToUzs(price),
      tier: isBrand ? "VIP" : "SHORT",
      category: isBrand ? "BRAND" : "SHORT",
      reason: "3 belgili qisqa premium username",
    };
  }

  // 5. High-value dictionary/brand keywords
  if (PREMIUM_BRAND_KEYWORDS.has(clean)) {
    return {
      isPremium: true,
      price: 29,
      priceUzs: usdToUzs(29),
      tier: "VIP",
      category: "BRAND",
      reason: "Brend toifadagi noyob username",
    };
  }

  return { isPremium: false, price: 0, priceUzs: 0, tier: null, category: null, reason: null };
}

/**
 * Authoritative username availability + marketplace rarity/price lookup.
 */
export async function checkUsernameMarketplaceStatus(
  rawUsername: string,
  currentUserId?: string | null,
  options?: { trackDemand?: boolean }
): Promise<UsernameMarketplaceCheck> {
  const clean = (rawUsername || "").trim().toLowerCase();

  if (!clean || !usernameRegex.test(clean)) {
    return {
      available: false,
      isPremium: false,
      ownedByUser: false,
      price: 0,
      priceUzs: 0,
      tier: null,
      category: null,
      reasonCode: "INVALID_FORMAT",
      message: "2-30 ta belgi: faqat harflar, raqamlar, '-' va '_' ruxsat etiladi",
    };
  }

  if (isReservedUsername(clean)) {
    return {
      available: false,
      isPremium: false,
      ownedByUser: false,
      price: 0,
      priceUzs: 0,
      tier: null,
      category: null,
      reasonCode: "RESERVED",
      message: "Bu manzil tizim tomonidan band qilingan",
    };
  }

  const [existingProfile, dbListing, existingHandle, activeAuction] = await Promise.all([
    prisma.profile.findUnique({
      where: { username: clean },
      select: { id: true, userId: true },
    }),
    prisma.premiumUsername.findUnique({
      where: { username: clean },
    }),
    prisma.userHandle.findUnique({
      where: { username: clean },
      select: { id: true, userId: true, source: true, tier: true },
    }),
    prisma.usernameAuction.findFirst({
      where: {
        username: clean,
        status: { in: ["ACTIVE", "AWAITING_PAYMENT"] },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (activeAuction) {
    const activePriceUzs =
      activeAuction.buyNowPriceUzs ||
      (activeAuction.currentBidUzs > 0 ? activeAuction.currentBidUzs : activeAuction.startPriceUzs);
    return {
      available: false,
      isPremium: true,
      ownedByUser: Boolean(currentUserId && activeAuction.sellerId === currentUserId),
      inAuction: true,
      auctionId: activeAuction.id,
      price: Math.max(1, Math.round(activePriceUzs / USD_TO_UZS_RATE)),
      priceUzs: activePriceUzs,
      tier: existingHandle?.tier || dbListing?.tier || "RARE",
      category: dbListing?.category || "BRAND",
      source: "P2P_AUCTION",
      reasonCode: "IN_AUCTION",
      message:
        currentUserId && activeAuction.sellerId === currentUserId
          ? "Sizning ushbu username'ingiz hozir P2P auksionda"
          : `Hozir P2P auksionda (${activePriceUzs.toLocaleString("ru-RU")} so'm)`,
    };
  }

  if (existingProfile) {
    if (currentUserId && existingProfile.userId === currentUserId) {
      return {
        available: true,
        isCurrent: true,
        isPrimary: true,
        isPremium: Boolean(dbListing),
        ownedByUser: true,
        price: dbListing?.price || 0,
        priceUzs: dbListing ? dbListing.priceUzs ?? usdToUzs(dbListing.price) : 0,
        tier: dbListing?.tier || null,
        category: dbListing?.category || null,
        source: dbListing ? "CURATED" : "FREE",
        listingId: dbListing?.id || null,
        message: "Sizning hozirgi asosiy username'ingiz",
      };
    }

    return {
      available: false,
      isPremium: Boolean(dbListing),
      ownedByUser: false,
      price: dbListing?.price || 0,
      priceUzs: dbListing ? dbListing.priceUzs ?? usdToUzs(dbListing.price) : 0,
      tier: dbListing?.tier || null,
      category: dbListing?.category || null,
      reasonCode: "TAKEN",
      message: "Bu username allaqachon band qilingan",
    };
  }

  if (existingHandle) {
    if (currentUserId && existingHandle.userId === currentUserId) {
      return {
        available: true,
        isCurrent: true,
        isPrimary: false,
        isPremium: Boolean(dbListing || existingHandle.source !== "PRO_ALIAS"),
        ownedByUser: true,
        price: dbListing?.price || 0,
        priceUzs: dbListing ? dbListing.priceUzs ?? usdToUzs(dbListing.price) : 0,
        tier: existingHandle.tier || dbListing?.tier || null,
        category: dbListing?.category || null,
        source: dbListing ? "CURATED" : "FREE",
        listingId: dbListing?.id || null,
        message: "Sizning qo'shimcha username slotlaringizdan biri — 1 klikda asosiy qilishingiz mumkin",
      };
    }

    return {
      available: false,
      isPremium: Boolean(dbListing),
      ownedByUser: false,
      price: dbListing?.price || 0,
      priceUzs: dbListing ? dbListing.priceUzs ?? usdToUzs(dbListing.price) : 0,
      tier: existingHandle.tier || dbListing?.tier || null,
      category: dbListing?.category || null,
      reasonCode: "TAKEN",
      message: "Bu username boshqa foydalanuvchi tomonidan kolleksiya qilingan",
    };
  }

  if (dbListing) {
    const priceUzs = dbListing.priceUzs ?? usdToUzs(dbListing.price);

    if (dbListing.status === "RESERVED") {
      return {
        available: false,
        isPremium: true,
        ownedByUser: false,
        price: dbListing.price,
        priceUzs,
        tier: dbListing.tier,
        category: dbListing.category,
        source: "CURATED",
        listingId: dbListing.id,
        reasonCode: "RESERVED",
        message: "Bu noyob username platforma tomonidan zahiralangan",
      };
    }

    if (dbListing.status === "SOLD") {
      if (currentUserId && dbListing.ownerId === currentUserId) {
        return {
          available: true,
          isPremium: true,
          ownedByUser: true,
          price: dbListing.price,
          priceUzs,
          tier: dbListing.tier,
          category: dbListing.category,
          source: "CURATED",
          listingId: dbListing.id,
          message: "Siz sotib olgan noyob username — bepul faollashtirishingiz mumkin!",
        };
      }
      return {
        available: false,
        isPremium: true,
        ownedByUser: false,
        price: dbListing.price,
        priceUzs,
        tier: dbListing.tier,
        category: dbListing.category,
        source: "CURATED",
        listingId: dbListing.id,
        reasonCode: "SOLD",
        message: "Bu noyob username boshqa foydalanuvchi tomonidan sotib olingan",
      };
    }

    // If price is explicitly set to 0 by Admin, treat as unlocked free override
    if (dbListing.price <= 0) {
      return {
        available: true,
        isPremium: false,
        ownedByUser: false,
        price: 0,
        priceUzs: 0,
        tier: null,
        category: null,
        source: "FREE",
        listingId: dbListing.id,
        message: "Username bo'sh va bepul!",
      };
    }

    if (options?.trackDemand) {
      void recordUsernameDemandSignal(clean, "SEARCH");
    }

    const [market, velocityPct] = await Promise.all([
      getLiveExchangeMarket(),
      getP2PVelocityBonusPct(),
    ]);
    const quote = computeDynamicPriceQuote(dbListing, market, velocityPct);

    return {
      available: true,
      isPremium: true,
      ownedByUser: false,
      price: quote.livePriceUsd,
      priceUzs: quote.livePriceUzs,
      basePrice: quote.basePriceUsd,
      basePriceUzs: quote.basePriceUzs,
      change24hPct: quote.change24hPct,
      demandImpactPct: quote.demandImpactPct,
      cryptoImpactPct: quote.cryptoImpactPct,
      views24h: quote.views24h,
      tier: dbListing.tier,
      category: dbListing.category,
      source: "CURATED",
      listingId: dbListing.id,
      message: `Noyob username (${dbListing.tier}) — bir martalik to'lov bilan sizniki bo'ladi`,
    };
  }

  const autoEval = getAutoRareEvaluation(clean);
  if (autoEval.isPremium) {
    const [market, velocityPct] = await Promise.all([
      getLiveExchangeMarket(),
      getP2PVelocityBonusPct(),
    ]);
    const quote = computeDynamicPriceQuote(
      {
        username: clean,
        price: autoEval.price,
        priceUzs: autoEval.priceUzs,
        status: "AVAILABLE",
      },
      market,
      velocityPct
    );
    return {
      available: true,
      isPremium: true,
      ownedByUser: false,
      price: quote.livePriceUsd,
      priceUzs: quote.livePriceUzs,
      basePrice: quote.basePriceUsd,
      basePriceUzs: quote.basePriceUzs,
      change24hPct: quote.change24hPct,
      demandImpactPct: quote.demandImpactPct,
      cryptoImpactPct: quote.cryptoImpactPct,
      views24h: 0,
      tier: autoEval.tier,
      category: autoEval.category,
      source: "AUTO",
      listingId: null,
      message: `${autoEval.reason} — bir martalik xarid bilan sizniki bo'ladi`,
    };
  }

  return {
    available: true,
    isPremium: false,
    ownedByUser: false,
    price: 0,
    priceUzs: 0,
    tier: null,
    category: null,
    source: "FREE",
    listingId: null,
    message: "Username bo'sh va bepul!",
  };
}

/**
 * Seeds starter showcase handles once when the marketplace catalog is empty.
 */
export async function ensureStarterShowcaseUsernames(): Promise<void> {
  try {
    const existingCount = await prisma.premiumUsername.count();
    if (existingCount > 0) return;

    const takenProfiles = await prisma.profile.findMany({
      where: { username: { in: DEFAULT_SHOWCASE_USERNAMES.map((d) => d.username) } },
      select: { username: true },
    });
    const takenSet = new Set(takenProfiles.map((p) => p.username.toLowerCase()));

    const toCreate = DEFAULT_SHOWCASE_USERNAMES.filter((d) => !takenSet.has(d.username));
    if (toCreate.length === 0) return;

    await prisma.premiumUsername.createMany({
      data: toCreate.map((item) => ({
        username: item.username,
        price: item.price,
        priceUzs: item.priceUzs,
        tier: item.tier,
        category: item.category,
        status: "AVAILABLE",
        isFeatured: Boolean(item.isFeatured),
        notes: item.notes || null,
      })),
      skipDuplicates: true,
    });
  } catch (err) {
    console.warn("Starter showcase usernames seed skipped:", err);
  }
}

/**
 * Idempotently completes a rare username order: marks order COMPLETED, marks PremiumUsername SOLD
 * to the buyer, cancels competing pending orders, and assigns the handle to the buyer's Profile.
 */
export async function fulfillPremiumUsernameOrder(
  orderId: string,
  options?: {
    stripeSessionId?: string | null;
    paymentReference?: string | null;
    adminNote?: string | null;
  }
) {
  const order = await prisma.premiumUsernameOrder.findUnique({
    where: { id: orderId },
    include: {
      user: {
        include: {
          profile: { select: { id: true, username: true } },
        },
      },
    },
  });

  if (!order) {
    throw new Error("Buyurtma topilmadi");
  }

  if (order.status === "COMPLETED") {
    return { alreadyCompleted: true, order };
  }

  const cleanUsername = order.username.trim().toLowerCase();

  const [takenProfile, dbListing] = await Promise.all([
    prisma.profile.findUnique({
      where: { username: cleanUsername },
      select: { id: true, userId: true },
    }),
    prisma.premiumUsername.findUnique({
      where: { username: cleanUsername },
    }),
  ]);

  if (takenProfile && takenProfile.userId !== order.userId) {
    throw new Error(`"@${cleanUsername}" allaqachon boshqa profilga biriktirilgan`);
  }

  if (dbListing && dbListing.status === "SOLD" && dbListing.ownerId && dbListing.ownerId !== order.userId) {
    throw new Error(`"@${cleanUsername}" allaqachon boshqa foydalanuvchi tomonidan sotib olingan`);
  }

  const autoEval = getAutoRareEvaluation(cleanUsername);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const updatedOrder = await tx.premiumUsernameOrder.update({
      where: { id: order.id },
      data: {
        status: "COMPLETED",
        completedAt: now,
        ...(options?.stripeSessionId !== undefined ? { stripeSessionId: options.stripeSessionId } : {}),
        ...(options?.paymentReference !== undefined ? { paymentReference: options.paymentReference } : {}),
        ...(options?.adminNote !== undefined ? { adminNote: options.adminNote } : {}),
      },
    });

    const listing = await tx.premiumUsername.upsert({
      where: { username: cleanUsername },
      update: {
        status: "SOLD",
        ownerId: order.userId,
        purchasedAt: now,
        ...(order.lockedUsdAmount ? { price: order.lockedUsdAmount } : {}),
        ...(order.lockedUzsAmount ? { priceUzs: order.lockedUzsAmount } : {}),
      },
      create: {
        username: cleanUsername,
        price: order.lockedUsdAmount ?? order.amount,
        priceUzs: order.lockedUzsAmount ?? usdToUzs(order.amount),
        tier: autoEval.tier || "RARE",
        category: autoEval.category || "BRAND",
        status: "SOLD",
        ownerId: order.userId,
        purchasedAt: now,
      },
    });

    await tx.premiumUsernameOrder.updateMany({
      where: {
        username: cleanUsername,
        id: { not: order.id },
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
        adminNote: "Bu username boshqa buyurtma orqali sotildi",
      },
    });

    if (order.user.profile) {
      const existingHandleCount = await tx.userHandle.count({
        where: { userId: order.userId },
      });
      const existingCurrent = order.user.profile.username.toLowerCase();

      if (existingCurrent === cleanUsername) {
        await tx.profile.update({
          where: { userId: order.userId },
          data: { primaryHandleSource: "PURCHASED" },
        });
      } else if (existingHandleCount < 3) {
        // Keep user's current primary handle active and add newly purchased collectible into extra slot!
        await tx.userHandle.upsert({
          where: { username: cleanUsername },
          update: {
            userId: order.userId,
            source: "PURCHASED",
            tier: autoEval.tier || dbListing?.tier || "RARE",
            isAttached: true,
            acquiredAt: now,
          },
          create: {
            userId: order.userId,
            username: cleanUsername,
            source: "PURCHASED",
            tier: autoEval.tier || dbListing?.tier || "RARE",
            isAttached: true,
            acquiredAt: now,
          },
        });
      } else {
        // All 3 extra slots are full -> replace primary handle cleanly
        await tx.profile.update({
          where: { userId: order.userId },
          data: {
            username: cleanUsername,
            primaryHandleSource: "PURCHASED",
          },
        });
      }
    } else {
      const createdProfile = await tx.profile.create({
        data: {
          userId: order.userId,
          username: cleanUsername,
          primaryHandleSource: "PURCHASED",
          displayName: order.user.name || cleanUsername,
          avatarUrl: order.user.avatar || undefined,
          category: "CREATOR",
          isPublished: true,
        },
      });
      await tx.theme.create({
        data: {
          profileId: createdProfile.id,
          backgroundColor: "#0d1117",
          backgroundType: "gradient",
          backgroundGradient: "linear-gradient(135deg, #0d1117 0%, #161b22 50%, #064e3b 100%)",
          buttonStyle: "rounded",
          buttonColor: "#10b981",
          buttonTextColor: "#042f2e",
          buttonBorderColor: "#34d399",
          buttonRadius: "16px",
          fontHeading: "Plus Jakarta Sans",
          textColor: "#f0fdf4",
          accentColor: "#10b981",
        },
      });
    }

    return { updatedOrder, listing };
  });

  void recordUsernameDemandSignal(cleanUsername, "PURCHASE");
  void recordPriceSnapshotTick({
    username: cleanUsername,
    priceUsd: result.listing.price,
    priceUzs: result.listing.priceUzs ?? usdToUzs(result.listing.price),
  });

  return {
    alreadyCompleted: false,
    order: result.updatedOrder,
    listing: result.listing,
  };
}
