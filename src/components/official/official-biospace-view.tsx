"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Share,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { BioSpaceVerifiedBadge } from "@/components/profile/biospace-verified-badge";
import type {
  OfficialPageConfig,
  OfficialSection,
  OfficialSectionItem,
} from "@/lib/official-page";

function isExternalHref(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function PlayfulEyesHero({
  logoUrl,
  title,
  showPlayfulEyes,
  textColor,
}: {
  logoUrl: string;
  title: string;
  showPlayfulEyes: boolean;
  textColor: string;
}) {
  return (
    <div className="relative mx-auto flex h-[148px] w-[220px] items-center justify-center">
      {/* Left Playful Eyes Sticker */}
      {showPlayfulEyes && (
        <motion.svg
          viewBox="0 0 80 56"
          className="pointer-events-none absolute left-1 top-1 h-11 w-16 drop-shadow-xs"
          animate={{ y: [0, -3, 0], rotate: [-8, -3, -8] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden="true"
        >
          <ellipse cx="22" cy="28" rx="17" ry="23" fill="#ffffff" stroke="#111" strokeWidth="2.5" />
          <ellipse cx="54" cy="28" rx="17" ry="23" fill="#ffffff" stroke="#111" strokeWidth="2.5" />
          <ellipse cx="27" cy="26" rx="8.5" ry="12" fill="#231815" />
          <ellipse cx="59" cy="26" rx="8.5" ry="12" fill="#231815" />
          <circle cx="24" cy="22" r="3" fill="#ffffff" />
          <circle cx="56" cy="22" r="3" fill="#ffffff" />
        </motion.svg>
      )}

      {/* Center Official BioSpace Emblem or Custom Logo */}
      {logoUrl ? (
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[2.5px] border-black bg-white shadow-[0_6px_0_#000]">
          <img src={logoUrl} alt={title} className="h-full w-full object-cover" />
        </div>
      ) : (
        <div
          className="flex h-28 w-28 items-center justify-center rounded-[28px] transition-transform duration-300 hover:scale-105"
          style={{ color: textColor }}
        >
          <svg viewBox="0 0 120 120" fill="currentColor" className="h-28 w-28" aria-hidden="true">
            {/* Bold geometric BioSpace starburst + stem emblem */}
            <rect x="52" y="10" width="16" height="44" rx="4" />
            <rect x="52" y="70" width="16" height="40" rx="4" />
            <rect x="14" y="48" width="92" height="16" rx="4" />
            <rect
              x="52"
              y="12"
              width="16"
              height="88"
              rx="4"
              transform="rotate(45 60 56)"
            />
            <rect
              x="52"
              y="12"
              width="16"
              height="88"
              rx="4"
              transform="rotate(-45 60 56)"
            />
          </svg>
        </div>
      )}

      {/* Right Playful Eyes Sticker */}
      {showPlayfulEyes && (
        <motion.svg
          viewBox="0 0 80 56"
          className="pointer-events-none absolute bottom-1 right-0 h-11 w-16 drop-shadow-xs"
          animate={{ y: [0, 3, 0], rotate: [8, 3, 8] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden="true"
        >
          <ellipse cx="22" cy="28" rx="17" ry="23" fill="#ffffff" stroke="#111" strokeWidth="2.5" />
          <ellipse cx="54" cy="28" rx="17" ry="23" fill="#ffffff" stroke="#111" strokeWidth="2.5" />
          <ellipse cx="18" cy="30" rx="8.5" ry="12" fill="#231815" />
          <ellipse cx="50" cy="30" rx="8.5" ry="12" fill="#231815" />
          <circle cx="15" cy="26" r="3" fill="#ffffff" />
          <circle cx="47" cy="26" r="3" fill="#ffffff" />
        </motion.svg>
      )}
    </div>
  );
}

function CarouselShell({
  title,
  textColor,
  children,
}: {
  title?: string;
  textColor: string;
  children: React.ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 280, behavior: "smooth" });
  };

  return (
    <section className="relative w-full">
      {title && (
        <h2
          className="mb-3.5 px-4 text-center font-heading text-[16px] font-extrabold tracking-[-0.015em]"
          style={{ color: textColor }}
        >
          {title}
        </h2>
      )}

      <div className="group/carousel relative">
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Oldingi"
          className="absolute left-1 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black bg-white text-black shadow-[0_3px_0_#000] opacity-0 transition-opacity group-hover/carousel:opacity-100 md:flex cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
        </button>

        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 pt-1 scrollbar-none"
        >
          {children}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label="Keyingi"
          className="absolute right-1 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black bg-white text-black shadow-[0_3px_0_#000] opacity-0 transition-opacity group-hover/carousel:opacity-100 md:flex cursor-pointer"
        >
          <ChevronRight className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>
    </section>
  );
}

export function OfficialBioSpaceView({ config }: { config: OfficialPageConfig }) {
  const [activeTab, setActiveTab] = useState<"home" | "shop">("home");

  const shareUrl = async (url: string, title: string) => {
    const absoluteUrl =
      typeof window !== "undefined" && !isExternalHref(url)
        ? `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`
        : url;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url: absoluteUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(absoluteUrl);
      toast.success("Havola nusxalandi!");
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  };

  const enabledSections = config.sections.filter(
    (s) => s.isEnabled && s.items.length > 0
  );
  const hasShop = config.showShopTab && config.shopItems.length > 0;

  const renderCardLink = (
    item: OfficialSectionItem,
    className: string,
    children: React.ReactNode
  ) => {
    const href = item.url || "/";
    if (isExternalHref(href)) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  };

  const renderSection = (section: OfficialSection) => {
    if (section.type === "NEWS_CAROUSEL") {
      return (
        <CarouselShell
          key={section.id}
          title={section.title || undefined}
          textColor={config.textColor}
        >
          {section.items.map((item) => (
            <div
              key={item.id}
              className="relative w-[286px] shrink-0 snap-center overflow-hidden rounded-[26px] border-[2.5px] border-black bg-white shadow-[0_6px_0_#000] transition-transform duration-200 hover:-translate-y-0.5 sm:w-[322px]"
            >
              {renderCardLink(
                item,
                "block p-3.5 pb-4",
                <>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-zinc-100">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#254f1a] to-[#0f172a] p-4 text-center text-white">
                        <span className="font-heading text-xl font-black text-[#d2e823]">
                          {item.subtitle || "BioSpace"}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 px-1">
                    <div className="w-6 shrink-0" />
                    <p className="line-clamp-2 text-center font-heading text-[15px] font-extrabold leading-snug text-[#0e1012]">
                      {item.title}
                    </p>
                    <span className="w-6 shrink-0" />
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  shareUrl(item.url, item.title);
                }}
                aria-label="Ulashish"
                className="absolute bottom-3.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          ))}
        </CarouselShell>
      );
    }

    if (section.type === "FEATURED_USERS") {
      return (
        <CarouselShell
          key={section.id}
          title={section.title || "Featured BioSpacers"}
          textColor={config.textColor}
        >
          {section.items.map((item) => {
            const cleanHandle = (item.username || "").replace(/^@/, "");
            const targetUrl = item.url || (cleanHandle ? `/${cleanHandle}` : "/");
            const topBg = item.cardTopBg || "#222222";

            return (
              <div
                key={item.id}
                className="relative flex w-[184px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border-[2.5px] border-black bg-white shadow-[0_6px_0_#000] transition-transform duration-200 hover:-translate-y-0.5 sm:w-[202px]"
              >
                {renderCardLink(
                  { ...item, url: targetUrl },
                  "flex flex-1 flex-col",
                  <>
                    {/* Top Dark/Colored Profile Preview Half */}
                    <div
                      className="flex flex-col items-center px-3.5 pb-5 pt-5 text-center text-white"
                      style={{ backgroundColor: topBg }}
                    >
                      <div className="flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-full bg-white/15 text-xl font-black text-white ring-2 ring-white/20">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          item.title.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <p className="mt-3 w-full truncate font-heading text-[14.5px] font-black tracking-tight text-white">
                        {item.title}
                      </p>
                      {cleanHandle && (
                        <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-mono text-[11px] font-semibold text-white/80">
                          <Sparkles className="h-3 w-3 shrink-0 text-[#d2e823]" />
                          <span className="truncate">/{cleanHandle}</span>
                        </p>
                      )}
                    </div>

                    {/* Bottom Crisp White Caption Half */}
                    <div className="flex flex-1 items-center justify-between gap-1.5 bg-white px-3.5 py-3.5 pr-9 text-left">
                      <p className="line-clamp-2 text-[12.5px] font-bold leading-snug text-[#0e1012]">
                        {item.subtitle || `${item.title} Official BioSpace`}
                      </p>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    shareUrl(targetUrl, item.title);
                  }}
                  aria-label="Ulashish"
                  className="absolute bottom-2.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </CarouselShell>
      );
    }

    if (section.type === "MEDIA_CAROUSEL") {
      return (
        <CarouselShell
          key={section.id}
          title={section.title || undefined}
          textColor={config.textColor}
        >
          {section.items.map((item) => (
            <div
              key={item.id}
              className="relative w-[198px] shrink-0 snap-start overflow-hidden rounded-[24px] border-[2.5px] border-black bg-white shadow-[0_6px_0_#000] transition-transform duration-200 hover:-translate-y-0.5 sm:w-[218px]"
            >
              {renderCardLink(
                item,
                "block",
                <>
                  <div className="relative aspect-square w-full overflow-hidden bg-zinc-900">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-500 to-indigo-600 p-4 text-center font-heading text-lg font-black text-white">
                        {item.title}
                      </div>
                    )}
                    {item.badgeText && (
                      <span className="absolute left-3 top-3 rounded-full border border-black bg-[#d2e823] px-2.5 py-0.5 text-[10px] font-black uppercase text-black">
                        {item.badgeText}
                      </span>
                    )}
                  </div>
                  <div className="bg-white px-3.5 py-3 pr-9 text-left">
                    <p className="truncate font-heading text-[13.5px] font-extrabold text-[#0e1012]">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="mt-0.5 truncate text-[11.5px] font-semibold text-zinc-500">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  shareUrl(item.url, item.title);
                }}
                aria-label="Ulashish"
                className="absolute bottom-2.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          ))}
        </CarouselShell>
      );
    }

    // BUTTON_LIST
    return (
      <section key={section.id} className="w-full px-4">
        {section.title && (
          <h2
            className="mb-3.5 text-center font-heading text-[16px] font-extrabold tracking-[-0.015em]"
            style={{ color: config.textColor }}
          >
            {section.title}
          </h2>
        )}
        <div className="space-y-3">
          {section.items.map((item) => (
            <div key={item.id} className="relative">
              {renderCardLink(
                item,
                "flex min-h-[58px] w-full items-center justify-center gap-3 rounded-full border-[2.5px] border-black bg-white px-12 py-3.5 text-center font-heading text-[15px] font-extrabold text-[#0e1012] shadow-[0_5px_0_#000] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_#000]",
                <>
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="absolute left-3 h-9 w-9 rounded-full border border-black/15 object-cover"
                    />
                  )}
                  <span className="line-clamp-1">{item.title}</span>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  shareUrl(item.url, item.title);
                }}
                aria-label="Ulashish"
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div
      className="min-h-screen w-full pb-20 transition-colors"
      style={{ backgroundColor: config.bgColor, color: config.textColor }}
    >
      <div className="mx-auto flex w-full max-w-[680px] flex-col items-center">
        {/* Top Floating Action Bar */}
        <header className="flex w-full items-center justify-between px-4 pb-2 pt-5">
          <Link
            href="/"
            aria-label="BioSpace Home"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/10 transition-transform hover:scale-105 hover:bg-black/15"
            style={{ color: config.textColor }}
          >
            <Sparkles className="h-5 w-5" strokeWidth={2.5} />
          </Link>

          <button
            type="button"
            onClick={() => shareUrl("/biospace", config.title)}
            aria-label="Sahifani ulashish"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/10 transition-transform hover:scale-105 hover:bg-black/15 cursor-pointer"
            style={{ color: config.textColor }}
          >
            <Share className="h-4 w-4 stroke-[2.3]" />
          </button>
        </header>

        {/* Hero Emblem + Title + Subtitle + Socials + BioSpace Verified Pill */}
        <div className="flex w-full flex-col items-center px-4 pb-6 pt-1 text-center">
          <PlayfulEyesHero
            logoUrl={config.logoUrl}
            title={config.title}
            showPlayfulEyes={config.showPlayfulEyes}
            textColor={config.textColor}
          />

          <h1
            className="mt-2 font-heading text-[28px] font-black tracking-[-0.03em] sm:text-[32px]"
            style={{ color: config.textColor }}
          >
            {config.title}
          </h1>

          {config.subtitle && (
            <p
              className="mt-1 max-w-md text-[14.5px] font-semibold leading-relaxed opacity-90 sm:text-[15.5px]"
              style={{ color: config.textColor }}
            >
              {config.subtitle}
            </p>
          )}

          {/* Social Icons Row */}
          {config.socials.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {config.socials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={soc.platform}
                  title={soc.platform}
                  className="flex h-10 w-10 items-center justify-center rounded-full shadow-xs transition-transform duration-200 hover:scale-110 active:scale-95"
                >
                  <PlatformIcon
                    platform={soc.platform}
                    size={36}
                    className="h-9 w-9 rounded-full"
                  />
                </a>
              ))}
            </div>
          )}

          {/* Official BioSpace Verified Pill (opens pure white official verification sheet) */}
          {config.verifiedEnabled && (
            <div className="mt-4">
              <BioSpaceVerifiedBadge
                displayName={config.title}
                username="biospace"
                avatarUrl={config.logoUrl || null}
                textColor={config.textColor}
                className="border-black/15 bg-black/10 hover:bg-black/15"
              />
            </div>
          )}

          {/* Optional Home | Shop Pill Switcher (matching screenshot) */}
          {hasShop && (
            <div className="mt-6 inline-grid grid-cols-2 rounded-full bg-black/15 p-1 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => setActiveTab("home")}
                className={cn(
                  "min-w-[104px] rounded-full px-5 py-2 text-[13.5px] font-extrabold transition-all cursor-pointer",
                  activeTab === "home"
                    ? "bg-white text-[#0e1012] shadow-sm"
                    : "opacity-80 hover:opacity-100"
                )}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("shop")}
                className={cn(
                  "min-w-[104px] rounded-full px-5 py-2 text-[13.5px] font-extrabold transition-all cursor-pointer",
                  activeTab === "shop"
                    ? "bg-white text-[#0e1012] shadow-sm"
                    : "opacity-80 hover:opacity-100"
                )}
              >
                Shop
              </button>
            </div>
          )}
        </div>

        {/* Dynamic Sections */}
        {activeTab === "home" ? (
          <div className="w-full space-y-7">
            {enabledSections.map((sec) => renderSection(sec))}
          </div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-4 px-4">
            {config.shopItems.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-[24px] border-[2.5px] border-black bg-white shadow-[0_6px_0_#000] transition-transform duration-200 hover:-translate-y-0.5"
              >
                {renderCardLink(
                  { id: item.id, title: item.title, url: item.url },
                  "block",
                  <>
                    <div className="relative aspect-square w-full overflow-hidden bg-zinc-100">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#254f1a] text-[#d2e823] font-heading text-lg font-black">
                          BioSpace
                        </div>
                      )}
                      {item.badge && (
                        <span className="absolute left-2.5 top-2.5 rounded-full border border-black bg-[#d2e823] px-2.5 py-0.5 text-[10px] font-black uppercase text-black">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 text-left">
                      <p className="line-clamp-2 font-heading text-[13.5px] font-extrabold leading-snug text-[#0e1012]">
                        {item.title}
                      </p>
                      {item.priceLabel && (
                        <p className="mt-1.5 inline-block rounded-full bg-black px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#d2e823]">
                          {item.priceLabel}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Bottom Official CTA Pill */}
        {config.footerCtaText && (
          <div className="mt-12 px-4">
            <Link
              href={config.footerCtaUrl || "/sign-up"}
              className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-white px-6 py-3 text-xs font-extrabold text-black shadow-[0_4px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{config.footerCtaText}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
