import { prisma } from "@/lib/prisma";
import { isPremiumTier } from "@/lib/utils";
import { isReservedUsername, usernameRegex } from "@/lib/validations";
import { checkUsernameMarketplaceStatus, usdToUzs } from "@/lib/premium-usernames";

export const MAX_EXTRA_USERNAMES = 3;
export const MIN_AUCTION_START_UZS = 10000;
export const MAX_AUCTION_PRICE_UZS = 500_000_000;
export const AUCTION_ANTI_SNIPE_WINDOW_MS = 5 * 60 * 1000;
export const DEFAULT_COMMISSION_PERCENT = 10;
export const ALLOWED_AUCTION_HOURS = [24, 72, 168] as const;

export const ELIGIBLE_RESALE_SOURCES = new Set([
  "PURCHASED",
  "AUCTION_WIN",
  "ADMIN_GRANT",
  "PRO_ALIAS",
]);

function computeMinIncrement(startOrCurrentUzs: number): number {
  const pct5 = Math.round((startOrCurrentUzs * 0.05) / 1000) * 1000;
  return Math.max(5000, pct5);
}

/**
 * Ensures any previously purchased PremiumUsername rows owned by this user
 * (that aren't currently the user's primary Profile.username) are synced into UserHandle.
 */
export async function syncUserHandlesForUser(userId: string): Promise<void> {
  const [profile, soldOwned, existingHandles] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { id: true, username: true, primaryHandleSource: true },
    }),
    prisma.premiumUsername.findMany({
      where: { ownerId: userId, status: "SOLD" },
      orderBy: { purchasedAt: "asc" },
    }),
    prisma.userHandle.findMany({
      where: { userId },
      select: { id: true, username: true },
    }),
  ]);

  const primaryLower = profile?.username?.toLowerCase() || "";
  const existingSet = new Set(existingHandles.map((h) => h.username.toLowerCase()));

  // If the current primary handle corresponds to a SOLD PremiumUsername owned by this user, ensure source reflects PURCHASED
  if (
    profile &&
    profile.primaryHandleSource === "FREE" &&
    soldOwned.some((s) => s.username.toLowerCase() === primaryLower)
  ) {
    await prisma.profile
      .update({
        where: { id: profile.id },
        data: { primaryHandleSource: "PURCHASED" },
      })
      .catch(() => {});
  }

  let availableCapacity = Math.max(0, MAX_EXTRA_USERNAMES - existingHandles.length);
  for (const item of soldOwned) {
    if (availableCapacity <= 0) break;
    const uname = item.username.toLowerCase();
    if (uname === primaryLower || existingSet.has(uname)) continue;

    try {
      await prisma.userHandle.create({
        data: {
          userId,
          username: uname,
          source: "PURCHASED",
          tier: item.tier,
          isAttached: true,
          acquiredAt: item.purchasedAt || item.createdAt,
        },
      });
      existingSet.add(uname);
      availableCapacity -= 1;
    } catch {
      // Ignore unique conflict if claimed elsewhere
    }
  }
}

/**
 * Lazily finalizes any expired ACTIVE auctions -> AWAITING_PAYMENT (with winner) or EXPIRED (0 bids).
 */
