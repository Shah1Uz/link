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
} from "@/lib/premium-usernames";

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

  if (STATIC_ASSET_EXT_RE.test(cleanUsername) || isReservedUsername(cleanUsername)) {
    return { title: "Page Not Found — BioSpace" };
  }

  let profile = await prisma.profile.findUnique({
    where: { username: cleanUsername },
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
    });
  }

  if (!profile) {
    const mkt = await checkUsernameMarketplaceStatus(cleanUsername).catch(() => null);
    if (
      mkt?.isPremium &&
      (mkt.available || mkt.reasonCode === "RESERVED" || mkt.reasonCode === "SOLD")
    ) {
      return {
        title: `@${cleanUsername} ($${mkt.price}) — BioSpace Auksion Username`,
        description: `biospace.site/${cleanUsername} — ${mkt.tier || "PREMIUM"} username narxi: $${mkt.price} (${mkt.priceUzs.toLocaleString("ru-RU")} so'm).`,
      };
    }
    return {
      title: "Profile Not Found — BioSpace",
    };
  }

  const name = profile.displayName || profile.username;
  const description = profile.bio || `Connect with ${name} on BioSpace. Explore all social links, projects, and updates in one place.`;

  return {
    title: `${name} (@${profile.username}) — BioSpace`,
    description,
    openGraph: {
      title: `${name} (@${profile.username})`,
      description,
      images: profile.avatarUrl ? [{ url: profile.avatarUrl }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} (@${profile.username})`,
      description,
      images: profile.avatarUrl ? [profile.avatarUrl] : [],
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
      user: { select: { subscriptionTier: true } },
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
        user: { select: { subscriptionTier: true } },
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
      },
    });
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

  if (!profile.isPublished) {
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
  const storyState = await getProfileStoryStateForViewer(profile.id, viewer?.id);
  const sanitizedProfile = {
    ...profile,
    links: safeLinks,
    ...storyState,
    verified: Boolean(
      profile.verified && isPremiumTier(profile.user?.subscriptionTier)
    ),
  };

  return (
    <PublicProfileView
      profile={sanitizedProfile}
      theme={theme}
      links={safeLinks}
      collections={profile.collections}
      products={profile.products}
    />
  );
}

