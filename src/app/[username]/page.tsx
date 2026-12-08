import React, { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/public-profile-view";
import { ProfileTrackingPixels } from "@/components/profile/profile-tracking-pixels";
import { AuctionUsernameLanding } from "@/components/profile/auction-username-landing";
import { isReservedUsername } from "@/lib/validations";
import { isPremiumTier, sanitizePublicLinks } from "@/lib/utils";
import { canUseBadgeEmoji } from "@/lib/badge-emoji";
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
import { parseMessageMeRules } from "@/lib/message-me";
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

const PUBLIC_PROFILE_INCLUDE = {
  user: { select: { subscriptionTier: true, isBanned: true, isSuspended: true } },
  theme: true,
  links: {
    where: { isEnabled: true },
    orderBy: [{ isPinned: "desc" as const }, { position: "asc" as const }],
  },
  collections: {
    orderBy: { position: "asc" as const },
  },
  products: {
    where: { isEnabled: true },
    orderBy: { position: "asc" as const },
  },
  mediaItems: {
    where: { isEnabled: true },
    orderBy: [{ position: "asc" as const }, { createdAt: "desc" as const }],
  },
  socialAccounts: {
    where: { isEnabled: true },
    orderBy: [{ position: "asc" as const }, { connectedAt: "asc" as const }],
  },
  pollOptions: {
    orderBy: { position: "asc" as const },
  },
  _count: {
    select: {
      exclusivePhotos: true,
    },
  },
};

const resolvePublicProfileByHandle = cache(async (cleanUsername: string) => {
  let profile = await prisma.profile.findUnique({
    where: { username: cleanUsername },
    include: PUBLIC_PROFILE_INCLUDE,
  });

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
      include: PUBLIC_PROFILE_INCLUDE,
    });
  }

  return profile;
});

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

  let profile = await resolvePublicProfileByHandle(cleanUsername);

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
          include: PUBLIC_PROFILE_INCLUDE,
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
  const customTitle = profile.seoTitle?.trim() || `${name} (@${profile.username}) — BioSpace`;
  const description =
    profile.seoDescription?.trim() ||
    profile.bio?.trim() ||
    `${name} (@${profile.username}) — rasmiy BioSpace sahifasi. Barcha ijtimoiy tarmoq havolalari, loyihalar va aloqa bir joyda.`;
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(profile.username)}`;
  const customOgImage = profile.seoImageUrl
    ? profile.seoImageUrl.startsWith("data:")
      ? `${baseUrl}/api/og/${encodeURIComponent(profile.username)}`
      : toAbsoluteUrl(profile.seoImageUrl)
    : null;
  const ogImage =
    customOgImage ||
    toAbsoluteUrl(profile.avatarUrl || profile.bannerUrl) ||
    `${baseUrl}/opengraph-image`;
  const allowIndex = !profile.seoNoIndex;

  return {
    title: customTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: allowIndex
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : {
          index: false,
          follow: false,
        },
    openGraph: {
      type: "profile",
      url: canonicalUrl,
      siteName: "BioSpace",
      username: profile.username,
      title: profile.seoTitle?.trim() || `${name} (@${profile.username})`,
      description,
      images: [{ url: ogImage, alt: `${name} profile preview` }],
    },
    twitter: {
      card: "summary_large_image",
      title: profile.seoTitle?.trim() || `${name} (@${profile.username})`,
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

  let profile = await resolvePublicProfileByHandle(cleanUsername);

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
        include: PUBLIC_PROFILE_INCLUDE,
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

  const theme: any = profile.theme
    ? {
        ...profile.theme,
        heroBlur: profile.theme.heroBlur || "16px",
        heroFade: profile.theme.heroFade || "high",
        heroDarken: profile.theme.heroDarken || "balanced",
      }
    : null;

  const safeLinks = sanitizePublicLinks(profile.links);

  // Skip auth DB round-trip completely for anonymous visitors (no session cookie)
  const [cookieStore, reqHeaders] = await Promise.all([
    cookies().catch(() => null),
    headers().catch(() => null),
  ]);
  const visitorCountry =
    reqHeaders?.get("x-vercel-ip-country") ||
    reqHeaders?.get("cf-ipcountry") ||
    reqHeaders?.get("x-country-code") ||
    null;
  const hasSessionCookie = Boolean(
    cookieStore?.get("biospace_session")?.value || cookieStore?.get("__session")?.value
  );

  const [viewer, secondaryHandles, liveMarket] = await Promise.all([
    hasSessionCookie ? getAuthenticatedUser().catch(() => null) : Promise.resolve(null),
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
  const storyState = await getProfileStoryStateForViewer(profile.id, viewer?.id);
  const effectiveVerified = Boolean(
    profile.verified && isPremiumTier(profile.user?.subscriptionTier)
  );
  const sanitizedProfile = {
    ...profile,
    links: safeLinks,
    ...storyState,
    secondaryUsernames: secondaryHandles,
    verified: effectiveVerified,
    badgeEmoji: canUseBadgeEmoji({
      subscriptionTier: profile.user?.subscriptionTier,
      verified: effectiveVerified,
      vipBadge: profile.vipBadge,
    })
      ? profile.badgeEmoji || null
      : null,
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
      <ProfileTrackingPixels
        metaPixelId={profile.metaPixelId}
        tiktokPixelId={profile.tiktokPixelId}
        googleAnalyticsId={profile.googleAnalyticsId}
      />
      <PublicProfileView
        profile={sanitizedProfile}
        theme={theme}
        links={safeLinks}
        collections={profile.collections}
        products={profile.products}
        mediaItems={(profile.mediaItems || []).map(serializePublicMediaItem)}
        socialAccounts={profile.socialAccounts || []}
        exclusiveGallery={{
          enabled: Boolean(profile.exclusiveGalleryEnabled),
          title: profile.exclusiveGalleryTitle || "unlock exclusive photos",
          subtitle:
            profile.exclusiveGallerySubtitle ||
            "Enter your details to be notified about new content on this BioSpace.",
          count: profile._count?.exclusivePhotos ?? 0,
        }}
        messageMe={{
          enabled: Boolean(profile.messageMeEnabled),
          title: profile.messageMeTitle || "Message me",
          subtitle: profile.messageMeSubtitle || "Let's chat!",
          display: profile.messageMeDisplay === "featured" ? "featured" : "classic",
          thumbnail: profile.messageMeThumbnail || null,
          animation: profile.messageMeAnimation || "none",
          prioritize: profile.messageMePrioritize || "none",
          redirectUrl: profile.messageMeRedirectUrl || null,
          rules: parseMessageMeRules(profile.messageMeRulesJson),
          lastActiveAt: profile.messageMeLastActiveAt?.toISOString() || null,
        }}
        visitorCountry={visitorCountry}
        viewerEmail={viewer?.email || null}
        viewerName={viewer?.name || null}
        interactiveBlocks={{
          poll: {
            enabled: Boolean(profile.pollEnabled),
            question: profile.pollQuestion || "What should I create next?",
            options: (profile.pollOptions || []).map((o) => ({
              id: o.id,
              label: o.label,
              votesCount: o.votesCount,
            })),
          },
          countdown: {
            enabled: Boolean(profile.countdownEnabled),
            title: profile.countdownTitle || "Dropping soon",
            targetAt: profile.countdownTargetAt?.toISOString() || null,
            ctaLabel: profile.countdownCtaLabel || null,
            ctaUrl: profile.countdownCtaUrl || null,
          },
          contactForm: {
            enabled: Boolean(profile.contactFormEnabled),
            title: profile.contactFormTitle || "Work with me",
            subtitle: profile.contactFormSubtitle || null,
            buttonText: profile.contactFormButtonText || "Send inquiry",
            askPhone: profile.contactFormAskPhone !== false,
          },
        }}
        usdUzsRate={liveMarket?.usdUzsRate}
      />
    </>
  );
}

