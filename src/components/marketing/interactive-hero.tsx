"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, QrCode, TrendingUp, CreditCard, Sparkles } from "lucide-react";
import { PhoneMockup } from "./phone-mockup";
import { useI18n } from "@/components/i18n-provider";
import { LINKTREE_HOME_COPY } from "./home-copy";

const heroPresets = [
  {
    name: "Chartreuse",
    swatch: "#d2e823",
    theme: {
      backgroundColor: "#254f1a",
      backgroundType: "gradient",
      backgroundGradient: "linear-gradient(160deg, #16330f 0%, #254f1a 55%, #376d23 100%)",
      buttonColor: "#d2e823",
      buttonTextColor: "#1e2330",
      buttonBorderColor: "#d2e823",
      buttonRadius: "9999px",
      textColor: "#f7fee7",
      accentColor: "#d2e823",
    },
  },
  {
    name: "Plum Pop",
    swatch: "#e9c0e9",
    theme: {
      backgroundColor: "#502274",
      backgroundType: "gradient",
      backgroundGradient: "linear-gradient(160deg, #3b1557 0%, #502274 60%, #7334a1 100%)",
      buttonColor: "#e9c0e9",
      buttonTextColor: "#2e1045",
      buttonBorderColor: "#e9c0e9",
      buttonRadius: "9999px",
      textColor: "#fdf4ff",
      accentColor: "#e9c0e9",
    },
  },
  {
    name: "Creator Dark",
    swatch: "#10b981",
    theme: {
      backgroundColor: "#0d1117",
      backgroundType: "gradient",
      backgroundGradient: "linear-gradient(135deg, #0d1117 0%, #161b22 50%, #064e3b 100%)",
      buttonColor: "#10b981",
      buttonTextColor: "#042f2e",
      buttonBorderColor: "#34d399",
      buttonRadius: "16px",
      textColor: "#f0fdf4",
      accentColor: "#10b981",
    },
  },
  {
    name: "Sand Warm",
    swatch: "#f97316",
    theme: {
      backgroundColor: "#fff7ed",
      backgroundType: "gradient",
      backgroundGradient: "linear-gradient(180deg, #ffedd5 0%, #fff7ed 60%, #fed7aa 100%)",
      buttonColor: "#1e2330",
      buttonTextColor: "#ffffff",
      buttonBorderColor: "#1e2330",
      buttonRadius: "9999px",
      textColor: "#1e2330",
      accentColor: "#ea580c",
    },
  },
];

