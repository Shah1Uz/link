export type ProBillingCycle = "monthly" | "yearly";

export const DEFAULT_PRO_MONTHLY_UZS = 12800;
export const DEFAULT_PRO_YEARLY_UZS = 123000;
export const UZS_PER_USD = 12800;

export interface ProPlanDetails {
  billingCycle: ProBillingCycle;
  planKey: "PRO_MONTHLY" | "PRO_YEARLY";
  durationDays: 30 | 365;
  baseAmountUzs: number;
  amountUzs: number;
  discountPercent: number;
  discountLabel: string | null;
  savingsUzs: number;
  monthlyEquivalentUzs: number;
  baseMonthlyEquivalentUzs: number;
  usdDisplay: string;
  usdNumber: number;
  baseUsdNumber: number;
  annualSavingsPercent: number;
  labelUz: string;
}

export interface ProPricingConfigSnapshot {
  monthlyBaseUzs: number;
  yearlyBaseUzs: number;
  yearlyAutoCalculated: boolean;
  discountPercent: number;
  discountLabel: string | null;
  monthly: ProPlanDetails;
  yearly: ProPlanDetails;
}

export interface ProPricingInput {
  proMonthlyPriceUzs?: number | null;
  proYearlyPriceUzs?: number | null;
  proDiscountPercent?: number | null;
  proDiscountLabel?: string | null;
  envMonthlyUzs?: number;
  envYearlyUzs?: number;
}

export function formatUzs(amount: number): string {
  return `${Math.round(amount).toLocaleString("ru-RU")} so'm`;
}

export function formatUsdEquivalent(uzsPerMonth: number): string {
  const usd = uzsPerMonth / UZS_PER_USD;
  if (usd >= 5) return `$${Math.round(usd)}/oy`;
  if (usd >= 1) return `$${Number(usd.toFixed(1))}/oy`;
  return `$${usd.toFixed(2)}/oy`;
}

function toUsdNumber(uzsPerMonth: number): number {
  const usd = uzsPerMonth / UZS_PER_USD;
  if (usd >= 5) return Math.round(usd);
  return Number(usd.toFixed(2));
}

function applyDiscount(baseAmount: number, discountPercent: number): number {
  if (discountPercent <= 0) return baseAmount;
  return Math.max(100, Math.round((baseAmount * (100 - discountPercent)) / 100));
}

/**
 * Pure pricing & discount calculator shared across Admin preview, Click checkout,
 * Dashboard Upgrade page, and public marketing pricing cards.
 */
export function calculateProPricing(input: ProPricingInput = {}): ProPricingConfigSnapshot {
  const envMonthly =
    typeof input.envMonthlyUzs === "number" &&
    Number.isFinite(input.envMonthlyUzs) &&
    input.envMonthlyUzs > 0
      ? Math.round(input.envMonthlyUzs)
      : DEFAULT_PRO_MONTHLY_UZS;

  const envYearly =
    typeof input.envYearlyUzs === "number" &&
    Number.isFinite(input.envYearlyUzs) &&
    input.envYearlyUzs > 0
      ? Math.round(input.envYearlyUzs)
      : DEFAULT_PRO_YEARLY_UZS;

  const monthlyBaseUzs =
    typeof input.proMonthlyPriceUzs === "number" &&
    Number.isFinite(input.proMonthlyPriceUzs) &&
    input.proMonthlyPriceUzs >= 100
      ? Math.round(input.proMonthlyPriceUzs)
      : envMonthly;

  const hasCustomYearly =
    typeof input.proYearlyPriceUzs === "number" &&
    Number.isFinite(input.proYearlyPriceUzs) &&
    input.proYearlyPriceUzs >= 100;

  const yearlyAutoCalculated = !hasCustomYearly;
  const yearlyBaseUzs = hasCustomYearly
    ? Math.round(input.proYearlyPriceUzs as number)
    : monthlyBaseUzs === envMonthly
      ? envYearly
      : Math.max(100, Math.round(monthlyBaseUzs * 12 * 0.8));

  const rawDiscount =
    typeof input.proDiscountPercent === "number" && Number.isFinite(input.proDiscountPercent)
      ? input.proDiscountPercent
      : 0;
  const discountPercent = Math.min(95, Math.max(0, Math.round(rawDiscount)));

  const trimmedLabel = (input.proDiscountLabel || "").trim().slice(0, 60);
  const discountLabel = discountPercent > 0 && trimmedLabel ? trimmedLabel : null;

  const monthlyAmountUzs = applyDiscount(monthlyBaseUzs, discountPercent);
  const yearlyAmountUzs = applyDiscount(yearlyBaseUzs, discountPercent);

  const yearlyMonthlyEq = Math.round(yearlyAmountUzs / 12);
  const baseYearlyMonthlyEq = Math.round(yearlyBaseUzs / 12);
  const annualSavingsPercent =
    monthlyAmountUzs > 0
      ? Math.max(0, Math.min(95, Math.round((1 - yearlyAmountUzs / (monthlyAmountUzs * 12)) * 100)))
      : 20;

  const monthly: ProPlanDetails = {
    billingCycle: "monthly",
    planKey: "PRO_MONTHLY",
    durationDays: 30,
    baseAmountUzs: monthlyBaseUzs,
    amountUzs: monthlyAmountUzs,
    discountPercent,
    discountLabel,
    savingsUzs: Math.max(0, monthlyBaseUzs - monthlyAmountUzs),
    monthlyEquivalentUzs: monthlyAmountUzs,
    baseMonthlyEquivalentUzs: monthlyBaseUzs,
    usdDisplay: formatUsdEquivalent(monthlyAmountUzs),
    usdNumber: toUsdNumber(monthlyAmountUzs),
    baseUsdNumber: toUsdNumber(monthlyBaseUzs),
    annualSavingsPercent: 0,
    labelUz:
      discountPercent > 0
        ? `Creator PRO (1 oylik · -${discountPercent}% chegirma)`
        : "Creator PRO (1 oylik)",
  };

  const yearly: ProPlanDetails = {
    billingCycle: "yearly",
    planKey: "PRO_YEARLY",
    durationDays: 365,
    baseAmountUzs: yearlyBaseUzs,
    amountUzs: yearlyAmountUzs,
    discountPercent,
    discountLabel,
    savingsUzs: Math.max(0, yearlyBaseUzs - yearlyAmountUzs),
    monthlyEquivalentUzs: yearlyMonthlyEq,
    baseMonthlyEquivalentUzs: baseYearlyMonthlyEq,
    usdDisplay: formatUsdEquivalent(yearlyMonthlyEq),
    usdNumber: toUsdNumber(yearlyMonthlyEq),
    baseUsdNumber: toUsdNumber(baseYearlyMonthlyEq),
    annualSavingsPercent,
    labelUz:
      discountPercent > 0
        ? `Creator PRO (1 yillik · -${discountPercent}% chegirma)`
        : `Creator PRO (1 yillik · ${annualSavingsPercent}% chegirma)`,
  };

  return {
    monthlyBaseUzs,
    yearlyBaseUzs,
    yearlyAutoCalculated,
    discountPercent,
    discountLabel,
    monthly,
    yearly,
  };
}