export async function finalizeExpiredAuctions(): Promise<void> {
  const now = new Date();
  const expired = await prisma.usernameAuction.findMany({
    where: {
      status: "ACTIVE",
      endsAt: { lte: now },
    },
    take: 25,
  });

  for (const auction of expired) {
    if (auction.winnerId && auction.currentBidUzs > 0) {
      const updated = await prisma.usernameAuction.updateMany({
        where: { id: auction.id, status: "ACTIVE" },
        data: { status: "AWAITING_PAYMENT" },
      });
      if (updated.count > 0) {
        await prisma.notification
          .createMany({
            data: [
              {
                userId: auction.winnerId,
                title: `@${auction.username} auksionida g'olib bo'ldingiz!`,
                message: `${auction.currentBidUzs.toLocaleString("ru-RU")} so'm taklifingiz g'olib chiqdi. Username'ni olish uchun to'lovni tasdiqlang.`,
                type: "SUCCESS",
                link: "/dashboard/usernames",
              },
              {
                userId: auction.sellerId,
                title: `@${auction.username} auksioni yakunlandi`,
                message: `G'olib topildi (${auction.currentBidUzs.toLocaleString("ru-RU")} so'm). To'lov yakunlanishi kutilmoqda.`,
                type: "INFO",
                link: "/dashboard/usernames",
              },
            ],
          })
          .catch(() => {});
      }
    } else {
      await prisma.$transaction(async (tx) => {
        const closed = await tx.usernameAuction.updateMany({
          where: { id: auction.id, status: "ACTIVE" },
          data: { status: "EXPIRED", settledAt: now },
        });
        if (closed.count > 0 && auction.handleId) {
          await tx.userHandle.updateMany({
            where: { id: auction.handleId, userId: auction.sellerId },
            data: { isAttached: true },
          });
        }
      });
    }
  }
}

export async function getUserHandlePortfolio(userId: string) {
  await finalizeExpiredAuctions();
  await syncUserHandlesForUser(userId);

  const [profile, extraHandles] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: {
        id: true,
        username: true,
        primaryHandleSource: true,
        showSecondaryUsernames: true,
      },
    }),
    prisma.userHandle.findMany({
      where: { userId },
      orderBy: { acquiredAt: "asc" },
      include: {
        auctions: {
          where: { status: { in: ["ACTIVE", "AWAITING_PAYMENT"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            _count: { select: { bids: true } },
          },
        },
      },
    }),
  ]);

  return {
    primary: profile
      ? {
          username: profile.username,
          source: profile.primaryHandleSource,
          showSecondaryUsernames: profile.showSecondaryUsernames,
        }
      : null,
    extraHandles: extraHandles.map((h) => ({
      id: h.id,
      username: h.username,
      source: h.source,
      tier: h.tier,
      isAttached: h.isAttached,
      acquiredAt: h.acquiredAt,
      activeAuction: h.auctions[0]
        ? {
            id: h.auctions[0].id,
            status: h.auctions[0].status,
            startPriceUzs: h.auctions[0].startPriceUzs,
            buyNowPriceUzs: h.auctions[0].buyNowPriceUzs,
            currentBidUzs: h.auctions[0].currentBidUzs,
            endsAt: h.auctions[0].endsAt,
            bidsCount: h.auctions[0]._count.bids,
          }
        : null,
    })),
    usedExtraSlots: extraHandles.length,
    remainingExtraSlots: Math.max(0, MAX_EXTRA_USERNAMES - extraHandles.length),
    maxExtraSlots: MAX_EXTRA_USERNAMES,
  };
}

export async function assertCanAcquireExtraSlot(userId: string): Promise<void> {
  await syncUserHandlesForUser(userId);
  const count = await prisma.userHandle.count({ where: { userId } });
  if (count >= MAX_EXTRA_USERNAMES) {
    throw new Error(
      `Limitga yetdingiz: har bir hisob 1 ta asosiy va ko'pi bilan ${MAX_EXTRA_USERNAMES} ta qo'shimcha username (jami 4 ta) olishi mumkin.`
    );
  }
}

/**
 * Claims an available non-premium handle into one of the user's 3 extra slots.
 * Anti-squatting: strictly requires Creator PRO subscription so free accounts cannot hoard handles.
 */
