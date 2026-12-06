import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isPremiumTier } from "@/lib/utils";
import { isReservedUsername } from "@/lib/validations";
import { getSiteBaseUrl, serializeJsonLd } from "@/lib/seo";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import {
  Compass,
  Search,
  ArrowUpRight,
  Link2,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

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

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(directoryJsonLd) }}
      />
      <MarketingNavbar />

      <main className="flex-1">
        <section className="relative isolate overflow-hidden pb-10 pt-14 sm:pb-12 sm:pt-20">
          <div aria-hidden="true" className="aurora" />
          <div
            aria-hidden="true"
            className="grid-pattern pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] opacity-50 dark:opacity-30"
          />

          <div className="container mx-auto px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="eyebrow">
                <Compass className="h-3 w-3" />
                Creator Directory
              </span>
              <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-[-0.04em] text-foreground sm:text-5xl">
                Explore creators on{" "}
                <span className="text-gradient-ink">BioSpace</span>
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
                Browse public bio pages, digital shops, and creator hubs indexed for search discovery.
              </p>

              <form
                action="/explore"
                method="GET"
                className="mx-auto mt-7 flex max-w-lg items-center gap-2 rounded-2xl border border-zinc-200/80 bg-card/85 p-1.5 shadow-soft backdrop-blur-xl dark:border-white/[0.08]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                  <Search className="h-4 w-4 shrink-0 text-text-secondary" />
                  <input
                    type="search"
                    name="q"
                    defaultValue={query}
                    placeholder="Search name, @username, or bio..."
                    aria-label="Search creators"
                    className="w-full bg-transparent py-2 text-sm text-foreground placeholder:text-text-secondary/70 focus:outline-none"
                  />
                </div>
                <Button type="submit" size="sm" className="shrink-0 rounded-xl px-4 font-bold">
                  Search
                </Button>
              </form>
            </div>
          </div>
        </section>

        <section className="pb-20 sm:pb-24">
          <div className="container mx-auto px-4 sm:px-6">
            {profiles.length === 0 ? (
              <div className="panel mx-auto max-w-lg p-8 text-center">
                <p className="font-heading text-base font-bold text-foreground">
                  No matching creators found
                </p>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {query
                    ? `No public profiles matched "${query}".`
                    : "No public creator profiles are listed yet."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {query && (
                    <Link href="/explore">
                      <Button variant="outline" size="sm" className="rounded-xl">
                        Clear search
                      </Button>
                    </Link>
                  )}
                  <Link href="/sign-up">
                    <Button size="sm" className="gap-1.5 rounded-xl">
                      <Sparkles className="h-3.5 w-3.5" />
                      Create your page
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {profiles.map((creator) => {
                  const display = creator.displayName || `@${creator.username}`;
                  const isVip = Boolean(creator.vipBadge);
                  const isVerified = Boolean(
                    creator.verified && isPremiumTier(creator.user?.subscriptionTier)
                  );
                  const initials = display
                    .replace(/^@/, "")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <Link
                      key={creator.id}
                      href={`/${creator.username}`}
                      className="panel card-lift group flex flex-col justify-between p-5 transition-colors hover:border-emerald-500/35"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-emerald-500/15 to-cyan-500/15 text-sm font-extrabold text-foreground">
                              {creator.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={creator.avatarUrl}
                                  alt={display}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                initials
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h2 className="truncate font-heading text-sm font-bold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                                  {display}
                                </h2>
                                {(isVip || isVerified) && (
                                  <VerifiedBadge
                                    variant={isVip ? "vip" : "blue"}
                                    size="sm"
                                  />
                                )}
                              </div>
                              <p className="truncate font-mono text-xs text-text-secondary">
                                @{creator.username}
                              </p>
                            </div>
                          </div>

                          <ArrowUpRight className="h-4 w-4 shrink-0 text-text-secondary transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500" />
                        </div>

                        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-text-secondary">
                          {creator.bio?.trim() ||
                            `Visit ${display} on BioSpace for official links and updates.`}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Link2 className="h-3 w-3 text-emerald-500" />
                            {creator._count.links} links
                          </span>
                          {creator._count.products > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <ShoppingBag className="h-3 w-3 text-cyan-500" />
                              {creator._count.products} items
                            </span>
                          )}
                        </div>
                        <Badge variant="outline" className="text-[9px] uppercase">
                          {creator.category || "CREATOR"}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
