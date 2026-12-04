"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  ExternalLink,
  Flame,
  MessageSquare,
  Music,
  QrCode,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import { PlatformIcon } from "@/components/shared/platform-icon";
import {
  calculateProPricing,
  formatUzs,
  type ProPricingConfigSnapshot,
} from "@/lib/pro-pricing";
import { LINKTREE_HOME_COPY } from "./home-copy";

const FALLBACK_PRICING = calculateProPricing();

const MARQUEE_CREATORS = [
  {
    handle: "@shahuztech",
    name: "Shahzod R.",
    role: "Tech & SaaS",
    bg: "#254f1a",
    text: "#d2e823",
    pillBg: "#d2e823",
    pillText: "#1e2330",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=180&auto=format&fit=crop&q=80",
  },
  {
    handle: "@madina.art",
    name: "Madina K.",
    role: "Illustrator",
    bg: "#e9c0e9",
    text: "#502274",
    pillBg: "#502274",
    pillText: "#ffffff",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=180&auto=format&fit=crop&q=80",
  },
  {
    handle: "@techno.uz",
    name: "Techno Hub",
    role: "Media & Reviews",
    bg: "#780016",
    text: "#e9c0e9",
    pillBg: "#ffffff",
    pillText: "#1e2330",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=180&auto=format&fit=crop&q=80",
  },
  {
    handle: "@dilnoza.fit",
    name: "Dilnoza",
    role: "Wellness Coach",
    bg: "#2665d6",
    text: "#ffffff",
    pillBg: "#d2e823",
    pillText: "#1e2330",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=180&auto=format&fit=crop&q=80",
  },
  {
    handle: "@akmal.beats",
    name: "Akmal Sound",
    role: "Music Producer",
    bg: "#d2e823",
    text: "#1e2330",
    pillBg: "#1e2330",
    pillText: "#ffffff",
    avatar:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=180&auto=format&fit=crop&q=80",
  },
  {
    handle: "@studio.luxe",
    name: "Studio Luxe",
    role: "Brand Agency",
    bg: "#502274",
    text: "#e9c0e9",
    pillBg: "#e9c0e9",
    pillText: "#1e2330",
    avatar:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=180&auto=format&fit=crop&q=80",
  },
];