export async function claimExtraProAlias(userId: string, rawUsername: string) {
  const clean = (rawUsername || "").trim().toLowerCase();
  if (!clean || !usernameRegex.test(clean)) {
    throw new Error("2-30 ta belgi: faqat harflar, raqamlar, '-' va '_' ruxsat etiladi");
  }
  if (isReservedUsername(clean)) {
    throw new Error("Bu manzil tizim tomonidan band qilingan");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, subscriptionTier: true, isBanned: true, isSuspended: true },
  });
  if (!user || user.isBanned || user.isSuspended) {
    throw new Error("Hisob faol emas");
  }
  if (!isPremiumTier(user.subscriptionTier)) {
    throw new Error(
      "Spekulyatsiyani oldini olish uchun qo'shimcha oddiy username olish faqat Creator PRO obunasida mavjud (yoki Do'kondan noyob username xarid qiling)."
    );
  }

  await assertCanAcquireExtraSlot(userId);

  const status = await checkUsernameMarketplaceStatus(clean, userId);
  if (!status.available) {
    throw new Error(status.message || "Bu username band qilingan");
  }
  if (status.isPremium) {
    throw new Error(
      `"@${clean}" — noyob pullik username ($${status.price}). Qo'shimcha slotga olish uchun uni xarid qiling.`
    );
  }
  if (status.isCurrent || status.ownedByUser) {
    throw new Error(`"@${clean}" allaqachon sizga tegishli`);
  }

  const handle = await prisma.userHandle.create({
    data: {
      userId,
      username: clean,
      source: "PRO_ALIAS",
      tier: "STANDARD",
      isAttached: true,
    },
  });

  return handle;
}

/**
 * Swaps an owned collectible UserHandle with the user's primary Profile.username.
 * Both handles remain owned by the user (Telegram Collectible Swap parity).
 */
export async function swapPrimaryWithExtraHandle(userId: string, handleId: string) {
  const [profile, handle] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { id: true, username: true, primaryHandleSource: true },
    }),
    prisma.userHandle.findFirst({
      where: { id: handleId, userId },
      include: {
        auctions: {
          where: { status: { in: ["ACTIVE", "AWAITING_PAYMENT"] } },
          take: 1,
        },
      },
    }),
  ]);

  if (!profile) {
    throw new Error("Avval profil yarating");
  }
  if (!handle) {
    throw new Error("Qo'shimcha username topilmadi");
  }
  if (handle.auctions.length > 0) {
    throw new Error(
      "Auksionga qo'yilgan username'ni asosiy qilib bo'lmaydi. Avval auksionni bekor qiling."
    );
  }

  const oldPrimary = profile.username.toLowerCase();
  const oldPrimarySource = profile.primaryHandleSource || "FREE";
  const newPrimary = handle.username.toLowerCase();
  const newPrimarySource = handle.source || "PURCHASED";

  if (oldPrimary === newPrimary) {
    return { primaryUsername: newPrimary };
  }

  await prisma.$transaction(async (tx) => {
    await tx.profile.update({
      where: { id: profile.id },
      data: {
        username: newPrimary,
        primaryHandleSource: newPrimarySource,
      },
    });

    await tx.userHandle.update({
      where: { id: handle.id },
      data: {
        username: oldPrimary,
        source: oldPrimarySource,
        isAttached: true,
      },
    });
  });

  return {
    primaryUsername: newPrimary,
    demotedAlias: oldPrimary,
  };
}

/**
 * Lists an owned extra UserHandle on the P2P Auction marketplace with strict anti-squatting guards.
 */
