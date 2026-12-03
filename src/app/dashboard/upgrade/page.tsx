"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/context/dashboard-context";
import { useI18n } from "@/components/i18n-provider";
import {
  Check,
  Zap,
  Sparkles,
  ShieldCheck,
  Lock,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import {
  calculateProPricing,
  formatUzs as formatUzsValue,
  type ProPlanDetails,
} from "@/lib/pro-pricing";

const FREE_FEATURES = [
  "1 ta ommaviy profil havolasi",
  "10 tagacha faol havola",
  "10 ta standart dizayn temasi",
  "7 kunlik asosiy statistika",
];

const PRO_FEATURES = [
  "Cheksiz havolalar va to'plamlar",
  "Banner va fonga VIDEO yuklash (HD)",
  "Link Lock (parol / 18+ / shart) va tugma animatsiyalari",
  "BioSpace brendingini olib tashlash + ko'k tasdiq belgisi",
  "Barcha 20+ PRO temalar va 30+ shriftlar",
  "To'liq 90 kunlik chuqur analitika",
];

interface ClickTxItem {
  id: string;
  merchantTransId: string;
  clickTransId: string | null;
  billingCycle: string;
  amount: number;
  status: string;
  errorNote: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface BillingStatePayload {
  configured: boolean;
  serviceId: string | null;
  merchantId: string | null;
  subscriptionTier: string;
  subscription: {
    plan: string;
    status: string;
    provider: string;
    billingCycle: string | null;
    lastAmountUzs: number | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
  } | null;
  plans: {
    monthly: ProPlanDetails;
    yearly: ProPlanDetails;
  };
  activeTransaction: ClickTxItem | null;
  transactions: ClickTxItem[];
}

const DEFAULT_PLANS = calculateProPricing();

export default function UpgradePlanPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { subscriptionTier, refreshData } = useDashboard();
  const [isYearly, setIsYearly] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [billing, setBilling] = useState<BillingStatePayload | null>(null);
  const [loadingBilling, setLoadingBilling] = useState(true);
  const [returningTxStatus, setReturningTxStatus] = useState<ClickTxItem | null>(null);
  const [pollingTxId, setPollingTxId] = useState<string | null>(null);

  const formatUzs = formatUzsValue;

  const loadBillingInfo = useCallback(
    async (clickTx?: string | null) => {
      try {
        const url = clickTx
          ? `/api/billing/click/checkout?click_tx=${encodeURIComponent(clickTx)}`
          : "/api/billing/click/checkout";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return null;
        const data: BillingStatePayload = await res.json();
        setBilling(data);
        if (data.activeTransaction) {
          setReturningTxStatus(data.activeTransaction);
        }
        return data;
      } catch {
        return null;
      } finally {
        setLoadingBilling(false);
      }
    },
    []
  );

  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const clickTx = params?.get("click_tx")?.trim() || null;

    void loadBillingInfo(clickTx).then((data) => {
      if (clickTx && data?.activeTransaction) {
        if (data.activeTransaction.status === "PAID") {
          toast.success("Tabriklaymiz! Click to'lovi tasdiqlandi va Creator PRO yoqildi!");
          void refreshData();
          router.refresh();
          try {
            confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          } catch {}
          if (typeof window !== "undefined") {
            window.history.replaceState({}, "", "/dashboard/upgrade");
          }
        } else if (
          data.activeTransaction.status === "PENDING" ||
          data.activeTransaction.status === "PREPARED"
        ) {
          setPollingTxId(clickTx);
        }
      }
    });
  }, [loadBillingInfo, refreshData, router]);

  // Poll briefly when returning from Click before webhook arrives
  useEffect(() => {
    if (!pollingTxId) return;
    let attempts = 0;
    const timer = window.setInterval(async () => {
      attempts += 1;
      const data = await loadBillingInfo(pollingTxId);
      const status = data?.activeTransaction?.status;
      if (status === "PAID") {
        window.clearInterval(timer);
        setPollingTxId(null);
        toast.success("Click to'lovi tasdiqlandi! Creator PRO faollashtirildi!");
        await refreshData();
        router.refresh();
        try {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        } catch {}
        if (typeof window !== "undefined") {
          window.history.replaceState({}, "", "/dashboard/upgrade");
        }
      } else if (status === "CANCELLED" || status === "FAILED" || attempts >= 10) {
        window.clearInterval(timer);
        setPollingTxId(null);
      }
    }, 2500);

    return () => window.clearInterval(timer);
  }, [pollingTxId, loadBillingInfo, refreshData, router]);

  const activeTier =
    billing?.subscriptionTier === "PRO" || subscriptionTier === "PRO" ? "PRO" : "FREE";

  const selectedCycle = isYearly ? "yearly" : "monthly";
  const monthlyPlan = billing?.plans.monthly || DEFAULT_PLANS.monthly;
  const yearlyPlan = billing?.plans.yearly || DEFAULT_PLANS.yearly;
  const activePlan = isYearly ? yearlyPlan : monthlyPlan;

  const handleClickCheckout = async () => {
    setIsCheckingOut(true);
    try {
      const res = await fetch("/api/billing/click/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingCycle: selectedCycle }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Click to'lovini boshlashda xatolik");
      }
      if (!json.checkoutUrl) {
        throw new Error("Click checkout havolasi yaratilmadi");
      }

      toast.info("Click to'lov sahifasiga yo'naltirilmoqda...");
      window.location.href = json.checkoutUrl;
    } catch (err: any) {
      setIsCheckingOut(false);
      toast.error(err?.message || "To'lovni boshlab bo'lmadi");
    }
  };

  const periodEndLabel = billing?.subscription?.currentPeriodEnd
    ? new Date(billing.subscription.currentPeriodEnd).toLocaleDateString("uz-UZ", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div>
      <DashboardHeader
        title={t.upgradePage.title}
        description="Creator PRO obunasini Click orqali xavfsiz va bir zumda faollashtiring."
      />

      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Return Status Banner from Click */}
        {returningTxStatus && (
          <Card
            className={
              returningTxStatus.status === "PAID"
                ? "border-emerald-500/40 bg-emerald-500/10 p-4"
                : returningTxStatus.status === "CANCELLED" || returningTxStatus.status === "FAILED"
                  ? "border-rose-500/40 bg-rose-500/10 p-4"
                  : "border-cyan-500/40 bg-cyan-500/10 p-4"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {returningTxStatus.status === "PAID" ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : returningTxStatus.status === "CANCELLED" ||
                  returningTxStatus.status === "FAILED" ? (
                  <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
                ) : (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-cyan-500" />
                )}
                <div>
                  <p className="text-xs font-extrabold text-foreground">
                    {returningTxStatus.status === "PAID"
                      ? `Click to'lovi tasdiqlandi (${formatUzs(returningTxStatus.amount)})`
                      : returningTxStatus.status === "CANCELLED" ||
                          returningTxStatus.status === "FAILED"
                        ? "Click to'lovi bekor qilindi yoki yakunlanmadi"
                        : "Click to'lovi tasdiqlanishi kutilmoqda..."}
                  </p>
                  <p className="font-mono text-[11px] text-text-secondary">
                    Buyurtma ID: {returningTxStatus.merchantTransId}
                  </p>
                </div>
              </div>

              {(returningTxStatus.status === "PENDING" ||
                returningTxStatus.status === "PREPARED") && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void loadBillingInfo(returningTxStatus.merchantTransId)}
                  className="rounded-xl text-xs font-bold"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Tekshirish
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* Current Plan Summary */}
        <Card className="p-0">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/20 to-emerald-500/[0.04] text-emerald-600 dark:text-emerald-400">
                <Zap className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary">
                  Joriy obuna holati
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="font-heading text-base font-extrabold tracking-[-0.02em] text-foreground">
                    {activeTier === "PRO" ? "Creator PRO Rejasi" : "Starter Free Rejasi"}
                  </span>
                  <Badge variant={activeTier === "PRO" ? "pro" : "outline"} className="text-[9px]">
                    FAOL
                  </Badge>
                </div>
                {activeTier === "PRO" && periodEndLabel && (
                  <p className="mt-1 text-[11px] text-text-secondary">
                    Amal qilish muddati: <strong className="text-foreground">{periodEndLabel}</strong> gacha
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.08] px-3 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
              <span>CLICK Merchant</span>
              {billing?.merchantId && (
                <span className="font-mono text-[10px] opacity-80">#{billing.merchantId}</span>
              )}
            </div>
          </div>
        </Card>

        {/* Billing Cycle Toggle */}
        <div className="flex flex-col items-center gap-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-border/70 bg-surface/50 p-1 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setIsYearly(false)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-all ${
                !isYearly
                  ? "bg-card text-foreground shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              }`}
            >
              <span>Oylik</span>
              {monthlyPlan.discountPercent > 0 && (
                <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-rose-600 dark:text-rose-300">
                  -{monthlyPlan.discountPercent}%
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsYearly(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-all ${
                isYearly
                  ? "bg-card text-foreground shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              }`}
            >
              <span>Yillik</span>
              <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                {yearlyPlan.discountPercent > 0
                  ? `-${yearlyPlan.discountPercent}% aksiya`
                  : `${yearlyPlan.annualSavingsPercent}% chegirma`}
              </span>
            </button>
          </div>
        </div>

        {/* Plans Comparison */}
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
          {/* Free */}
          <Card className="flex flex-col p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-extrabold tracking-[-0.02em] text-foreground">
                Starter Free
              </h3>
              <Badge variant="outline" className="text-[9px]">
                BEPUL
              </Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Asosiy bio sahifangizni yaratish va havolalarni ulashish uchun.
            </p>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="font-heading text-4xl font-extrabold tracking-[-0.04em] text-foreground">
                0 so&apos;m
              </span>
              <span className="text-xs text-text-secondary">/ doimiy</span>
            </div>

            <ul className="mt-6 flex-1 space-y-2.5">
              {FREE_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-xs text-text-secondary">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Button variant="outline" disabled className="mt-6 w-full rounded-xl text-xs font-semibold">
              {activeTier === "FREE" ? "Hozirgi rejada" : "Bepul reja"}
            </Button>
          </Card>

          {/* PRO via Click */}
          <Card className="relative flex flex-col border-emerald-500/40 p-5 shadow-glow sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
            />
            <div className="absolute -top-3 right-5">
              <Badge variant="pro" className="text-[9px] font-extrabold uppercase tracking-wide">
                Tavsiya etiladi
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-heading text-base font-extrabold tracking-[-0.02em] text-foreground">
                <Sparkles className="h-4 w-4 text-emerald-500" />
                Creator PRO
              </h3>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-extrabold text-cyan-600 dark:text-cyan-300">
                CLICK
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Video fonlar, Link Lock, animatsiyalar va barcha PRO dizayn vositalari.
            </p>
            <div className="mt-5">
              {activePlan.discountPercent > 0 && (
                <div className="mb-2 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-rose-600 dark:text-rose-300">
                  <span>-{activePlan.discountPercent}% SKIDKA</span>
                  {activePlan.discountLabel && <span>· {activePlan.discountLabel}</span>}
                </div>
              )}
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-heading text-3xl font-extrabold tracking-[-0.04em] text-foreground sm:text-4xl">
                  {formatUzs(activePlan.amountUzs)}
                </span>
                {activePlan.discountPercent > 0 && (
                  <span className="text-base font-bold text-text-secondary/60 line-through">
                    {formatUzs(activePlan.baseAmountUzs)}
                  </span>
                )}
                <span className="text-xs font-medium text-text-secondary">
                  / {isYearly ? "yil" : "oy"}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-text-secondary">
                {isYearly
                  ? `Oyiga atigi ${formatUzs(activePlan.monthlyEquivalentUzs)} (${activePlan.usdDisplay})`
                  : `${activePlan.usdDisplay} ekvivalent · 30 kunlik obuna`}
                {activePlan.savingsUzs > 0
                  ? ` · ${formatUzs(activePlan.savingsUzs)} tejaysiz`
                  : ""}
              </p>
            </div>

            <ul className="mt-6 flex-1 space-y-2.5">
              {PRO_FEATURES.map((feature, index) => (
                <li
                  key={feature}
                  className={`flex items-center gap-2 text-xs ${
                    index === 0 ? "font-semibold text-foreground" : "text-text-secondary"
                  }`}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              type="button"
              onClick={handleClickCheckout}
              disabled={isCheckingOut || loadingBilling}
              className="mt-6 h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 text-xs font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01] hover:opacity-95"
            >
              {isCheckingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
              <span>
                {activeTier === "PRO"
                  ? `Click orqali muddatni uzaytirish (${formatUzs(activePlan.amountUzs)})`
                  : `Click orqali to'lash (${formatUzs(activePlan.amountUzs)})`}
              </span>
            </Button>
          </Card>
        </div>

        {/* Click Trust Strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-medium text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            Rasmiy Click Merchant orqali xavfsiz to&apos;lov
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Uzcard &amp; Humo kartalari qo&apos;llab-quvvatlanadi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            To&apos;lovdan so&apos;ng PRO darhol ochiladi
          </span>
        </div>

        {/* Recent Click Transactions */}
        {billing?.transactions && billing.transactions.length > 0 && (
          <Card className="p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-text-secondary" />
              <h3 className="font-heading text-sm font-extrabold text-foreground">
                Click to&apos;lovlari tarixi
              </h3>
            </div>
            <div className="space-y-2">
              {billing.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface/50 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-foreground">
                      {formatUzs(tx.amount)} ·{" "}
                      <span className="text-text-secondary">
                        {tx.billingCycle === "yearly" ? "Yillik PRO" : "Oylik PRO"}
                      </span>
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-text-secondary">
                      ID: {tx.merchantTransId}
                      {tx.clickTransId ? ` · Click #${tx.clickTransId}` : ""} ·{" "}
                      {new Date(tx.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      tx.status === "PAID"
                        ? "success"
                        : tx.status === "CANCELLED" || tx.status === "FAILED"
                          ? "destructive"
                          : "warning"
                    }
                    className="text-[10px]"
                  >
                    {tx.status === "PAID"
                      ? "TO'LANGAN"
                      : tx.status === "PREPARED"
                        ? "TAYYOR"
                        : tx.status === "PENDING"
                          ? "KUTILMOQDA"
                          : "BEKOR QILINGAN"}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
