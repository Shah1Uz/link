import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { isPremiumTier } from "@/lib/utils";
import { isReservedUsername } from "@/lib/validations";
import { getSiteBaseUrl, serializeJsonLd } from "@/lib/seo";
import { canUseBadgeEmoji } from "@/lib/badge-emoji";
import { ExploreCreatorsClient } from "@/components/marketing/explore-creators-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore Creators — BioSpace Directory",
  description:
    "Discover creators, entrepreneurs, stores, and public BioSpace profiles. Search creators by name, @username, or niche.",
  alternates: {
    canonical: "/explore",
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

interface ExplorePageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function ExploreCreatorsPage({ searchParams }: ExplorePageProps) {
  const { q: rawQuery } = await searchParams;
  const query = (rawQuery || "").trim().slice(0, 80);

  const rawProfiles = await prisma.profile
    .findMany({
      where: {
        isPublished: true,
        user: {
          isBanned: false,
          isSuspended: false,
        },
        ...(query
          ? {
              OR: [
                { username: { contains: query, mode: "insensitive" } },
                { displayName: { contains: query, mode: "insensitive" } },
                { bio: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        category: true,
        verified: true,
        vipBadge: true,
        badgeEmoji: true,
        user: {
          select: {
            subscriptionTier: true,
          },
        },
        _count: {
          select: {
            links: true,
            products: true,
          },
        },
      },
      orderBy: [{ vipBadge: "desc" }, { verified: "desc" }, { updatedAt: "desc" }],
      take: 48,
    })
    .catch(() => []);

  const profiles = rawProfiles.filter(
    (p) => p.username && !isReservedUsername(p.username)
  );

  const baseUrl = getSiteBaseUrl();
  const directoryJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "BioSpace Creator Directory",
    url: `${baseUrl}/explore`,
    description:
      "Public directory of creators, businesses, and digital profiles on BioSpace.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: profiles.slice(0, 30).map((p, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: p.displayName || `@${p.username}`,
        url: `${baseUrl}/${encodeURIComponent(p.username)}`,
      })),
    },
  };

  const clientProfiles = profiles.map((creator) => {
    const isVip = Boolean(creator.vipBadge);
    const isVerified = Boolean(
      creator.verified && isPremiumTier(creator.user?.subscriptionTier)
    );
    const badgeEmoji = canUseBadgeEmoji({
      subscriptionTier: creator.user?.subscriptionTier,
      verified: isVerified,
      vipBadge: isVip,
    })
      ? creator.badgeEmoji || null
      : null;

    return {
      id: creator.id,
      username: creator.username,
      displayName: creator.displayName,
      bio: creator.bio,
      avatarUrl: creator.avatarUrl,
      category: creator.category,
      isVip,
      isVerified,
      badgeEmoji,
      linksCount: creator._count.links,
      productsCount: creator._count.products,
    };
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(directoryJsonLd) }}
      />
      <ExploreCreatorsClient query={query} profiles={clientProfiles} />
    </>
  );
}