export async function createUserHandleAuction(
  userId: string,
  input: {
    handleId: string;
    startPriceUzs: number;
    buyNowPriceUzs?: number | null;
    durationHours: number;
    sellerNote?: string | null;
  }
) {
  await finalizeExpiredAuctions();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: { select: { id: true, username: true, isPublished: true } },
    },
  });

  if (!user || user.isBanned || user.isSuspended) {
    throw new Error("Faol hisob talab qilinadi");
  }
  if (!user.profile || !user.profile.isPublished) {
    throw new Error("Auksion qo'yish uchun profilingiz faol va ommaviy bo'lishi kerak");
  }

  const handle = await prisma.userHandle.findFirst({
    where: { id: input.handleId, userId },
    include: {
      auctions: {
        where: { status: { in: ["ACTIVE", "AWAITING_PAYMENT"] } },
        take: 1,
      },
    },
  });

  if (!handle) {
    throw new Error("Sizga tegishli qo'shimcha username topilmadi");
  }
  if (handle.username.toLowerCase() === user.profile.username.toLowerCase()) {
    throw new Error("Asosiy username'ni to'g'ridan-to'g'ri auksionga qo'yib bo'lmaydi. Avval boshqa username'ni asosiy qiling.");
  }
  if (handle.auctions.length > 0) {
    throw new Error("Bu username bo'yicha allaqachon faol auksion mavjud");
  }

  if (!ELIGIBLE_RESALE_SOURCES.has(handle.source)) {
    throw new Error("Faqat sotib olingan yoki PRO qo'shimcha usernamelarni auksionga qo'yish mumkin");
  }
  if (handle.source === "PRO_ALIAS" && !isPremiumTier(user.subscriptionTier)) {
    throw new Error("PRO aliasni sotuvga chiqarish uchun faol Creator PRO talab qilinadi");
  }

  const startPriceUzs = Math.round(Number(input.startPriceUzs));
  if (!Number.isFinite(startPriceUzs) || startPriceUzs < MIN_AUCTION_START_UZS) {
    throw new Error(`Minimal boshlang'ich narx ${MIN_AUCTION_START_UZS.toLocaleString("ru-RU")} so'm bo'lishi kerak`);
  }
  if (startPriceUzs > MAX_AUCTION_PRICE_UZS) {
    throw new Error("Boshlang'ich narx ruxsat etilgan limitdan katta");
  }

  let buyNowPriceUzs: number | null = null;
  if (input.buyNowPriceUzs !== undefined && input.buyNowPriceUzs !== null && Number(input.buyNowPriceUzs) > 0) {
    buyNowPriceUzs = Math.round(Number(input.buyNowPriceUzs));
    if (buyNowPriceUzs < startPriceUzs) {
      throw new Error("Tezkor sotib olish narxi boshlang'ich narxdan kam bo'lmasligi kerak");
    }
    if (buyNowPriceUzs > MAX_AUCTION_PRICE_UZS) {
      throw new Error("Tezkor sotib olish narxi juda katta");
    }
  }

  const hours = ALLOWED_AUCTION_HOURS.includes(input.durationHours as any)
    ? input.durationHours
    : 72;

  const activeSellerCount = await prisma.usernameAuction.count({
    where: {
      sellerId: userId,
      status: { in: ["ACTIVE", "AWAITING_PAYMENT"] },
    },
  });
  if (activeSellerCount >= MAX_EXTRA_USERNAMES) {
    throw new Error(`Bir vaqtning o'zida ko'pi bilan ${MAX_EXTRA_USERNAMES} ta faol auksion ochish mumkin`);
  }

  const endsAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  const minIncrementUzs = computeMinIncrement(startPriceUzs);
  const cleanNote = typeof input.sellerNote === "string" ? input.sellerNote.trim().slice(0, 240) || null : null;

  const auction = await prisma.$transaction(async (tx) => {
    await tx.userHandle.update({
      where: { id: handle.id },
      data: { isAttached: false },
    });

    return tx.usernameAuction.create({
      data: {
        handleId: handle.id,
        username: handle.username,
        sellerId: userId,
        startPriceUzs,
        buyNowPriceUzs,
        currentBidUzs: 0,
        minIncrementUzs,
        commissionPercent: DEFAULT_COMMISSION_PERCENT,
        status: "ACTIVE",
        sellerNote: cleanNote,
        endsAt,
      },
    });
  });

  return auction;
}

