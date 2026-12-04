"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  CreditCard,
  CheckCircle2,
  XCircle,
  Loader2,
  Copy,
  Percent,
  Clock,
} from "lucide-react";
import { AdminHeader } from "@/components/layout/admin-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { formatReadableCardNumber } from "@/lib/creator-card-shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AdminPayoutItem {
  id: string;
  amountUzs: number;
  cardNumber: string;
  cardLast4: string;
  cardBrand: string;
  cardHolderName: string;
  status: string;
  adminNote: string | null;
  paymentRef: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    profile?: { username: string; displayName: string | null } | null;
  };
}

interface AdminDonationItem {
  id: string;
  grossAmountUzs: number;
  commissionPercent: number;
  platformFeeUzs: number;
  netCreatorUzs: number;
  donorName: string | null;
  message: string | null;
  completedAt: string | null;
  createdAt: string;
  profile: {
    id: string;
    username: string;
    displayName: string | null;
  };
}

export default function AdminCardsPage() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"payouts" | "donations">("payouts");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [commissionPercent, setCommissionPercent] = useState("10");
  const [minPayoutUzs, setMinPayoutUzs] = useState("20000");

  const [metrics, setMetrics] = useState({
    activeCardsCount: 0,
    totalDonationsCount: 0,
    totalDonationsUzs: 0,
    totalPlatformFeeUzs: 0,
    totalNetCreatorUzs: 0,
    pendingPayoutsCount: 0,
    pendingPayoutsUzs: 0,
  });
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>([]);
  const [donations, setDonations] = useState<AdminDonationItem[]>([]);

  const loadAdminCards = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/cards", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      if (data.settings) {
        setCommissionPercent(String(data.settings.commissionPercent ?? 10));
        setMinPayoutUzs(String(data.settings.minPayoutUzs ?? 20000));
      }
      if (data.metrics) setMetrics(data.metrics);
      setPayouts(data.payouts || []);
      setDonations(data.donations || []);
    } catch {
      toast.error("Donat kartalari statistikasini yuklab bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminCards();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/cards", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_SETTINGS",
          commissionPercent: Number(commissionPercent),
          minPayoutUzs: Number(minPayoutUzs),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Saqlanmadi");
      toast.success("Komissiya sozlamalari saqlandi!");
      await loadAdminCards();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePayoutDecision = async (
    payoutId: string,
    action: "APPROVE_PAYOUT" | "REJECT_PAYOUT"
  ) => {
    setBusyId(payoutId);
    try {
      const res = await fetch("/api/admin/cards", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutId, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xatolik");
      toast.success(
        action === "APPROVE_PAYOUT"
          ? "To'lab berildi deb belgilandi!"
          : "So'rov rad etildi va mablag' creator balansiga qaytarildi"
      );
      await loadAdminCards();
    } catch (err: any) {
      toast.error(err.message || "Amal bajarilmadi");
    } finally {
      setBusyId(null);
    }
  };

  const copyCardNumber = async (cardNumber: string) => {
    try {
      await navigator.clipboard.writeText(cardNumber);
      toast.success("Karta raqami nusxalandi");
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  };

  return (
    <div>
      <AdminHeader
        title="Donat Kartalari & Payoutlar"
        description="Creatorlarga Click orqali tushgan donatlar, platforma komissiyasi ulushi va Uzcard/Humo/Visa kartalarga payout boshqaruvi."
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Jami Donat Aylanmasi
            </p>
            <p className="mt-1.5 font-heading text-xl font-extrabold tabular-nums text-foreground">
              {metrics.totalDonationsUzs.toLocaleString("ru-RU")} so&apos;m
            </p>
          </Card>

          <Card className="border-emerald-500/30 bg-emerald-500/[0.04] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Platforma Komissiyasi
            </p>
            <p className="mt-1.5 font-heading text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{metrics.totalPlatformFeeUzs.toLocaleString("ru-RU")} so&apos;m
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Kutilayotgan Payout ({metrics.pendingPayoutsCount})
            </p>
            <p className="mt-1.5 font-heading text-xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
              {metrics.pendingPayoutsUzs.toLocaleString("ru-RU")} so&apos;m
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Faol Kartalar
            </p>
            <p className="mt-1.5 font-heading text-xl font-extrabold tabular-nums text-foreground">
              {metrics.activeCardsCount} ta
            </p>
          </Card>
        </div>

        {/* Commission & Min Payout Controls */}
        <Card className="p-5">
          <form
            onSubmit={handleSaveSettings}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
          >
            <div className="space-y-1">
              <Label className="flex items-center gap-1.5 text-xs">
                <Percent className="h-3.5 w-3.5 text-emerald-500" />
                <span>Platforma komissiya foizi (0–30%)</span>
              </Label>
              <Input
                type="number"
                min={0}
                max={30}
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                className="h-10 font-mono text-xs font-bold"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Minimal yechish summasi (so&apos;m)</Label>
              <Input
                type="number"
                min={5000}
                step={5000}
                value={minPayoutUzs}
                onChange={(e) => setMinPayoutUzs(e.target.value)}
                className="h-10 font-mono text-xs font-bold"
              />
            </div>

            <Button
              type="submit"
              disabled={savingSettings}
              className="h-10 rounded-xl bg-emerald-500 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400"
            >
              {savingSettings ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Komissiyani saqlash
            </Button>
          </form>
        </Card>

        {/* Tabs */}
        <div className="inline-flex rounded-xl border border-border bg-surface/50 p-1">
          <button
            type="button"
            onClick={() => setTab("payouts")}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all",
              tab === "payouts"
                ? "bg-amber-500 text-zinc-950 shadow-xs"
                : "text-text-secondary hover:text-foreground"
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Payout So&apos;rovlari ({payouts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("donations")}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all",
              tab === "donations"
                ? "bg-emerald-500 text-zinc-950 shadow-xs"
                : "text-text-secondary hover:text-foreground"
            )}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Click Donatlar Tarixi ({donations.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
          </div>
        ) : tab === "payouts" ? (
          <div className="space-y-3">
            {payouts.length === 0 ? (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Hozircha pul yechish so&apos;rovlari yo&apos;q.
              </Card>
            ) : (
              payouts.map((p) => (
                <Card
                  key={p.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-lg font-extrabold tabular-nums text-foreground">
                        {p.amountUzs.toLocaleString("ru-RU")} so&apos;m
                      </span>
                      <Badge
                        variant={
                          p.status === "PAID"
                            ? "success"
                            : p.status === "PENDING"
                              ? "warning"
                              : "destructive"
                        }
                        className="text-[10px]"
                      >
                        {p.status}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {p.cardBrand}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <CreditCard className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="font-mono text-sm font-extrabold text-foreground">
                        {formatReadableCardNumber(p.cardNumber)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyCardNumber(p.cardNumber)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-0.5 text-[10px] font-bold hover:bg-surface"
                      >
                        <Copy className="h-2.5 w-2.5" />
                        Nusxa
                      </button>
                      <span className="text-xs font-semibold uppercase text-text-secondary">
                        {p.cardHolderName}
                      </span>
                    </div>

                    <p className="text-xs text-text-secondary">
                      Creator: <strong className="text-foreground">{p.user.email}</strong>
                      {p.user.profile?.username ? ` · @${p.user.profile.username}` : ""} ·{" "}
                      {new Date(p.createdAt).toLocaleString("ru-RU")}
                    </p>
                  </div>

                  {p.status === "PENDING" && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === p.id}
                        onClick={() => void handlePayoutDecision(p.id, "APPROVE_PAYOUT")}
                        className="h-9 gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>To&apos;lab berildi</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === p.id}
                        onClick={() => void handlePayoutDecision(p.id, "REJECT_PAYOUT")}
                        className="h-9 gap-1.5 rounded-xl border-rose-500/30 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Rad etish</span>
                      </Button>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {donations.length === 0 ? (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Hozircha tasdiqlangan donatlar yo&apos;q.
              </Card>
            ) : (
              donations.map((d) => (
                <Card
                  key={d.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-foreground">
                        @{d.profile.username}
                      </span>
                      <span className="text-xs font-semibold text-text-secondary">
                        ({d.profile.displayName || "Creator"})
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        CLICK PAID
                      </Badge>
                    </div>
                    <p className="text-xs text-text-secondary">
                      Donator: <strong className="text-foreground">{d.donorName || "Anonim"}</strong>
                      {d.message ? ` · "${d.message}"` : ""} ·{" "}
                      {new Date(d.completedAt || d.createdAt).toLocaleString("ru-RU")}
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <p className="font-mono text-sm font-extrabold text-foreground">
                      {d.grossAmountUzs.toLocaleString("ru-RU")} so&apos;m
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Sizning ulush: +{d.platformFeeUzs.toLocaleString("ru-RU")} so&apos;m ({d.commissionPercent}%)
                    </p>
                    <p className="text-[10.5px] text-text-secondary">
                      Creatorga: {d.netCreatorUzs.toLocaleString("ru-RU")} so&apos;m
                    </p>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
