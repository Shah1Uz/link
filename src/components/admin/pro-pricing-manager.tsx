"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Percent,
  Save,
  RotateCcw,
  Tag,
  Banknote,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  calculateProPricing,
  DEFAULT_PRO_MONTHLY_UZS,
  DEFAULT_PRO_YEARLY_UZS,
  formatUzs,
} from "@/lib/pro-pricing";

export interface ProPricingFormValue {
  proMonthlyPriceUzs: number;
  proYearlyPriceUzs: number | null;
  proDiscountPercent: number;
  proDiscountLabel: string;
}

interface ProPricingFieldsProps {
  value: ProPricingFormValue;
  onChange: (next: ProPricingFormValue) => void;
  envMonthlyUzs?: number;
  envYearlyUzs?: number;
}

const DISCOUNT_PRESETS = [0, 10, 20, 30, 50];

export function ProPricingFields({
  value,
  onChange,
  envMonthlyUzs = DEFAULT_PRO_MONTHLY_UZS,
  envYearlyUzs = DEFAULT_PRO_YEARLY_UZS,
}: ProPricingFieldsProps) {
  const preview = useMemo(
    () =>
      calculateProPricing({
        proMonthlyPriceUzs: value.proMonthlyPriceUzs,
        proYearlyPriceUzs: value.proYearlyPriceUzs,
        proDiscountPercent: value.proDiscountPercent,
        proDiscountLabel: value.proDiscountLabel,
        envMonthlyUzs,
        envYearlyUzs,
      }),
    [value, envMonthlyUzs, envYearlyUzs]
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Monthly Price */}
        <div className="space-y-1.5">
          <Label htmlFor="pro-monthly-price" className="flex items-center gap-1.5">
            <Banknote className="h-3.5 w-3.5 text-emerald-500" />
            <span>Oylik obuna narxi (UZS / so&apos;m)</span>
          </Label>
          <Input
            id="pro-monthly-price"
            type="number"
            min={100}
            max={100000000}
            step={100}
            value={Number.isFinite(value.proMonthlyPriceUzs) ? value.proMonthlyPriceUzs : ""}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              onChange({
                ...value,
                proMonthlyPriceUzs: Number.isFinite(parsed) ? parsed : 0,
              });
            }}
          />
          <p className="text-[11px] text-text-secondary">
            Click orqali 30 kunlik PRO to&apos;lovi:{" "}
            <span className="font-semibold text-foreground">
              {formatUzs(preview.monthlyBaseUzs)}
            </span>{" "}
            ({preview.monthly.usdDisplay})
          </p>
        </div>

        {/* Yearly Price Override (Optional) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="pro-yearly-price">Yillik asosiy narx (ixtiyoriy)</Label>
            {value.proYearlyPriceUzs !== null && (
              <button
                type="button"
                onClick={() => onChange({ ...value, proYearlyPriceUzs: null })}
                className="text-[10.5px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Avtomatikka qaytarish
              </button>
            )}
          </div>
          <Input
            id="pro-yearly-price"
            type="number"
            min={100}
            max={1000000000}
            step={100}
            placeholder={`Avtomatik (${formatUzs(preview.yearlyBaseUzs)})`}
            value={
              value.proYearlyPriceUzs !== null && Number.isFinite(value.proYearlyPriceUzs)
                ? value.proYearlyPriceUzs
                : ""
            }
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (!raw) {
                onChange({ ...value, proYearlyPriceUzs: null });
                return;
              }
              const parsed = parseInt(raw, 10);
              onChange({
                ...value,
                proYearlyPriceUzs: Number.isFinite(parsed) ? parsed : null,
              });
            }}
          />
          <p className="text-[11px] text-text-secondary">
            Bo&apos;sh qoldirilsa oylik narxdan avtomatik 20% yillik chegirma bilan hisoblanadi.
          </p>
        </div>

        {/* Discount Percentage */}
        <div className="space-y-2">
          <Label htmlFor="pro-discount-percent" className="flex items-center gap-1.5">
            <Percent className="h-3.5 w-3.5 text-amber-500" />
            <span>Skidka / Chegirma (%)</span>
          </Label>
          <Input
            id="pro-discount-percent"
            type="number"
            min={0}
            max={95}
            step={1}
            value={Number.isFinite(value.proDiscountPercent) ? value.proDiscountPercent : 0}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              const clamped = Number.isFinite(parsed)
                ? Math.min(95, Math.max(0, parsed))
                : 0;
              onChange({
                ...value,
                proDiscountPercent: clamped,
              });
            }}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {DISCOUNT_PRESETS.map((pct) => {
              const active = value.proDiscountPercent === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onChange({ ...value, proDiscountPercent: pct })}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    active
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-border/70 bg-surface/60 text-text-secondary hover:border-border hover:text-foreground"
                  }`}
                >
                  {pct === 0 ? "Skidkasiz (0%)" : `-${pct}%`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Discount Label */}
        <div className="space-y-1.5">
          <Label htmlFor="pro-discount-label" className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-violet-500" />
            <span>Skidka yorlig&apos;i (ixtiyoriy)</span>
          </Label>
          <Input
            id="pro-discount-label"
            type="text"
            maxLength={60}
            placeholder="Masalan: Bayram aksiyasi, Maxsus skidka..."
            value={value.proDiscountLabel}
            onChange={(e) => onChange({ ...value, proDiscountLabel: e.target.value })}
          />
          <p className="text-[11px] text-text-secondary">
            Skidka faol bo&apos;lganda narx yonida badge sifatida ko&apos;rsatiladi.
          </p>
        </div>
      </div>

      {/* Live Preview Banner */}
      <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-teal-500/[0.04] to-transparent p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Jonli narx ko&apos;rinishi (Foydalanuvchilar uchun)</span>
          </div>
          {preview.discountPercent > 0 ? (
            <Badge variant="success" className="text-[10px] font-extrabold">
              -{preview.discountPercent}% SKIDKA FAOL
              {preview.discountLabel ? ` · ${preview.discountLabel}` : ""}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">
              Standart narx
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 bg-background/80 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Oylik PRO (30 kun)
            </p>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
              <span className="font-heading text-xl font-extrabold text-foreground">
                {formatUzs(preview.monthly.amountUzs)}
              </span>
              {preview.discountPercent > 0 && (
                <span className="text-xs font-semibold text-text-secondary line-through">
                  {formatUzs(preview.monthly.baseAmountUzs)}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-text-secondary">
              {preview.monthly.usdDisplay}
              {preview.monthly.savingsUzs > 0
                ? ` · ${formatUzs(preview.monthly.savingsUzs)} tejov`
                : ""}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/80 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Yillik PRO (365 kun)
            </p>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
              <span className="font-heading text-xl font-extrabold text-foreground">
                {formatUzs(preview.yearly.amountUzs)}
              </span>
              {preview.discountPercent > 0 && (
                <span className="text-xs font-semibold text-text-secondary line-through">
                  {formatUzs(preview.yearly.baseAmountUzs)}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-text-secondary">
              Oyiga {formatUzs(preview.yearly.monthlyEquivalentUzs)} ({preview.yearly.usdDisplay})
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AdminProPricingManagerProps {
  initialMonthlyPriceUzs: number;
  initialYearlyPriceUzs: number | null;
  initialDiscountPercent: number;
  initialDiscountLabel: string | null;
  envMonthlyUzs?: number;
  envYearlyUzs?: number;
}

export function AdminProPricingManager({
  initialMonthlyPriceUzs,
  initialYearlyPriceUzs,
  initialDiscountPercent,
  initialDiscountLabel,
  envMonthlyUzs = DEFAULT_PRO_MONTHLY_UZS,
  envYearlyUzs = DEFAULT_PRO_YEARLY_UZS,
}: AdminProPricingManagerProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [value, setValue] = useState<ProPricingFormValue>({
    proMonthlyPriceUzs: initialMonthlyPriceUzs,
    proYearlyPriceUzs: initialYearlyPriceUzs,
    proDiscountPercent: initialDiscountPercent,
    proDiscountLabel: initialDiscountLabel || "",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(value.proMonthlyPriceUzs) || value.proMonthlyPriceUzs < 100) {
      toast.error("Oylik narx kamida 100 so'm bo'lishi kerak");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proMonthlyPriceUzs: Math.round(value.proMonthlyPriceUzs),
          proYearlyPriceUzs:
            value.proYearlyPriceUzs !== null && value.proYearlyPriceUzs >= 100
              ? Math.round(value.proYearlyPriceUzs)
              : null,
          proDiscountPercent: Math.min(95, Math.max(0, Math.round(value.proDiscountPercent || 0))),
          proDiscountLabel: value.proDiscountLabel.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Narx va skidkani saqlab bo'lmadi");
      }

      toast.success("Obuna narxi va skidka muvaffaqiyatli yangilandi!");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Saqlashda xatolik yuz berdi");
    } finally {
      setSaving(false);
    }
  };

  const handleClearDiscount = async () => {
    const next: ProPricingFormValue = {
      ...value,
      proDiscountPercent: 0,
      proDiscountLabel: "",
    };
    setValue(next);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proDiscountPercent: 0,
          proDiscountLabel: null,
        }),
      });
      if (!res.ok) throw new Error("Skidkani o'chirishda xatolik");
      toast.success("Skidka olib tashlandi");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Xatolik yuz berdi");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200/70 pb-4 dark:border-white/[0.08]">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-gradient-to-b from-emerald-500/15 to-emerald-500/[0.03] text-emerald-600 dark:text-emerald-400">
              <Banknote className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-heading text-sm font-bold tracking-[-0.01em] text-foreground">
                Creator PRO Narxi va Skidka Boshqaruvi
              </h2>
              <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
                Oylik obuna narxini va foizli skidkani o&apos;zgartiring — o&apos;zgarishlar darhol
                Click to&apos;lovlari, Upgrade sahifasi va narxlar bo&apos;limida aks etadi.
              </p>
            </div>
          </div>

          {value.proDiscountPercent > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={handleClearDiscount}
              className="gap-1.5 rounded-xl text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Skidkani o&apos;chirish</span>
            </Button>
          )}
        </div>

        <ProPricingFields
          value={value}
          onChange={setValue}
          envMonthlyUzs={envMonthlyUzs}
          envYearlyUzs={envYearlyUzs}
        />

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <Button
            type="submit"
            isLoading={saving}
            className="w-full gap-2 rounded-xl px-6 font-bold sm:w-auto"
          >
            <Save className="h-4 w-4" />
            <span>Narx va skidkani saqlash</span>
          </Button>
        </div>
      </form>
    </Card>
  );
}