export async function placeUserAuctionBid(
  bidderId: string,
  auctionId: string,
  rawAmountUzs: number
) {
  await finalizeExpiredAuctions();

  const [bidder, auction] = await Promise.all([
    prisma.user.findUnique({
      where: { id: bidderId },
      select: { id: true, name: true, isBanned: true, isSuspended: true },
    }),
    prisma.usernameAuction.findUnique({
      where: { id: auctionId },
    }),
  ]);

  if (!bidder || bidder.isBanned || bidder.isSuspended) {
    throw new Error("Stavka qo'yish uchun hisobingiz faol bo'lishi kerak");
  }
  if (!auction) {
    throw new Error("Auksion topilmadi");
  }
  if (auction.status !== "ACTIVE" || auction.endsAt <= new Date()) {
    throw new Error("Bu auksion yakunlangan yoki faol emas");
  }
  if (auction.sellerId === bidderId) {
    throw new Error("O'zingiz qo'ygan auksionga stavka bera olmaysiz");
  }

  await assertCanAcquireExtraSlot(bidderId);

  const amountUzs = Math.round(Number(rawAmountUzs));
  const minRequired =
    auction.currentBidUzs > 0
      ? auction.currentBidUzs + auction.minIncrementUzs
      : auction.startPriceUzs;

  if (!Number.isFinite(amountUzs) || amountUzs < minRequired) {
    throw new Error(`Minimal stavka: ${minRequired.toLocaleString("ru-RU")} so'm`);
  }

  const now = new Date();
  const timeLeftMs = auction.endsAt.getTime() - now.getTime();
  const nextEndsAt =
    timeLeftMs < AUCTION_ANTI_SNIPE_WINDOW_MS
      ? new Date(now.getTime() + AUCTION_ANTI_SNIPE_WINDOW_MS)
      : auction.endsAt;

  const prevWinnerId = auction.winnerId;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.usernameBid.create({
      data: {
        auctionId: auction.id,
        bidderId,
        amountUzs,
      },
    });

    return tx.usernameAuction.update({
      where: { id: auction.id },
      data: {
        currentBidUzs: amountUzs,
        winnerId: bidderId,
        endsAt: nextEndsAt,
        minIncrementUzs: computeMinIncrement(amountUzs),
      },
    });
  });

  // Notify previous leader & seller
  const notifications: Array<{
    userId: string;
    title: string;
    message: string;
    type: string;
    link: string;
  }> = [
    {
      userId: auction.sellerId,
      title: `@${auction.username} ga yangi stavka tushdi`,
      message: `${amountUzs.toLocaleString("ru-RU")} so'm miqdorida yangi taklif berildi.`,
      type: "INFO",
      link: "/dashboard/usernames",
    },
  ];
  if (prevWinnerId && prevWinnerId !== bidderId) {
    notifications.push({
      userId: prevWinnerId,
      title: `@${auction.username} stavkangizdan oshib ketishdi`,
      message: `Hozirgi eng yuqori stavka: ${amountUzs.toLocaleString("ru-RU")} so'm.`,
      type: "WARNING",
      link: "/dashboard/usernames",
    });
  }
  await prisma.notification.createMany({ data: notifications }).catch(() => {});

  return updated;
}

/**
 * Transfers username ownership atomically when an auction is won/bought via Buy Now, Click, or Admin settlement.
 */
