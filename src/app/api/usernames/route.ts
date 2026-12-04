import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { ensureStarterShowcaseUsernames, usdToUzs } from "@/lib/premium-usernames";
import { isStripeConfigured } from "@/lib/store/payment";
import { getClickConfig } from "@/lib/click";
import {
  finalizeExpiredAuctions,
  getUserHandlePortfolio,
} from "@/lib/username-handles";
import {
  computeDynamicPriceQuote,
  getLiveExchangeMarket,
  getP2PVelocityBonusPct,
} from "@/lib/username-exchange";

export async function GET(request: NextRequest) {
  try {
    await ensureStarterShowcaseUsernames();
    await finalizeExpiredAuctions();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const category = (searchParams.get("category") || "").trim().toUpperCase();
    const tier = (searchParams.get("tier") || "").trim().toUpperCase();

    const user = await getAuthenticatedUser().catch(() => null);

    const [
      allListings,
      takenProfiles,
      takenHandles,
      activeAuctions,
      userOrders,
      myAuctions,
      portfolio,
      market,
      velocityPct,
    ] = await Promise.all([
      prisma.premiumUsername.findMany({
        orderBy: [{ isFeatured: "desc" }, { price: "desc" }, { createdAt: "desc" }],
      }),
      prisma.profile.findMany({
        select: { username: true, userId: true },
      }),
      prisma.userHandle.findMany({
        select: { username: true, userId: true },
      }),
      prisma.usernameAuction.findMany({
        where: {
          status: "ACTIVE",
          ...(q ? { username: { contains: q, mode: "insensitive" } } : {}),
        },
        orderBy: [{ endsAt: "asc" }, { currentBidUzs: "desc" }],
        take: 60,
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              profile: { select: { username: true, displayName: true, verified: true } },
            },
          },
          handle: { select: { tier: true, source: true } },
          _count: { select: { bids: true } },
          bids: {
            orderBy: { createdAt: "desc" },
            take: 3,
            select: {
              id: true,
              amountUzs: true,
              createdAt: true,
              bidderId: true,
              bidder: {
                select: {
                  profile: { select: { username: true } },
                },
              },
            },
          },
        },
      }),
      user
        ? prisma.premiumUsernameOrder.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 30,
          })
        : Promise.resolve([]),
      user
        ? prisma.usernameAuction.findMany({
            where: {
              OR: [
                { sellerId: user.id },
                { winnerId: user.id },
                { bids: { some: { bidderId: user.id } } },
              ],
            },
            orderBy: { updatedAt: "desc" },
            take: 30,
            include: {
              handle: { select: { tier: true, source: true } },
              _count: { select: { bids: true } },
            },
          })
        : Promise.resolve([]),
      user ? getUserHandlePortfolio(user.id) : Promise.resolve(null),
      getLiveExchangeMarket(),
      getP2PVelocityBonusPct(),
    ]);

    const takenProfileMap = new Map(takenProfiles.map((p) => [p.username.toLowerCase(), p.userId]));
    const takenHandleMap = new Map(takenHandles.map((h) => [h.username.toLowerCase(), h.userId]));
    const activeAuctionNames = new Set(activeAuctions.map((a) => a.username.toLowerCase()));

    const availableListings = allListings
      .filter((item) => {
        if (item.status !== "AVAILABLE") return false;
        const uname = item.username.toLowerCase();
        if (takenProfileMap.get(uname) || takenHandleMap.get(uname) || activeAuctionNames.has(uname)) {
          return false;
        }
        if (q && !item.username.includes(q)) return false;
        if (category && category !== "ALL" && item.category !== category) return false;
        if (tier && tier !== "ALL" && item.tier !== tier) return false;
        return true;
      })
      .map((item) => {
        const quote = computeDynamicPriceQuote(item, market, velocityPct);
        return {
          id: item.id,
          username: item.username,
          price: quote.livePriceUsd,
          priceUzs: quote.livePriceUzs,
          basePrice: quote.basePriceUsd,
          basePriceUzs: quote.basePriceUzs,
          change24hPct: quote.change24hPct,
          cryptoImpactPct: quote.cryptoImpactPct,
          demandImpactPct: quote.demandImpactPct,
          categoryVelocityPct: quote.categoryVelocityPct,
          views24h: quote.views24h,
          sparkline: quote.sparkline,
          tier: item.tier,
          category: item.category,
          isFeatured: item.isFeatured,
          notes: item.notes,
          status: item.status,
        };
      });

    const soldShowcase = allListings
      .filter((item) => item.status === "SOLD")
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        username: item.username,
        price: item.price,
        priceUzs: item.priceUzs ?? usdToUzs(item.price),
        tier: item.tier,
        category: item.category,
        purchasedAt: item.purchasedAt,
      }));

    const ownedUsernames = user
      ? allListings
          .filter((item) => item.status === "SOLD" && item.ownerId === user.id)
          .map((item) => ({
            id: item.id,
            username: item.username,
            price: item.price,
            priceUzs: item.priceUzs ?? usdToUzs(item.price),
            tier: item.tier,
            category: item.category,
            purchasedAt: item.purchasedAt,
            isActiveProfile: takenProfileMap.get(item.username.toLowerCase()) === user.id,
          }))
      : [];

    const clickCfg = getClickConfig();

    return NextResponse.json({
      currentUserId: user?.id || null,
      listings: availableListings,
      market: {
        tonUsd: market.tonUsd,
        tonChange24hPct: market.tonChange24hPct,
        btcUsd: market.btcUsd,
        btcChange24hPct: market.btcChange24hPct,
        usdUzsRate: market.usdUzsRate,
        cryptoFactorPct: market.cryptoFactorPct,
        velocityPct,
        source: market.source,
        fetchedAt: market.fetchedAt,
        config: market.config,
      },
      p2pAuctions: activeAuctions,
      myAuctions,
      portfolio,
      soldShowcase,
      ownedUsernames,
      orders: userOrders,
      stripeConfigured: isStripeConfigured(),
      clickConfigured: clickCfg.configured,
    });
  } catch (error) {
    console.error("Load usernames marketplace error:", error);
    return NextResponse.json({ error: "Failed to load username store" }, { status: 500 });
  }
}
