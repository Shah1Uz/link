import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { ensureStarterShowcaseUsernames, usdToUzs } from "@/lib/premium-usernames";
import { finalizeExpiredAuctions } from "@/lib/username-handles";
import {
  computeDynamicPriceQuote,
  getLiveExchangeMarket,
  getP2PVelocityBonusPct,
} from "@/lib/username-exchange";
import { getClickConfig } from "@/lib/click";
import { isStripeConfigured } from "@/lib/store/payment";
import { getSiteBaseUrl, serializeJsonLd } from "@/lib/seo";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { PublicAuctionDirectory } from "@/components/marketplace/public-auction-directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Username Auksion va Pulli Manzillar — BioSpace",
  description:
    "BioSpace rasmiy pulli usernamelari (@uz, @ai, @777, @vip) va foydalanuvchilar o'rtasidagi jonli P2P auksion bozori.",
  alternates: {
    canonical: "/auction",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function PublicAuctionPage() {
  await ensureStarterShowcaseUsernames();
  await finalizeExpiredAuctions();

  const user = await getAuthenticatedUser().catch(() => null);

  const [allListings, takenProfiles, takenHandles, activeAuctions, market, velocityPct] =
    await Promise.all([
      prisma.premiumUsername.findMany({
        orderBy: [{ isFeatured: "desc" }, { price: "desc" }, { createdAt: "desc" }],
      }),
      prisma.profile.findMany({
        select: { username: true },
      }),
      prisma.userHandle.findMany({
        select: { username: true },
      }),
      prisma.usernameAuction.findMany({
        where: { status: "ACTIVE" },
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
              bidder: {
                select: { profile: { select: { username: true } } },
              },
            },
          },
        },
      }),
      getLiveExchangeMarket(),
      getP2PVelocityBonusPct(),
    ]);

  const takenSet = new Set([
    ...takenProfiles.map((p) => p.username.toLowerCase()),
    ...takenHandles.map((h) => h.username.toLowerCase()),
    ...activeAuctions.map((a) => a.username.toLowerCase()),
  ]);

  const initialListings = allListings
    .filter((item) => item.status === "AVAILABLE" && !takenSet.has(item.username.toLowerCase()))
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
      };
    });

  const initialSoldShowcase = allListings
    .filter((item) => item.status === "SOLD")
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      username: item.username,
      price: item.price,
      priceUzs: item.priceUzs ?? usdToUzs(item.price),
      tier: item.tier,
      category: item.category,
    }));

  const initialAuctions = activeAuctions.map((a) => ({
    ...a,
    endsAt: a.endsAt.toISOString(),
    bids: a.bids.map((b) => ({
      ...b,
      createdAt: b.createdAt.toISOString(),
    })),
  }));

  const baseUrl = getSiteBaseUrl();
  const auctionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "BioSpace Username Auction & Paid Usernames",
    url: `${baseUrl}/auction`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [
        ...initialAuctions.slice(0, 15).map((a, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `@${a.username}`,
          url: `${baseUrl}/${encodeURIComponent(a.username)}`,
        })),
        ...initialListings.slice(0, 15).map((l, idx) => ({
          "@type": "ListItem",
          position: initialAuctions.length + idx + 1,
          name: `@${l.username}`,
          url: `${baseUrl}/${encodeURIComponent(l.username)}`,
        })),
      ],
    },
  };

  const clickCfg = getClickConfig();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(auctionJsonLd) }}
      />
      <MarketingNavbar />
      <main className="flex-1">
        <PublicAuctionDirectory
          initialListings={initialListings}
          initialAuctions={initialAuctions}
          initialSoldShowcase={initialSoldShowcase}
          initialMarket={{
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
          }}
          initialCurrentUserId={user?.id || null}
          initialClickConfigured={clickCfg.configured}
          initialStripeConfigured={isStripeConfigured()}
        />
      </main>
      <MarketingFooter />
    </div>
  );
}