export async function settleUsernameAuctionTransfer(params: {
  auctionId: string;
  buyerId: string;
  paidAmountUzs: number;
  paymentReference?: string | null;
}) {
  const auction = await prisma.usernameAuction.findUnique({
    where: { id: params.auctionId },
    include: { handle: true },
  });

  if (!auction) {
    throw new Error("Auksion topilmadi");
  }
  if (auction.status === "COMPLETED") {
    return { alreadyCompleted: true, auction };
  }
  if (auction.status !== "ACTIVE" && auction.status !== "AWAITING_PAYMENT") {
    throw new Error("Bu auksion sotuv uchun yopiq");
  }
  if (auction.sellerId === params.buyerId) {
    throw new Error("O'zingizning username'ingizni sotib ola olmaysiz");
  }
  if (auction.status === "AWAITING_PAYMENT" && auction.winnerId && auction.winnerId !== params.buyerId) {
    throw new Error("Bu auksionda boshqa foydalanuvchi g'olib chiqqan");
  }

  await assertCanAcquireExtraSlot(params.buyerId);

  const now = new Date();
  const cleanUsername = auction.username.toLowerCase();
  const paidAmountUzs = Math.round(params.paidAmountUzs);
  const platformFeeUzs = Math.round((paidAmountUzs * auction.commissionPercent) / 100);
  const sellerPayoutUzs = Math.max(0, paidAmountUzs - platformFeeUzs);

  const settled = await prisma.$transaction(async (tx) => {
    // 1. Ensure buyer gets UserHandle
    if (auction.handleId) {
      await tx.userHandle.update({
        where: { id: auction.handleId },
        data: {
          userId: params.buyerId,
          source: "AUCTION_WIN",
          isAttached: true,
          acquiredAt: now,
        },
      });
    } else {
      await tx.userHandle.upsert({
        where: { username: cleanUsername },
        update: {
          userId: params.buyerId,
          source: "AUCTION_WIN",
          isAttached: true,
          acquiredAt: now,
        },
        create: {
          userId: params.buyerId,
          username: cleanUsername,
          source: "AUCTION_WIN",
          tier: "RARE",
          isAttached: true,
          acquiredAt: now,
        },
      });
    }

    // 2. Keep PremiumUsername record synced if present
    const existingPremium = await tx.premiumUsername.findUnique({
      where: { username: cleanUsername },
    });
    if (existingPremium) {
      await tx.premiumUsername.update({
        where: { id: existingPremium.id },
        data: {
          status: "SOLD",
          ownerId: params.buyerId,
          priceUzs: paidAmountUzs,
          price: Math.max(1, Number((paidAmountUzs / 12800).toFixed(2))),
          purchasedAt: now,
        },
      });
    }

    // 3. Mark auction COMPLETED & queue seller payout
    const updatedAuction = await tx.usernameAuction.update({
      where: { id: auction.id },
      data: {
        status: "COMPLETED",
        winnerId: params.buyerId,
        currentBidUzs: paidAmountUzs,
        settledAt: now,
        payoutStatus: "PENDING_PAYOUT",
        platformFeeUzs,
        sellerPayoutUzs,
      },
    });

    // 4. Notify Buyer & Seller
    await tx.notification.createMany({
      data: [
        {
          userId: params.buyerId,
          title: `@${cleanUsername} sizning hisobingizga o'tkazildi!`,
          message: `P2P xaridingiz tasdiqlandi (${paidAmountUzs.toLocaleString("ru-RU")} so'm). Endi @${cleanUsername} profilingizga ulangan.`,
          type: "SUCCESS",
          link: "/dashboard/usernames",
        },
        {
          userId: auction.sellerId,
          title: `@${cleanUsername} muvaffaqiyatli sotildi!`,
          message: `Sotuv: ${paidAmountUzs.toLocaleString("ru-RU")} so'm · Sizning ulushingiz (${100 - auction.commissionPercent}%): ${sellerPayoutUzs.toLocaleString("ru-RU")} so'm payout navbatiga qo'shildi.`,
          type: "SUCCESS",
          link: "/dashboard/usernames",
        },
      ],
    });

    await tx.activityLog.create({
      data: {
        userId: params.buyerId,
        action: "USERNAME_AUCTION_SETTLED",
        resource: "UsernameAuction",
        details: `@${cleanUsername} settled for ${paidAmountUzs} UZS (ref: ${params.paymentReference || "direct"})`,
      },
    });

    return updatedAuction;
  });

  // Also ensure USD helper stays imported cleanly
  void usdToUzs;

  return { alreadyCompleted: false, auction: settled };
}
