import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { isPremiumTier } from "@/lib/utils";
import { isReservedUsername } from "@/lib/validations";
import { getSiteBaseUrl, serializeJsonLd } from "@/lib/seo";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { canUseBadgeEmoji } from "@/lib/badge-emoji";
import {
  Compass,
  Search,
  ArrowUpRight,
  ArrowRight,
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

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(directoryJsonLd) }}
      />
      <MarketingNavbar floating />

      <main className="flex-1">
        {/* Hero (#254f1a Forest Green + #d2e823 Chartreuse) */}
        <section className="relative isolate overflow-hidden bg-[#254f1a] pb-16 pt-28 text-white sm:pb-20 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Compass className="h-3.5 w-3.5" />
                Creator Directory
              </span>
              <h1 className="mt-5 font-heading text-[2.4rem] font-black leading-[0.98] tracking-[-0.045em] text-[#d2e823] sm:text-6xl">
                Explore creators on{" "}
                <span className="text-white">BioSpace</span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                Browse public bio pages, digital shops, and creator hubs indexed for search discovery.
              </p>

              {/* Signature Homepage Search Input + Lavender Pill Button */}
              <form
                action="/explore"
                method="GET"
                className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-center"
              >
                <div className="flex h-14 min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-white px-4 text-[#1e2330] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.35)] ring-2 ring-transparent focus-within:ring-[#d2e823]">
                  <Search className="h-4 w-4 shrink-0 text-[#6b7280]" />
                  <input
                    type="search"
                    name="q"
                    defaultValue={query}
                    placeholder="Search name, @username, or bio..."
                    aria-label="Search creators"
                    className="w-full min-w-0 bg-transparent py-2 text-[15px] font-bold text-[#1e2330] placeholder:font-medium placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-14 shrink-0 items-center justify-center rounded-full bg-[#e9c0e9] px-7 text-[15px] font-black text-[#1e2330] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.35)] transition-all hover:bg-[#dfb0df] active:scale-[0.98]"
                >
                  Search
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Directory Grid (#f3f3f1 Neutral Editorial) */}
        <section className="bg-[#f3f3f1] py-16 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            {profiles.length === 0 ? (
              <div className="mx-auto max-w-lg rounded-[2rem] border border-black/[0.06] bg-white p-10 text-center shadow-soft dark:border-white/10 dark:bg-zinc-900">
                <p className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                  No matching creators found
                </p>
                <p className="mt-2 text-sm font-medium text-[#535862] dark:text-zinc-400">
                  {query
                    ? `No public profiles matched "${query}".`
                    : "No public creator profiles are listed yet."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {query && (
                    <Link href="/explore">
                      <span className="inline-flex h-11 items-center rounded-full bg-[#eff0ec] px-6 text-xs font-extrabold text-[#1e2330] dark:bg-white/10 dark:text-white">
                        Clear search
                      </span>
                    </Link>
                  )}
                  <Link href="/sign-up">
                    <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#254f1a] px-6 text-xs font-black text-[#d2e823]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Create your page
                    </span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {profiles.map((creator) => {
                  const display = creator.displayName || `@${creator.username}`;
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
                  const initials = display
                    .replace(/^@/, "")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <Link
                      key={creator.id}
                      href={`/${creator.username}`}
                      className="group flex flex-col justify-between rounded-[2rem] border border-black/[0.06] bg-white p-6 text-[#1e2330] shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-[#254f1a]/30 dark:border-white/[0.08] dark:bg-zinc-900 dark:text-white dark:hover:border-[#d2e823]/40"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#254f1a] text-sm font-black text-[#d2e823]">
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
                                <h2 className="truncate font-heading text-base font-black text-[#1e2330] group-hover:text-[#254f1a] dark:text-white dark:group-hover:text-[#d2e823]">
                                  {display}
                                </h2>
                                {(badgeEmoji || isVip || isVerified) && (
                                  <VerifiedBadge
                                    variant={isVip ? "vip" : "blue"}
                                    emoji={badgeEmoji}
                                    size="sm"
                                  />
                                )}
                              </div>
                              <p className="truncate font-mono text-xs font-semibold text-[#535862] dark:text-zinc-400">
                                @{creator.username}
                              </p>
                            </div>
                          </div>

                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-all duration-200 group-hover:bg-[#254f1a] group-hover:text-[#d2e823] dark:bg-white/10 dark:text-white dark:group-hover:bg-[#d2e823] dark:group-hover:text-[#1e2330]">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>

                        <p className="mt-3.5 line-clamp-2 min-h-[2.5rem] text-xs font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                          {creator.bio?.trim() ||
                            `Visit ${display} on BioSpace for official links and updates.`}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-2 border-t border-black/[0.06] pt-3.5 text-[11px] font-bold text-[#535862] dark:border-white/[0.08] dark:text-zinc-400">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Link2 className="h-3.5 w-3.5 text-[#254f1a] dark:text-[#d2e823]" />
                            {creator._count.links} links
                          </span>
                          {creator._count.products > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <ShoppingBag className="h-3.5 w-3.5 text-[#502274] dark:text-[#e9c0e9]" />
                              {creator._count.products} items
                            </span>
                          )}
                        </div>
                        <span className="rounded-full bg-[#eff0ec] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1e2330] dark:bg-white/10 dark:text-zinc-200">
                          {creator.category}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Closing Plum CTA */}
        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-5xl">
              Want to be featured here?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-[15px] font-medium text-white/85 sm:text-lg">
              Publish your BioSpace page in under a minute and join thousands of creators.
            </p>
            <div className="mt-7 flex justify-center">
              <Link href="/sign-up">
                <span className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98]">
                  <span>Create your free BioSpace</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter variant="linktree" />
    </div>
  );
}