export function InteractiveHero() {
  const { locale } = useI18n();
  const copy = LINKTREE_HOME_COPY[locale].hero;
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [claimedUsername, setClaimedUsername] = useState("");

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (claimedUsername) {
      window.location.href = `/sign-up?username=${encodeURIComponent(claimedUsername)}`;
    } else {
      window.location.href = "/sign-up";
    }
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#254f1a] pb-16 pt-28 text-white sm:pb-24 sm:pt-32 lg:min-h-[88vh] lg:pt-36">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: High-Impact Linktree Typography + Claim Input */}
          <div className="space-y-6 text-center lg:col-span-7 lg:text-left">
            <h1 className="animate-fade-up font-heading text-[2.65rem] font-black leading-[0.98] tracking-[-0.045em] text-[#d2e823] sm:text-[3.8rem] lg:text-[4.75rem]">
              {copy.titleStart}
              <br />
              <span className="text-[#d2e823]">{copy.titleHighlight}</span>
            </h1>

            <p className="mx-auto max-w-xl animate-fade-up text-[15px] font-medium leading-relaxed text-white/90 [animation-delay:120ms] sm:text-lg lg:mx-0">
              {copy.subtitle}
            </p>

            {/* Signature Linktree White Input + Soft Lavender Pill Button */}
            <div className="mx-auto max-w-[34rem] animate-fade-up pt-2 [animation-delay:200ms] lg:mx-0">
              <form onSubmit={handleClaim} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex h-14 min-w-0 flex-1 cursor-text items-center rounded-xl bg-white px-4 text-[#1e2330] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.35)] ring-2 ring-transparent transition-all focus-within:ring-[#d2e823]">
                  <span className="shrink-0 select-none text-[15px] font-semibold text-[#6b7280]">
                    biospace.site/
                  </span>
                  <input
                    type="text"
                    placeholder={copy.placeholder}
                    aria-label={copy.cta}
                    value={claimedUsername}
                    onChange={(e) =>
                      setClaimedUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                      )
                    }
                    className="w-full min-w-0 bg-transparent py-2 pl-0.5 text-[15px] font-bold text-[#1e2330] placeholder:font-medium placeholder:text-zinc-400 focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="group inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-[#e9c0e9] px-7 text-[15px] font-black text-[#1e2330] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.35)] transition-all duration-200 hover:bg-[#dfb0df] active:scale-[0.98]"
                >
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-white/80 lg:justify-start">
                <span>{copy.subNote}</span>
                <Link
                  href="/templates"
                  className="inline-flex items-center gap-1 text-[#d2e823] hover:underline"
                >
                  <span>{copy.templatesLink}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  href="/auction"
                  className="inline-flex items-center gap-1 text-[#e9c0e9] hover:underline"
                >
                  <span>{copy.auctionLink}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Tilted Collage + PhoneMockup */}
          <div className="flex animate-fade-up flex-col items-center justify-center [animation-delay:160ms] lg:col-span-5">
            {/* Compact Interactive Theme Pill Selector */}
            <div className="mb-5 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-black/25 p-1.5 backdrop-blur-md">
              {heroPresets.map((preset, index) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setSelectedPreset(index)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${selectedPreset === index
                      ? "bg-white text-[#1e2330] shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            <div className="relative flex items-center justify-center">
              {/* Floating Linktree-style Click Donate Card Badge (Left) */}
              <div className="absolute -left-16 bottom-28 z-20 hidden w-48 -rotate-6 animate-float rounded-2xl bg-[#d2e823] p-3.5 text-[#1e2330] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.45)] [animation-delay:400ms] xl:block">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#254f1a] text-[#d2e823]">
                    <CreditCard className="h-3.5 w-3.5" />
                  </span>
                  <span className="rounded-full bg-[#254f1a]/15 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#254f1a]">
                    Click Pay
                  </span>
                </div>
                <p className="mt-2.5 font-heading text-base font-black tracking-tight">
                  1 250 000 so&apos;m
                </p>
                <p className="text-[11px] font-bold opacity-80">{copy.donateCardLabel}</p>
              </div>

              {/* Floating Linktree-style Lavender Metrics Badge (Right) */}
              <div className="absolute -right-14 top-16 z-20 hidden rotate-6 animate-float items-center gap-2.5 rounded-2xl bg-[#e9c0e9] px-3.5 py-3 text-[#1e2330] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.45)] [animation-delay:1.1s] xl:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#502274] text-[#e9c0e9]">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#502274]">
                    {copy.qrCardLabel}
                  </p>
                  <p className="font-heading text-base font-black text-[#1e2330]">
                    {copy.qrCardValue}
                  </p>
                </div>
              </div>

              {/* Floating QR Pill */}
              <div className="absolute -right-10 bottom-14 z-20 hidden -rotate-3 animate-float items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[#1e2330] shadow-lift [animation-delay:1.8s] xl:flex">
                <QrCode className="h-4 w-4 text-[#254f1a]" />
                <span className="text-xs font-extrabold">QR · Instant</span>
                <Sparkles className="h-3.5 w-3.5 text-[#502274]" />
              </div>

              {/* Main Interactive Phone Mockup */}
              <div className="transform transition-transform duration-500 ease-out-expo lg:rotate-[1.5deg] lg:hover:rotate-0">
                <PhoneMockup theme={heroPresets[selectedPreset].theme} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
