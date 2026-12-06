import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/public-profile-view";
import { AuctionUsernameLanding } from "@/components/profile/auction-username-landing";
import { isReservedUsername } from "@/lib/validations";
import { isPremiumTier, sanitizePublicLinks } from "@/lib/utils";
import { getAuthenticatedUser } from "@/lib/auth";
import { getProfileStoryStateForViewer } from "@/lib/stories";
import {
  checkUsernameMarketplaceStatus,
  ensureStarterShowcaseUsernames,
  USD_TO_UZS_RATE,
} from "@/lib/premium-usernames";
import { finalizeExpiredAuctions } from "@/lib/username-handles";
import { getLiveExchangeMarket } from "@/lib/username-exchange";
import { serializePublicMediaItem } from "@/lib/media-gallery";
import {
  extractSocialSameAs,
  getSiteBaseUrl,
  serializeJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const STATIC_ASSET_EXT_RE =
  /\.(?:ico|png|jpe?g|webp|gif|svg|css|js|mjs|map|txt|xml|woff2?|ttf|eot|webmanifest)$/i;

interface PageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const cleanUsername = username.toLowerCase();
  const baseUrl = getSiteBaseUrl();

  if (STATIC_ASSET_EXT_RE.test(cleanUsername) || isReservedUsername(cleanUsername)) {
    return {
      title: "Page Not Found — BioSpace",
      robots: { index: false, follow: false },
    };
  }

  let profile = await prisma.profile.findUnique({
    where: { username: cleanUsername },
    include: {
      user: { select: { isBanned: true, isSuspended: true } },
    },
  });

  // If not found by username, resolve active custom domain
  if (!profile) {
    profile = await prisma.profile.findFirst({
      where: {
        customDomains: {
          some: {
            domain: cleanUsername,
            status: "ACTIVE",
          },
        },
      },
      include: {
        user: { select: { isBanned: true, isSuspended: true } },
      },
    });
  }

  // If not found by primary username or custom domain, resolve attached collectible alias
  if (!profile) {
    const activeAuction = await prisma.usernameAuction.findFirst({
      where: {
        username: cleanUsername,
        status: { in: ["ACTIVE", "AWAITING_PAYMENT"] },
      },
      select: { id: true },
    });
    if (!activeAuction) {
      const alias = await prisma.userHandle.findUnique({
        where: { username: cleanUsername },
        select: { userId: true, isAttached: true },
      });
      if (alias?.isAttached) {
        profile = await prisma.profile.findUnique({
          where: { userId: alias.userId },
          include: {
            user: { select: { isBanned: true, isSuspended: true } },
          },
        });
      }
    }
  }

  if (!profile) {
    const mkt = await checkUsernameMarketplaceStatus(cleanUsername).catch(() => null);
    if (
      mkt?.isPremium &&
      (mkt.available ||
        mkt.reasonCode === "RESERVED" ||
        mkt.reasonCode === "SOLD" ||
        mkt.reasonCode === "IN_AUCTION")
    ) {
      const canonical = `${baseUrl}/${encodeURIComponent(cleanUsername)}`;
      return {
        title: `@${cleanUsername} ($${mkt.price}) — BioSpace Auksion Username`,
        description: `biospace.site/${cleanUsername} — ${mkt.tier || "PREMIUM"} username narxi: $${mkt.price} (${mkt.priceUzs.toLocaleString("ru-RU")} so'm).`,
        alternates: { canonical },
        robots: {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
          },
        },
      };
    }
    return {
      title: "Profile Not Found — BioSpace",
      robots: { index: false, follow: false },
    };
  }

  if (!profile.isPublished || profile.user?.isBanned || profile.user?.isSuspended) {
    return {
      title: "Profile Unavailable — BioSpace",
      robots: { index: false, follow: false },
    };
  }

  const name = profile.displayName || `@${profile.username}`;
  const description =
    profile.bio?.trim() ||
    `${name} (@${profile.username}) — rasmiy BioSpace sahifasi. Barcha ijtimoiy tarmoq havolalari, loyihalar va aloqa bir joyda.`;
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(profile.username)}`;
  const ogImage =
    toAbsoluteUrl(profile.avatarUrl || profile.bannerUrl) ||
    `${baseUrl}/opengraph-image`;

  return {
    title: `${name} (@${profile.username}) — BioSpace`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "profile",
      url: canonicalUrl,
      siteName: "BioSpace",
      username: profile.username,
      title: `${name} (@${profile.username})`,
      description,
      images: [{ url: ogImage, alt: `${name} profile preview` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} (@${profile.username})`,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const cleanUsername = username.toLowerCase();

  if (STATIC_ASSET_EXT_RE.test(cleanUsername) || isReservedUsername(cleanUsername)) {
    return notFound();
  }

  let profile = await prisma.profile.findUnique({
    where: { username: cleanUsername },
    include: {
      user: { select: { subscriptionTier: true, isBanned: true, isSuspended: true } },
      theme: true,
      links: {
        where: { isEnabled: true },
        orderBy: [{ isPinned: "desc" }, { position: "asc" }],
      },
      collections: {
        orderBy: { position: "asc" },
      },
      products: {
        where: { isEnabled: true },
        orderBy: { position: "asc" },
      },
      mediaItems: {
        where: { isEnabled: true },
        orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  // If not found by username, check if cleanUsername is a registered active CustomDomain
  if (!profile) {
    profile = await prisma.profile.findFirst({
      where: {
        customDomains: {
          some: {
            domain: cleanUsername,
            status: "ACTIVE",
          },
        },
      },
      include: {
        user: { select: { subscriptionTier: true, isBanned: true, isSuspended: true } },
        theme: true,
        links: {
          where: { isEnabled: true },
          orderBy: [{ isPinned: "desc" }, { position: "asc" }],
        },
        collections: {
          orderBy: { position: "asc" },
        },
        products: {
          where: { isEnabled: true },
          orderBy: { position: "asc" },
        },
        mediaItems: {
          where: { isEnabled: true },
          orderBy: [{ position: "asc" }, { createdAt: "desc" }],
        },
      },
    });
  }

  // Fallback: resolve attached collectible alias (Telegram-style secondary username -> same profile)
  if (!profile) {
    await finalizeExpiredAuctions();
    const activeP2PAuction = await prisma.usernameAuction.findFirst({
      where: {
        username: cleanUsername,
        status: { in: ["ACTIVE", "AWAITING_PAYMENT"] },
      },
      include: {
        handle: { select: { tier: true } },
        _count: { select: { bids: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (activeP2PAuction) {
      const displayPriceUzs =
        activeP2PAuction.buyNowPriceUzs ||
        (activeP2PAuction.currentBidUzs > 0
          ? activeP2PAuction.currentBidUzs
          : activeP2PAuction.startPriceUzs);
      return (
        <AuctionUsernameLanding
          username={cleanUsername}
          price={Math.max(1, Math.round(displayPriceUzs / USD_TO_UZS_RATE))}
          priceUzs={displayPriceUzs}
          tier={activeP2PAuction.handle?.tier || "RARE"}
          category="P2P AUCTION"
          notes={
            activeP2PAuction.sellerNote ||
            "Foydalanuvchi tomonidan P2P auksionga qo'yilgan manzil."
          }
          status="P2P_AUCTION"
          p2pAuction={{
            id: activeP2PAuction.id,
            startPriceUzs: activeP2PAuction.startPriceUzs,
            currentBidUzs: activeP2PAuction.currentBidUzs,
            buyNowPriceUzs: activeP2PAuction.buyNowPriceUzs,
            bidsCount: activeP2PAuction._count.bids,
            endsAt: activeP2PAuction.endsAt.toISOString(),
          }}
        />
      );
    }

    const alias = await prisma.userHandle.findUnique({
      where: { username: cleanUsername },
      select: { userId: true, isAttached: true },
    });
    if (alias?.isAttached) {
      profile = await prisma.profile.findUnique({
        where: { userId: alias.userId },
        include: {
          user: { select: { subscriptionTier: true, isBanned: true, isSuspended: true } },
          theme: true,
          links: {
            where: { isEnabled: true },
            orderBy: [{ isPinned: "desc" }, { position: "asc" }],
          },
          collections: {
            orderBy: { position: "asc" },
          },
          products: {
            where: { isEnabled: true },
            orderBy: { position: "asc" },
          },
          mediaItems: {
            where: { isEnabled: true },
            orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          },
        },
      });
    }
  }

  if (!profile) {
    await ensureStarterShowcaseUsernames();
    const [mkt, dbListing] = await Promise.all([
      checkUsernameMarketplaceStatus(cleanUsername).catch(() => null),
      prisma.premiumUsername.findUnique({
        where: { username: cleanUsername },
        select: { status: true, notes: true },
      }),
    ]);

    if (
      mkt?.isPremium &&
      (mkt.available || mkt.reasonCode === "RESERVED" || mkt.reasonCode === "SOLD")
    ) {
      const auctionStatus: "AVAILABLE" | "RESERVED" | "SOLD" =
        dbListing?.status === "RESERVED" || mkt.reasonCode === "RESERVED"
          ? "RESERVED"
          : dbListing?.status === "SOLD" || mkt.reasonCode === "SOLD"
            ? "SOLD"
            : "AVAILABLE";
      return (
        <AuctionUsernameLanding
          username={cleanUsername}
          price={mkt.price}
          priceUzs={mkt.priceUzs}
          tier={mkt.tier ? String(mkt.tier) : "RARE"}
          category={mkt.category ? String(mkt.category) : null}
          notes={dbListing?.notes || mkt.message}
          status={auctionStatus}
        />
      );
    }

    notFound();
  }

  if (!profile.isPublished || profile.user?.isBanned || profile.user?.isSuspended) {
    notFound();
  }

  let theme: any = profile.theme;
  if (theme) {
    let heroData: any = {
      heroBlur: "16px",
      heroFade: "high",
      heroDarken: "balanced",
    };
    try {
      const rawRes: any = await prisma.$queryRaw`
        SELECT "heroBlur", "heroFade", "heroDarken"
        FROM "Theme"
        WHERE "profileId" = ${profile.id}
        LIMIT 1
      `;
      if (rawRes?.[0]) {
        if (rawRes[0].heroBlur) heroData.heroBlur = rawRes[0].heroBlur;
        if (rawRes[0].heroFade) heroData.heroFade = rawRes[0].heroFade;
        if (rawRes[0].heroDarken) heroData.heroDarken = rawRes[0].heroDarken;
      }
    } catch {}
    theme = {
      ...theme,
      ...heroData,
    };
  }

  const safeLinks = sanitizePublicLinks(profile.links);
  const viewer = await getAuthenticatedUser().catch(() => null);
  const [storyState, secondaryHandles, liveMarket] = await Promise.all([
    getProfileStoryStateForViewer(profile.id, viewer?.id),
    profile.showSecondaryUsernames
      ? prisma.userHandle.findMany({
          where: { userId: profile.userId, isAttached: true },
          orderBy: { acquiredAt: "asc" },
          select: { username: true, tier: true, source: true },
          take: 3,
        })
      : Promise.resolve([]),
    profile.cardEnabled ? getLiveExchangeMarket().catch(() => null) : Promise.resolve(null),
  ]);
  const sanitizedProfile = {
    ...profile,
    links: safeLinks,
    ...storyState,
    secondaryUsernames: secondaryHandles,
    verified: Boolean(
      profile.verified && isPremiumTier(profile.user?.subscriptionTier)
    ),
  };

  const baseUrl = getSiteBaseUrl();
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(profile.username)}`;
  const profileName = profile.displayName || `@${profile.username}`;
  const profileImage = toAbsoluteUrl(profile.avatarUrl || profile.bannerUrl);
  const sameAs = extractSocialSameAs(safeLinks);

  const profileJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateCreated: profile.createdAt.toISOString(),
    dateModified: profile.updatedAt.toISOString(),
    url: canonicalUrl,
    mainEntity: {
      "@type": "Person",
      name: profileName,
      alternateName: `@${profile.username}`,
      identifier: profile.username,
      description:
        profile.bio?.trim() ||
        `${profileName} official BioSpace profile and social links.`,
      url: canonicalUrl,
      ...(profileImage ? { image: profileImage } : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(profileJsonLd) }}
      />
      <PublicProfileView
        profile={sanitizedProfile}
        theme={theme}
        links={safeLinks}
        collections={profile.collections}
        products={profile.products}
        mediaItems={(profile.mediaItems || []).map(serializePublicMediaItem)}
        usdUzsRate={liveMarket?.usdUzsRate}
      />
    </>
  );
}