export function LinktreeShowcaseSections() {
  const { locale } = useI18n();
  const copy = LINKTREE_HOME_COPY[locale];

  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [isYearly, setIsYearly] = useState(false);
  const [pricing, setPricing] = useState<ProPricingConfigSnapshot>(FALLBACK_PRICING);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [bottomClaim, setBottomClaim] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/pricing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.pricing?.monthly && data?.pricing?.yearly) {
          setPricing(data.pricing);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentPreset = copy.customize.presets[activePresetIdx] ?? copy.customize.presets[0];
  const activePlan = isYearly ? pricing.yearly : pricing.monthly;
  const hasPromoDiscount = activePlan.discountPercent > 0;
  const crossedOutAmountUzs = hasPromoDiscount
    ? isYearly
      ? activePlan.baseMonthlyEquivalentUzs
      : activePlan.baseAmountUzs
    : isYearly
      ? pricing.monthly.amountUzs
      : null;

  const handleBottomClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (bottomClaim) {
      window.location.href = `/sign-up?username=${encodeURIComponent(bottomClaim)}`;
    } else {
      window.location.href = "/sign-up";
    }
  };

  return (
    <>
      {/* SECTION 2: CUSTOMIZE & DESIGN (#e9c0e9 Lavender Pink) */}
      <section className="relative overflow-hidden bg-[#e9c0e9] py-20 text-[#1e2330] sm:py-28">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Interactive Creator Card Stack */}
            <div className="order-2 flex flex-col items-center lg:order-1 lg:col-span-6">
              <div className="relative w-full max-w-[440px]">
                {/* Backdrop Editorial Card */}
                <div
                  className="rounded-[2.25rem] p-6 shadow-[0_28px_60px_-20px_rgba(80,34,116,0.35)] transition-colors duration-500 sm:p-8"
                  style={{ backgroundColor: currentPreset.bg }}
                >
                  {/* Floating mini top social badges */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      <Sparkles className="h-3 w-3 text-[#d2e823]" />
                      <span>{currentPreset.name}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {["youtube", "instagram", "telegram"].map((plat) => (
                        <span
                          key={plat}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm"
                        >
                          <PlatformIcon platform={plat} className="h-3.5 w-3.5" />
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Profile Card */}
                  <div
                    className="rounded-[1.75rem] p-5 shadow-lg transition-all duration-500 sm:p-6"
                    style={{
                      backgroundColor: currentPreset.cardBg,
                      color: currentPreset.text,
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#d2e823] via-[#254f1a] to-[#502274] p-[2.5px]">
                        <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-base font-black text-[#1e2330]">
                          {currentPreset.handle.slice(1, 3).toUpperCase()}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-lg font-black tracking-tight">
                          {currentPreset.handle}
                        </p>
                        <p className="truncate text-xs font-semibold opacity-75">
                          {currentPreset.role}
                        </p>
                      </div>
                    </div>

                    {/* Sample links inside preview card */}
                    <div className="mt-5 space-y-2.5">
                      {currentPreset.links.map((label) => (
                        <div
                          key={label}
                          className="flex items-center justify-between rounded-full px-4 py-3 text-xs font-extrabold transition-transform duration-200 hover:scale-[1.015] sm:text-[13px]"
                          style={{
                            backgroundColor: currentPreset.pillBg,
                            color: currentPreset.pillText,
                          }}
                        >
                          <span className="truncate">{label}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        </div>
                      ))}
                    </div>

                    {/* Mini Music Strip */}
                    <div className="mt-4 flex items-center justify-between rounded-2xl border border-black/10 bg-black/[0.04] px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1db954] text-white">
                          <Music className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[11px] font-extrabold leading-tight">
                            Spotify Audio Card
                          </p>
                          <p className="text-[10px] font-medium opacity-70">
                            Auto-synced track player
                          </p>
                        </div>
                      </div>
                      <span className="h-2 w-2 rounded-full bg-[#1db954]" />
                    </div>
                  </div>
                </div>

                {/* Preset Toggle Pills under visual */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-xs font-bold text-[#502274]">
                    {copy.customize.previewHint}
                  </span>
                  {copy.customize.presets.map((preset, idx) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setActivePresetIdx(idx)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all",
                        activePresetIdx === idx
                          ? "bg-[#502274] text-white shadow-sm"
                          : "bg-white/75 text-[#502274] hover:bg-white"
                      )}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Bold Linktree Editorial Copy */}
            <div className="order-1 space-y-6 text-center lg:order-2 lg:col-span-6 lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
                {copy.customize.eyebrow}
              </span>

              <h2 className="font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#502274] sm:text-5xl lg:text-[3.35rem]">
                {copy.customize.title}
              </h2>

              <p className="mx-auto max-w-xl text-[15px] font-medium leading-relaxed text-[#3d1b59] sm:text-lg lg:mx-0">
                {copy.customize.description}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
                <Link href="/sign-up">
                  <span className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#502274] px-8 text-[15px] font-black text-white shadow-sm transition-all hover:bg-[#3f195d] active:scale-[0.98]">
                    <span>{copy.customize.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link href="/templates">
                  <span className="inline-flex h-14 items-center rounded-full border-2 border-[#502274]/35 px-7 text-[15px] font-extrabold text-[#502274] transition-colors hover:bg-[#502274]/10">
                    {copy.customize.secondaryCta}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: SHARE & MONETIZE (#780016 Rich Burgundy) */}
      <section className="relative overflow-hidden bg-[#780016] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Copy */}
            <div className="space-y-6 text-center lg:col-span-6 lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9c0e9]/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#e9c0e9]">
                {copy.monetize.eyebrow}
              </span>

              <h2 className="font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#e9c0e9] sm:text-5xl lg:text-[3.35rem]">
                {copy.monetize.title}
              </h2>

              <p className="mx-auto max-w-xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg lg:mx-0">
                {copy.monetize.description}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
                <Link href="/sign-up">
                  <span className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#e9c0e9] px-8 text-[15px] font-black text-[#1e2330] transition-all hover:bg-[#dfb0df] active:scale-[0.98]">
                    <span>{copy.monetize.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link href="/auction">
                  <span className="inline-flex h-14 items-center rounded-full border-2 border-[#e9c0e9]/40 px-7 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10">
                    {copy.monetize.secondaryCta}
                  </span>
                </Link>
              </div>
            </div>

            {/* Right Tactile Collage: Donate Card + Digital Store + Username Exchange */}
            <div className="flex justify-center lg:col-span-6">
              <div className="relative w-full max-w-[440px] space-y-4">
                {/* Telegram-Style Donate Card Preview */}
                <div className="relative overflow-hidden rounded-[24px] border border-white/15 bg-gradient-to-br from-[#2d3440] via-[#1b2029] to-[#0e1116] p-6 text-white shadow-[0_28px_60px_-20px_rgba(0,0,0,0.6)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                      <CreditCard className="h-3 w-3" />
                      {copy.monetize.cardTitle}
                    </span>
                    <div className="flex items-center gap-1 text-xl drop-shadow">
                      <span>💎</span>
                      <span>🐸</span>
                      <span>👑</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-heading text-3xl font-black tracking-tight tabular-nums sm:text-4xl">
                        377 000 <span className="text-base font-bold text-white/60">so&apos;m</span>
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-white/60">
                        ≈ $29.45 · {copy.monetize.cardSubtitle}
                      </p>
                    </div>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20">
                      <QrCode className="h-6 w-6" />
                    </span>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5">
                    <span className="font-heading text-xs font-extrabold uppercase tracking-[0.14em] text-white/90">
                      SHAHZOD ROZIQULOV
                    </span>
                    <span className="rounded-full bg-[#d2e823] px-3 py-1 text-[10.5px] font-black text-[#1e2330]">
                      {copy.monetize.cardAction}
                    </span>
                  </div>
                </div>

                {/* Bottom Duo: Storefront Item + Username Exchange Pill */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#e9c0e9] p-4 text-[#1e2330] shadow-lg">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#502274]">
                        <ShoppingBag className="h-3 w-3" />
                        <span>Store</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-black">
                        {copy.monetize.storeItemTitle}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-extrabold text-[#502274]">
                        {copy.monetize.storeItemTag}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#d2e823] p-4 text-[#1e2330] shadow-lg">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#254f1a]">
                        <Flame className="h-3 w-3" />
                        <span>Exchange</span>
                      </div>
                      <p className="mt-1 truncate font-mono text-sm font-black">
                        {copy.monetize.auctionBadge}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-[#254f1a]">
                        biospace.site/uz
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: ANALYTICS + CREATOR MARQUEE + PRICING (#f3f3f1 Neutral Editorial) */}
      <section className="relative overflow-hidden bg-[#f3f3f1] py-20 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-28">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          {/* Analytics 50/50 Split */}
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Bento Analytics Collage */}
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="mx-auto grid max-w-[460px] grid-cols-2 gap-3.5">
                <div className="col-span-2 rounded-3xl bg-[#2665d6] p-6 text-white shadow-soft">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                      {copy.analytics.viewsLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold">
                      <TrendingUp className="h-3 w-3" />
                      +38.2%
                    </span>
                  </div>
                  <p className="mt-2 font-heading text-4xl font-black tracking-tight tabular-nums">
                    128,450
                  </p>
                  <div className="mt-5 flex h-16 items-end gap-2">
                    {[38, 52, 46, 68, 60, 84, 96].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-lg bg-[#d2e823]/90 transition-all"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl bg-[#d2e823] p-5 text-[#1e2330] shadow-soft">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-75">
                    {copy.analytics.ctrLabel}
                  </p>
                  <p className="mt-2 font-heading text-3xl font-black tabular-nums">64.8%</p>
                  <p className="mt-1 text-xs font-bold opacity-80">Click-through</p>
                </div>

                <div className="rounded-3xl border border-black/[0.06] bg-white p-5 text-[#1e2330] shadow-soft dark:border-white/10 dark:bg-zinc-900 dark:text-white">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#535862] dark:text-zinc-400">
                    {copy.analytics.sourcesTitle}
                  </p>
                  <div className="mt-3 space-y-2 text-xs font-bold">
                    <div className="flex justify-between">
                      <span>Instagram</span>
                      <span className="text-[#2665d6] dark:text-[#d2e823]">48%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Telegram</span>
                      <span className="text-[#254f1a] dark:text-emerald-400">34%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>YouTube</span>
                      <span className="text-[#780016] dark:text-rose-400">18%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Copy */}
            <div className="order-1 space-y-6 text-center lg:order-2 lg:col-span-6 lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#1e2330] dark:bg-white/10 dark:text-[#d2e823]">
                {copy.analytics.eyebrow}
              </span>

              <h2 className="font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl lg:text-[3.25rem]">
                {copy.analytics.title}
              </h2>

              <p className="mx-auto max-w-xl text-[15px] font-medium leading-relaxed text-[#535862] dark:text-zinc-300 sm:text-lg lg:mx-0">
                {copy.analytics.description}
              </p>

              <div className="pt-2">
                <Link href="/features">
                  <span className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#1e2330] px-8 text-[15px] font-black text-white transition-all hover:bg-[#2c3448] active:scale-[0.98] dark:bg-[#d2e823] dark:text-[#1e2330]">
                    <span>{copy.analytics.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Trusted Creator Marquee Strip */}
          <div className="mt-24 sm:mt-28">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-heading text-3xl font-black leading-[1.06] tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl">
                {copy.analytics.trustedTitle}
              </h2>
              <p className="mt-3 text-[15px] font-medium text-[#535862] dark:text-zinc-400 sm:text-lg">
                {copy.analytics.trustedSubtitle}
              </p>
            </div>

            <div className="relative mt-10 overflow-hidden py-2">
              <div className="flex w-max animate-marquee gap-4 hover:[animation-play-state:paused]">
                {[...MARQUEE_CREATORS, ...MARQUEE_CREATORS].map((creator, idx) => (
                  <Link
                    key={`${creator.handle}-${idx}`}
                    href="/explore"
                    className="group relative flex h-64 w-56 shrink-0 flex-col justify-between overflow-hidden rounded-[28px] p-5 transition-transform duration-300 hover:-translate-y-1.5 sm:h-72 sm:w-64"
                    style={{ backgroundColor: creator.bg, color: creator.text }}
                  >
                    <div className="flex items-center justify-between">
                      <img
                        src={creator.avatar}
                        alt={creator.name}
                        className="h-14 w-14 rounded-full border-2 border-white/40 object-cover shadow-sm"
                      />
                      <ExternalLink className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-80" />
                    </div>

                    <div>
                      <p className="font-heading text-xl font-black leading-tight">
                        {creator.name}
                      </p>
                      <p className="mt-0.5 text-xs font-bold opacity-80">{creator.role}</p>
                      <span
                        className="mt-3 inline-flex items-center rounded-full px-3.5 py-1.5 font-mono text-xs font-extrabold shadow-xs"
                        style={{ backgroundColor: creator.pillBg, color: creator.pillText }}
                      >
                        biospace.site/{creator.handle.replace("@", "")}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 text-center">
              <Link href="/explore">
                <span className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-black/15 bg-white px-7 text-sm font-extrabold text-[#1e2330] transition-colors hover:bg-black/5 dark:border-white/15 dark:bg-white/10 dark:text-white">
                  <span>{copy.analytics.exploreCreators}</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </div>

          {/* Linktree-Style Clean Pricing Block */}
          <div id="pricing" className="mt-24 sm:mt-28">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
                {copy.pricing.eyebrow}
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl">
                {copy.pricing.title}
              </h2>
              <p className="mt-3 text-[15px] font-medium text-[#535862] dark:text-zinc-400 sm:text-lg">
                {copy.pricing.subtitle}
              </p>

              {/* Billing Toggle */}
              <div className="mt-7 inline-flex items-center gap-3 rounded-full border border-black/[0.08] bg-white p-1.5 pl-4 pr-3 shadow-xs dark:border-white/10 dark:bg-zinc-900">
                <span
                  className={cn(
                    "text-xs font-extrabold",
                    !isYearly ? "text-[#1e2330] dark:text-white" : "text-[#535862] dark:text-zinc-400"
                  )}
                >
                  {copy.pricing.monthly}
                </span>
                <button
                  type="button"
                  onClick={() => setIsYearly(!isYearly)}
                  role="switch"
                  aria-checked={isYearly}
                  aria-label="Toggle annual billing"
                  className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-[#254f1a] p-0.5 transition-colors"
                >
                  <span
                    className={cn(
                      "inline-block h-5 w-5 rounded-full bg-[#d2e823] shadow transition-transform duration-200",
                      isYearly ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
                <span
                  className={cn(
                    "text-xs font-extrabold",
                    isYearly ? "text-[#1e2330] dark:text-white" : "text-[#535862] dark:text-zinc-400"
                  )}
                >
                  {copy.pricing.annual}
                </span>
                <span className="rounded-full bg-[#d2e823] px-2.5 py-0.5 text-[10px] font-black text-[#1e2330]">
                  {pricing.discountPercent > 0
                    ? `-${pricing.discountPercent}%`
                    : `-${pricing.yearly.annualSavingsPercent}%`}
                </span>
              </div>
            </div>

            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
              {/* Starter Free Card */}
              <div className="flex flex-col justify-between rounded-[2rem] border border-black/[0.07] bg-white p-8 text-[#1e2330] shadow-soft dark:border-white/10 dark:bg-zinc-900 dark:text-white">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-2xl font-black">{copy.pricing.freeTitle}</h3>
                    <span className="rounded-full bg-[#eff0ec] px-3 py-1 text-[11px] font-extrabold text-[#1e2330] dark:bg-white/10 dark:text-zinc-200">
                      {copy.pricing.freeBadge}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-[#535862] dark:text-zinc-400">
                    {copy.pricing.freeDesc}
                  </p>
                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-heading text-5xl font-black tracking-tight">$0</span>
                  </div>
                  <ul className="mt-6 space-y-3 text-sm font-semibold">
                    {copy.pricing.freeItems.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#254f1a]/10 text-[#254f1a] dark:bg-[#d2e823]/20 dark:text-[#d2e823]">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href="/sign-up" className="mt-8 block">
                  <span className="flex h-13 w-full items-center justify-center rounded-full bg-[#eff0ec] text-sm font-black text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white dark:hover:bg-white/15">
                    {copy.pricing.freeCta}
                  </span>
                </Link>
              </div>

              {/* Creator PRO Card (Iconic Forest Green + Electric Lime) */}
              <div className="flex flex-col justify-between rounded-[2rem] bg-[#254f1a] p-8 text-white shadow-[0_24px_60px_-20px_rgba(37,79,26,0.45)]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-2xl font-black text-[#d2e823]">
                      {copy.pricing.proTitle}
                    </h3>
                    {hasPromoDiscount && (
                      <span className="rounded-full bg-[#d2e823] px-3 py-1 text-[11px] font-black text-[#1e2330]">
                        -{activePlan.discountPercent}%
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-white/85">
                    {copy.pricing.proDesc}
                  </p>

                  <div className="mt-6 flex flex-wrap items-baseline gap-2">
                    <span className="font-heading text-4xl font-black tracking-tight text-white tabular-nums">
                      {formatUzs(activePlan.monthlyEquivalentUzs)}
                    </span>
                    {crossedOutAmountUzs !== null &&
                      crossedOutAmountUzs > activePlan.monthlyEquivalentUzs && (
                        <span className="text-sm font-bold text-white/50 line-through">
                          {formatUzs(crossedOutAmountUzs)}
                        </span>
                      )}
                    <span className="text-xs font-semibold text-white/80">
                      {copy.pricing.perMonth}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#d2e823]">
                    {activePlan.usdDisplay}
                    {isYearly
                      ? ` · ${copy.pricing.billedYearlyPrefix}: ${formatUzs(activePlan.amountUzs)}`
                      : ""}
                  </p>

                  <ul className="mt-6 space-y-3 text-sm font-semibold text-white/95">
                    {copy.pricing.proItems.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
                          <Check className="h-3 w-3" strokeWidth={3.2} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href="/pricing" className="mt-8 block">
                  <span className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] text-sm font-black text-[#1e2330] transition-transform hover:brightness-95 active:scale-[0.98]">
                    <span>{copy.pricing.proCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: FAQ (#2665d6 Cobalt Blue) */}
      <section id="faq" className="bg-[#2665d6] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <h2 className="font-heading text-4xl font-black tracking-[-0.04em] text-white sm:text-5xl">
              {copy.faq.title}
            </h2>
            <p className="mt-3 text-[15px] font-medium text-white/85 sm:text-lg">
              {copy.faq.subtitle}
            </p>
          </div>

          <div className="space-y-3.5">
            {copy.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-[22px] bg-white text-[#1e2330] shadow-sm transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-heading text-[16px] font-extrabold leading-snug sm:text-lg">
                      {item.q}
                    </span>
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-transform duration-300",
                        isOpen && "rotate-180 bg-[#2665d6] text-white"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 text-sm font-medium leading-relaxed text-[#535862] sm:text-[15px]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[22px] bg-white/15 p-6 backdrop-blur-sm sm:flex-row">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-extrabold text-white">
                  {copy.faq.contactTitle}
                </h3>
                <p className="text-xs font-medium text-white/80 sm:text-sm">
                  {copy.faq.contactDesc}
                </p>
              </div>
            </div>
            <Link href="/contact" className="w-full sm:w-auto">
              <span className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-6 text-xs font-black text-[#1e2330] transition-transform hover:scale-[1.02] sm:w-auto">
                <span>{copy.faq.contactCta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 6: GIANT PLUM CLOSING CTA (#502274 Deep Plum — flows into Linktree Card Footer) */}
      <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
            {copy.closing.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
            {copy.closing.subtitle}
          </p>

          <form
            onSubmit={handleBottomClaim}
            className="mx-auto mt-8 flex max-w-[34rem] flex-col gap-3 sm:flex-row sm:items-center"
          >
            <label className="flex h-14 min-w-0 flex-1 cursor-text items-center rounded-xl bg-white px-4 text-[#1e2330] shadow-lg ring-2 ring-transparent focus-within:ring-[#d2e823]">
              <span className="shrink-0 select-none text-[15px] font-semibold text-[#6b7280]">
                biospace.site/
              </span>
              <input
                type="text"
                placeholder={copy.hero.placeholder}
                aria-label={copy.closing.cta}
                value={bottomClaim}
                onChange={(e) =>
                  setBottomClaim(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                }
                className="w-full min-w-0 bg-transparent py-2 pl-0.5 text-[15px] font-bold text-[#1e2330] placeholder:font-medium placeholder:text-zinc-400 focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="group inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-[#d2e823] px-7 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98]"
            >
              <span>{copy.closing.cta}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
