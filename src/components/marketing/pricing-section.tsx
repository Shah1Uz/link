"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  calculateProPricing,
  formatUzs,
  type ProPricingConfigSnapshot,
} from "@/lib/pro-pricing";

interface PricingSectionProps {
  showHeading?: boolean;
}

const FALLBACK_PRICING = calculateProPricing();

export function PricingSection({ showHeading = true }: PricingSectionProps) {
  const [isYearly, setIsYearly] = useState(false);
  const [pricing, setPricing] = useState<ProPricingConfigSnapshot>(FALLBACK_PRICING);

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

  const activePlan = isYearly ? pricing.yearly : pricing.monthly;
  const hasPromoDiscount = activePlan.discountPercent > 0;
  const crossedOutAmountUzs = hasPromoDiscount
    ? isYearly
      ? activePlan.baseMonthlyEquivalentUzs
      : activePlan.baseAmountUzs
    : isYearly
      ? pricing.monthly.amountUzs
      : null;

  return (
    <section
      id="pricing"
      className="relative overflow-hidden bg-[#f3f3f1] py-20 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className={cn("mx-auto max-w-2xl text-center", showHeading ? "mb-12" : "mb-10")}>
          {showHeading && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
                <Sparkles className="h-3.5 w-3.5" />
                Fair &amp; Transparent Pricing
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl">
                Plans for creators of every stage
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] font-medium leading-relaxed text-[#535862] dark:text-zinc-400 sm:text-lg">
                Start completely free, and unlock powerful pro analytics and branding
                removal when your audience takes off.
              </p>
            </>
          )}

          {/* Signature Homepage Billing Toggle */}
          <div className={cn("flex justify-center", showHeading ? "mt-7" : "")}>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-black/[0.08] bg-white p-1.5 pl-4 pr-3 shadow-xs dark:border-white/10 dark:bg-zinc-900">
              <span
                className={cn(
                  "text-xs font-extrabold transition-colors",
                  !isYearly ? "text-[#1e2330] dark:text-white" : "text-[#535862] dark:text-zinc-400"
                )}
              >
                Monthly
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
                  "text-xs font-extrabold transition-colors",
                  isYearly ? "text-[#1e2330] dark:text-white" : "text-[#535862] dark:text-zinc-400"
                )}
              >
                Annual
              </span>
              <span className="rounded-full bg-[#d2e823] px-2.5 py-0.5 text-[10px] font-black text-[#1e2330]">
                {pricing.discountPercent > 0
                  ? `-${pricing.discountPercent}% Sale`
                  : `-${pricing.yearly.annualSavingsPercent}%`}
              </span>
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:gap-8">
          {/* Starter Free Card */}
          <div className="flex flex-col justify-between rounded-[2rem] border border-black/[0.07] bg-white p-8 text-[#1e2330] shadow-soft dark:border-white/10 dark:bg-zinc-900 dark:text-white">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-2xl font-black">Starter Free</h3>
                <span className="rounded-full bg-[#eff0ec] px-3 py-1 text-[11px] font-extrabold text-[#1e2330] dark:bg-white/10 dark:text-zinc-200">
                  Forever Free
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-[#535862] dark:text-zinc-400">
                Everything you need to launch a beautiful public profile and share links.
              </p>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-heading text-5xl font-black tracking-tight">$0</span>
                <span className="text-sm font-semibold text-[#535862] dark:text-zinc-400">
                  / forever
                </span>
              </div>

              <ul className="mt-7 space-y-3 text-sm font-semibold">
                {[
                  "1 Custom Public Profile (biospace.site/username)",
                  "Up to 10 Active Links",
                  "Access to 10 Standard Templates",
                  "Standard QR Code Generator",
                  "7-Day Basic Analytics",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#254f1a]/10 text-[#254f1a] dark:bg-[#d2e823]/20 dark:text-[#d2e823]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
                {["BioSpace Branding Removal", "Scheduled & Expiring Links"].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-[#535862]/60 dark:text-zinc-500"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      <X className="h-3 w-3" />
                    </span>
                    <span className="line-through">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link href="/sign-up" className="mt-8 block">
              <span className="flex h-13 w-full items-center justify-center rounded-full bg-[#eff0ec] text-sm font-black text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white dark:hover:bg-white/15">
                Get Started Free
              </span>
            </Link>
          </div>

          {/* Creator PRO Card (Iconic Forest Green + Chartreuse Lime) */}
          <div className="relative flex flex-col justify-between rounded-[2rem] bg-[#254f1a] p-8 text-white shadow-[0_24px_60px_-20px_rgba(37,79,26,0.45)]">
            <div className="absolute -top-3.5 left-1/2 z-20 -translate-x-1/2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#d2e823] px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#1e2330] shadow-md">
                <Sparkles className="h-3 w-3" />
                <span>Recommended</span>
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-2xl font-black text-[#d2e823]">Creator PRO</h3>
                {hasPromoDiscount && (
                  <span className="rounded-full bg-[#d2e823] px-3 py-1 text-[11px] font-black text-[#1e2330]">
                    -{activePlan.discountPercent}%
                    {activePlan.discountLabel ? ` · ${activePlan.discountLabel}` : ""}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm font-medium text-white/85">
                Advanced customization, deep analytics, and zero BioSpace branding.
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-2">
                <span
                  key={`${isYearly ? "yearly" : "monthly"}-${activePlan.monthlyEquivalentUzs}`}
                  className="font-heading text-4xl font-black tracking-tight text-white tabular-nums"
                >
                  {formatUzs(activePlan.monthlyEquivalentUzs)}
                </span>
                {crossedOutAmountUzs !== null &&
                  crossedOutAmountUzs > activePlan.monthlyEquivalentUzs && (
                    <span className="text-sm font-bold text-white/50 line-through">
                      {formatUzs(crossedOutAmountUzs)}
                    </span>
                  )}
                <span className="text-xs font-semibold text-white/80">
                  / month {isYearly && `(billed ${formatUzs(activePlan.amountUzs)}/yr)`}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-bold text-[#d2e823]">
                {hasPromoDiscount
                  ? `${activePlan.usdDisplay} · Save ${formatUzs(activePlan.savingsUzs)} (-${activePlan.discountPercent}%)`
                  : isYearly
                    ? `${activePlan.usdDisplay} · Save ${pricing.yearly.annualSavingsPercent}% with annual billing`
                    : `${activePlan.usdDisplay} · Switch to annual and save ${pricing.yearly.annualSavingsPercent}%`}
              </p>

              <ul className="mt-7 space-y-3 text-sm font-semibold text-white/95">
                {[
                  "Unlimited Active Links & Collections",
                  "Remove BioSpace Branding",
                  "All 20+ Premium & Pro Templates",
                  "Full 90-Day Advanced Analytics (Referrers, Geo, Devices)",
                  "Scheduled Links & Automatic Expiration",
                  "Custom Styled SVG/PNG QR Codes with Logos",
                  "Verified Creator Badge Support",
                ].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
                      <Check className="h-3 w-3" strokeWidth={3.2} />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Link href="/sign-up?plan=pro" className="block">
                <span className="group flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] text-sm font-black text-[#1e2330] transition-transform hover:brightness-95 active:scale-[0.98]">
                  <span>Upgrade to PRO</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white/75">
                <ShieldCheck className="h-3.5 w-3.5 text-[#d2e823]" />
                Cancel anytime · 14-day money-back guarantee
              </p>
            </div>
          </div>
        </div>

        <p className="mx-auto mt-10 max-w-xl text-center text-xs font-medium text-[#535862] dark:text-zinc-400">
          Every plan includes unlimited profile views, SSL hosting, and community support.
        </p>
      </div>
    </section>
  );
}
