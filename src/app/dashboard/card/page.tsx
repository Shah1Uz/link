"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import {
  CreditCard,
  Palette,
  Wallet,
  History,
  ExternalLink,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  ArrowDownToLine,
  Sparkles,
  Lock,
  Trash2,
  Gift,
  FlaskConical,
  Send,
  RotateCcw,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DonationGiftClaimDialog } from "@/components/dashboard/donation-gift-claim-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useDashboard } from "@/context/dashboard-context";
import { PublicCreatorCard } from "@/components/profile/public-creator-card";
import {
  CARD_BADGES_CATALOG,
  CARD_PATTERNS,
  CARD_PRESETS,
  detectCardBrand,
  formatReadableCardNumber,
  normalizeCardNumber,
  type CardPatternId,
  type CardPresetId,
} from "@/lib/creator-card-shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface DonationRow {
  id: string;
  grossAmountUzs: number;
  commissionPercent: number;
  platformFeeUzs: number;
  netCreatorUzs: number;
  donorName: string | null;
  message: string | null;
  completedAt: string | null;
  createdAt: string;
}

interface PayoutRow {
  id: string;
  amountUzs: number;
  cardLast4: string;
  cardBrand: string;
  cardHolderName: string;
  status: string;
  adminNote: string | null;
  paymentRef: string | null;
  createdAt: string;
}

interface PayoutAccountSummary {
  id: string;
  maskedNumber: string;
  cardLast4: string;
  cardBrand: string;
  cardHolderName: string;
  updatedAt: string;
}

export default function DashboardCardPage() {
  const { L } = useI18n();
  const { profile: dashboardProfile, isAdmin, refreshData } = useDashboard();

  const [loading, setLoading] = useState(true);
  const [savingDesign, setSavingDesign] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [giftPreviewOpen, setGiftPreviewOpen] = useState(false);
  const [testTargetUsername, setTestTargetUsername] = useState("");
  const [testAmountUzs, setTestAmountUzs] = useState(50000);
  const [testDonorName, setTestDonorName] = useState("Ali");
  const [testMessage, setTestMessage] = useState("Ajoyib kontent uchun rahmat!");
  const [sendingTestDonate, setSendingTestDonate] = useState(false);
  const [clearingTestDonates, setClearingTestDonates] = useState(false);
  const [tab, setTab] = useState<"design" | "payout" | "history">("design");

  // Card profile state
  const [profileId, setProfileId] = useState("preview");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [cardEnabled, setCardEnabled] = useState(false);
  const [cardShowBalance, setCardShowBalance] = useState(true);
  const [cardBalanceUzs, setCardBalanceUzs] = useState(0);
  const [cardTotalDonatedUzs, setCardTotalDonatedUzs] = useState(0);
  const [cardPreset, setCardPreset] = useState<CardPresetId>("minimal");
  const [cardBgColor, setCardBgColor] = useState("#374151");
  const [cardBgSecondary, setCardBgSecondary] = useState("#111827");
  const [cardTextColor, setCardTextColor] = useState("#ffffff");
  const [cardPattern, setCardPattern] = useState<CardPatternId>("none");
  const [cardBadges, setCardBadges] = useState<string[]>([]);
  const [cardCurrencyMode, setCardCurrencyMode] = useState<"UZS" | "UZS_USD">("UZS_USD");

  // Private payout account
  const [payoutAccount, setPayoutAccount] = useState<PayoutAccountSummary | null>(null);
  const [cardNumberInput, setCardNumberInput] = useState("");
  const [cardHolderInput, setCardHolderInput] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");

  // History & platform info
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [commissionPercent, setCommissionPercent] = useState(10);
  const [minPayoutUzs, setMinPayoutUzs] = useState(20000);
  const [usdUzsRate, setUsdUzsRate] = useState(12800);

  const broadcastProfileSync = useCallback((partialProfile: Record<string, unknown>) => {
    if (typeof window === "undefined") return;
    try {
      const payload = { type: "PROFILE_UPDATED", profile: partialProfile };
      if ("BroadcastChannel" in window) {
        const bc = new BroadcastChannel("biospace_realtime_sync");
        bc.postMessage(payload);
        bc.close();
      }
      localStorage.setItem("biospace_realtime_event", JSON.stringify({ ...payload, ts: Date.now() }));
    } catch {
      // ignore storage/channel errors
    }
  }, []);

  const loadCardData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/card", { cache: "no-store" });
      if (!res.ok) throw new Error("Load failed");
      const data = await res.json();

      if (data.profile) {
        setProfileId(data.profile.id);
        setUsername(data.profile.username);
        setDisplayName(data.profile.displayName || null);
        setCardEnabled(Boolean(data.profile.cardEnabled));
        setCardShowBalance(data.profile.cardShowBalance !== false);
        setCardBalanceUzs(data.profile.cardBalanceUzs ?? 0);
        setCardTotalDonatedUzs(data.profile.cardTotalDonatedUzs ?? 0);
        setCardPreset((data.profile.cardPreset as CardPresetId) || "minimal");
        if (data.profile.cardBgColor) setCardBgColor(data.profile.cardBgColor);
        if (data.profile.cardBgSecondary) setCardBgSecondary(data.profile.cardBgSecondary);
        if (data.profile.cardTextColor) setCardTextColor(data.profile.cardTextColor);
        setCardPattern((data.profile.cardPattern as CardPatternId) || "none");
        setCardBadges(Array.isArray(data.profile.cardBadges) ? data.profile.cardBadges : []);
        setCardCurrencyMode(data.profile.cardCurrencyMode === "UZS" ? "UZS" : "UZS_USD");
        if (data.profile.displayName) {
          setCardHolderInput((prev) => prev || String(data.profile.displayName).toUpperCase());
        }
      }

      setPayoutAccount(data.payoutAccount || null);
      if (data.payoutAccount?.cardHolderName) {
        setCardHolderInput(data.payoutAccount.cardHolderName);
      }
      setDonations(data.donations || []);
      setPayouts(data.payouts || []);

      if (data.platform) {
        setCommissionPercent(data.platform.commissionPercent ?? 10);
        setMinPayoutUzs(data.platform.minPayoutUzs ?? 20000);
        setUsdUzsRate(data.platform.usdUzsRate ?? 12800);
      }
    } catch {
      toast.error("Karta sozlamalarini yuklab bo'lmadi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCardData();
  }, [loadCardData]);

  const saveCardSettings = async (override?: Partial<{ cardEnabled: boolean; cardShowBalance: boolean }>) => {
    setSavingDesign(true);
    try {
      const payload = {
        cardEnabled: override?.cardEnabled ?? cardEnabled,
        cardShowBalance: override?.cardShowBalance ?? cardShowBalance,
        cardPreset,
        cardBgColor,
        cardBgSecondary,
        cardTextColor,
        cardPattern,
        cardBadges,
        cardCurrencyMode,
      };
      const res = await fetch("/api/card", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Saqlashda xatolik");

      if (json.profile) {
        broadcastProfileSync(json.profile);
      }
      refreshData?.();
      toast.success("Karta sozlamalari saqlandi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setSavingDesign(false);
    }
  };

  const handleToggleEnabled = async (next: boolean) => {
    setCardEnabled(next);
    await saveCardSettings({ cardEnabled: next });
  };

  const handleToggleShowBalance = async (next: boolean) => {
    setCardShowBalance(next);
    await saveCardSettings({ cardShowBalance: next });
  };

  const handleBadgeToggle = (emoji: string) => {
    setCardBadges((prev) => {
      if (prev.includes(emoji)) {
        return prev.filter((item) => item !== emoji);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), emoji];
      }
      return [...prev, emoji];
    });
  };

  const handleSavePayoutCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCard(true);
    try {
      const res = await fetch("/api/card", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_PAYOUT_CARD",
          cardNumber: cardNumberInput,
          cardHolderName: cardHolderInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Karta saqlanmadi");
      setPayoutAccount(json.payoutAccount);
      setCardNumberInput("");
      toast.success(json.message);
    } catch (err: any) {
      toast.error(err.message || "Karta raqamini tekshiring");
    } finally {
      setSavingCard(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.round(Number(withdrawAmount));
    if (!Number.isFinite(numeric) || numeric < minPayoutUzs) {
      toast.error(`Minimal yechish summasi ${minPayoutUzs.toLocaleString("ru-RU")} so'm`);
      return;
    }

    setWithdrawing(true);
    try {
      const res = await fetch("/api/card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "WITHDRAW",
          amountUzs: numeric,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "So'rov yuborilmadi");

      toast.success(json.message);
      setWithdrawAmount("");
      await loadCardData();
      refreshData?.();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setWithdrawing(false);
    }
  };

  const handleSendTestDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingTestDonate) return;
    setSendingTestDonate(true);
    try {
      const target = testTargetUsername.trim().replace(/^@/, "");
      const res = await fetch("/api/card/test-donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUsername: target || undefined,
          amountUzs: Number(testAmountUzs) || 50000,
          donorName: testDonorName.trim() || "Test Donator",
          message: testMessage.trim() || "Ajoyib kontent uchun rahmat!",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Test donat yuborilmadi");

      toast.success(
        `@${json.targetUsername} ga ${Number(testAmountUzs).toLocaleString("ru-RU")} so'm test donat yuborildi!`
      );
      await loadCardData();
      refreshData?.();
      if (json.isSelf && typeof window !== "undefined") {
        window.dispatchEvent(new Event("biospace:check-donation-gifts"));
      }
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setSendingTestDonate(false);
    }
  };

  const handleClearTestDonates = async () => {
    if (clearingTestDonates) return;
    setClearingTestDonates(true);
    try {
      const res = await fetch("/api/card/test-donate", { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Tozalab bo'lmadi");

      if (json.removedCount > 0) {
        toast.success(
          `${json.removedCount} ta test donat o'chirildi (${Number(json.revertedUzs).toLocaleString("ru-RU")} so'm qaytarildi)`
        );
      } else {
        toast.info("Tozalash uchun test donat topilmadi");
      }
      await loadCardData();
      refreshData?.();
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setClearingTestDonates(false);
    }
  };

  const detectedBrand = cardNumberInput ? detectCardBrand(cardNumberInput) : null;

  return (
    <div className="space-y-6 pb-20">
      <DashboardHeader
        title={L("Donat Kartasi (BioSpace Card)", "Карта донатов (BioSpace Card)", "Donate Card (BioSpace Card)")}
        description={L(
          "Telegram uslubidagi minimal donat kartangiz: tushgan pullar ko'rinadi, lekin shaxsiy karta raqamingiz yashirin qoladi.",
          "Минималистичная карта донатов в стиле Telegram: видны поступления, но номер вашей личной карты остаётся скрыт.",
          "Telegram-style minimalist donate card: displays received donations while keeping your personal card number hidden."
        )}
        action={
          <button
            type="button"
            onClick={() => setGiftPreviewOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#09090b] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-[#09090b] cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5 text-rose-400 dark:text-rose-500" />
            <span>{L("Gift animatsiyasini ko'rish", "Посмотреть анимацию подарка", "Preview gift animation")}</span>
          </button>
        }
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
          </div>
        ) : (
          <>
            {/* Top Master Controls + Live Card Preview */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <Card className="flex flex-col justify-between gap-4 border-emerald-500/20 p-5 lg:col-span-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/40 p-3.5">
                    <div>
                      <p className="font-heading text-sm font-bold text-foreground">
                        Bio sahifada Karta bo&apos;limi
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        Yoqilsa, barcha mehmonlar profilingizda ushbu donat kartani ko&apos;radi.
                      </p>
                    </div>
                    <Switch checked={cardEnabled} onCheckedChange={handleToggleEnabled} />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/40 p-3.5">
                    <div>
                      <p className="font-heading text-sm font-bold text-foreground">
                        Tushgan summani ko&apos;rsatish
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        Donat orqali kartada necha pul yig&apos;ilgani hammaga ko&apos;rinib turadi.
                      </p>
                    </div>
                    <Switch checked={cardShowBalance} onCheckedChange={handleToggleShowBalance} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                        Kartadagi balans
                      </p>
                      <p className="mt-1 font-heading text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {cardBalanceUzs.toLocaleString("ru-RU")} so&apos;m
                      </p>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                        Jami tushgan donat
                      </p>
                      <p className="mt-1 font-heading text-xl font-extrabold tabular-nums text-foreground">
                        {cardTotalDonatedUzs.toLocaleString("ru-RU")} so&apos;m
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-text-secondary">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Click qabul · {commissionPercent}% komissiya</span>
                  </div>
                  <Link
                    href={`/${username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    <span>biospace.site/{username}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </Card>

              {/* Live Card Visual Preview */}
              <Card className="flex flex-col justify-between gap-3 border-border/80 bg-zinc-950/90 p-5 text-white lg:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Jonli ko&apos;rinish ({cardEnabled ? "FAOL" : "O'CHIRILGAN"})</span>
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Pastda BIO ismi:{" "}
                    <strong className="text-white uppercase">
                      {(displayName ?? dashboardProfile?.displayName ?? "").trim() ||
                        (username || dashboardProfile?.username || "").trim() ||
                        "CREATOR"}
                    </strong>
                  </span>
                </div>

                <div className="mx-auto w-full max-w-md py-2">
                  <PublicCreatorCard
                    inPreview
                    usdUzsRate={usdUzsRate}
                    profile={{
                      id: profileId,
                      username: username || dashboardProfile?.username || "",
                      displayName: displayName ?? dashboardProfile?.displayName ?? null,
                      cardEnabled,
                      cardBalanceUzs,
                      cardTotalDonatedUzs,
                      cardShowBalance,
                      cardPreset,
                      cardBgColor,
                      cardBgSecondary,
                      cardTextColor,
                      cardPattern,
                      cardBadges,
                      cardCurrencyMode,
                    }}
                  />
                </div>

                <p className="text-center text-[10.5px] text-zinc-400">
                  Profilda ixcham &quot;Balans&quot; tugmasi chiqadi · 1 bosishda 3D karta aylanib chiqadi · karta ustiga bosilsa donat ochiladi
                </p>
              </Card>
            </div>

            {/* Admin-Only Live Test Donate Simulator */}
            {isAdmin && (
              <Card className="border-amber-500/30 bg-amber-50/40 p-5 dark:border-amber-400/20 dark:bg-amber-950/15">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <FlaskConical className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-sm font-black text-foreground">
                          Test Donat yuborish (Real animatsiyani tekshirish)
                        </h3>
                        <Badge variant="secondary" className="text-[9.5px] font-black uppercase">
                          ADMIN
                        </Badge>
                      </div>
                      <p className="text-[11.5px] text-text-secondary">
                        Bazaga haqiqiy kutilayotgan donat yozadi — o&apos;zingizga yuborsangiz darhol 3D &quot;Claim now&quot; animatsiyasi chiqadi.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={clearingTestDonates}
                    onClick={handleClearTestDonates}
                    className="h-8 gap-1.5 rounded-full text-xs font-bold"
                  >
                    {clearingTestDonates ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5" />
                    )}
                    <span>Test donatlarni tozalash</span>
                  </Button>
                </div>

                <form
                  onSubmit={handleSendTestDonate}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
                >
                  <div className="lg:col-span-3">
                    <Label className="mb-1 block text-[11px] font-bold text-text-secondary">
                      Kimga (@username, bo&apos;sh = o&apos;zingiz)
                    </Label>
                    <Input
                      value={testTargetUsername}
                      onChange={(e) => setTestTargetUsername(e.target.value)}
                      placeholder={username || dashboardProfile?.username || "username"}
                      className="h-9 rounded-xl text-xs"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <Label className="mb-1 block text-[11px] font-bold text-text-secondary">
                      Summa (UZS)
                    </Label>
                    <Input
                      type="number"
                      min={1000}
                      max={10000000}
                      step={1000}
                      value={testAmountUzs}
                      onChange={(e) => setTestAmountUzs(Number(e.target.value))}
                      className="h-9 rounded-xl text-xs font-bold"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <Label className="mb-1 block text-[11px] font-bold text-text-secondary">
                      Donator ismi
                    </Label>
                    <Input
                      value={testDonorName}
                      onChange={(e) => setTestDonorName(e.target.value)}
                      placeholder="Ali"
                      className="h-9 rounded-xl text-xs"
                    />
                  </div>

                  <div className="lg:col-span-4">
                    <Label className="mb-1 block text-[11px] font-bold text-text-secondary">
                      Izoh (xabar)
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        value={testMessage}
                        onChange={(e) => setTestMessage(e.target.value)}
                        placeholder="Ajoyib kontent!"
                        className="h-9 rounded-xl text-xs"
                      />
                      <Button
                        type="submit"
                        disabled={sendingTestDonate}
                        className="h-9 shrink-0 gap-1.5 rounded-xl bg-[#09090b] px-4 text-xs font-extrabold text-white hover:bg-[#1f1f24] dark:bg-white dark:text-[#09090b]"
                      >
                        {sendingTestDonate ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        <span>Yuborish</span>
                      </Button>
                    </div>
                  </div>
                </form>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] font-bold text-text-secondary">Tez tanlash:</span>
                  {[10000, 25000, 50000, 100000, 250000].map((presetAmt) => (
                    <button
                      key={presetAmt}
                      type="button"
                      onClick={() => setTestAmountUzs(presetAmt)}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-colors cursor-pointer",
                        testAmountUzs === presetAmt
                          ? "border-amber-600 bg-amber-500 text-white"
                          : "border-border bg-background text-text-secondary hover:text-foreground"
                      )}
                    >
                      {presetAmt.toLocaleString("ru-RU")} so&apos;m
                    </button>
                  ))}
                </div>
              </Card>
            )}

            {/* Section Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("design")}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
                  tab === "design"
                    ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                    : "border-border bg-card text-text-secondary hover:text-foreground"
                )}
              >
                <Palette className="h-4 w-4" />
                <span>Karta dizayni</span>
              </button>

              <button
                type="button"
                onClick={() => setTab("payout")}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
                  tab === "payout"
                    ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                    : "border-border bg-card text-text-secondary hover:text-foreground"
                )}
              >
                <Wallet className="h-4 w-4" />
                <span>Uzcard / Humo / Visa &amp; Pul yechish</span>
              </button>

              <button
                type="button"
                onClick={() => setTab("history")}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
                  tab === "history"
                    ? "border-foreground bg-foreground text-background shadow-xs"
                    : "border-border bg-card text-text-secondary hover:text-foreground"
                )}
              >
                <History className="h-4 w-4" />
                <span>Tushumlar ({donations.length + payouts.length})</span>
              </button>
            </div>

            {/* Tab 1: Card Designer */}
            {tab === "design" && (
              <Card className="space-y-6 p-5">
                <div className="space-y-3">
                  <Label className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    1. Karta stili (Boshlang&apos;ich Minimal yoki rangli)
                  </Label>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                    {CARD_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCardPreset(preset.id)}
                        className={cn(
                          "group flex flex-col items-start gap-2 rounded-2xl border p-2.5 text-left transition-all",
                          cardPreset === preset.id
                            ? "border-emerald-500 ring-2 ring-emerald-500/25"
                            : "border-border/80 hover:border-foreground/30"
                        )}
                      >
                        <span
                          className="h-9 w-full rounded-xl border border-white/15 shadow-xs"
                          style={{ background: preset.bgGradient }}
                        />
                        <span className="line-clamp-1 text-[11px] font-bold text-foreground">
                          {preset.label.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCardPreset("custom")}
                      className={cn(
                        "group flex flex-col items-start gap-2 rounded-2xl border p-2.5 text-left transition-all",
                        cardPreset === "custom"
                          ? "border-emerald-500 ring-2 ring-emerald-500/25"
                          : "border-border/80 hover:border-foreground/30"
                      )}
                    >
                      <span
                        className="h-9 w-full rounded-xl border border-white/15 shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${cardBgColor} 0%, ${cardBgSecondary} 100%)`,
                        }}
                      />
                      <span className="text-[11px] font-bold text-foreground">Maxsus rang</span>
                    </button>
                  </div>

                  {cardPreset === "custom" && (
                    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border/70 bg-surface/40 p-3.5 sm:grid-cols-3">
                      <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span>1-rang:</span>
                        <input
                          type="color"
                          value={cardBgColor}
                          onChange={(e) => setCardBgColor(e.target.value)}
                          className="h-8 w-14 cursor-pointer rounded-lg border border-border bg-transparent"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span>2-rang:</span>
                        <input
                          type="color"
                          value={cardBgSecondary}
                          onChange={(e) => setCardBgSecondary(e.target.value)}
                          className="h-8 w-14 cursor-pointer rounded-lg border border-border bg-transparent"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span>Matn rangi:</span>
                        <input
                          type="color"
                          value={cardTextColor}
                          onChange={(e) => setCardTextColor(e.target.value)}
                          className="h-8 w-14 cursor-pointer rounded-lg border border-border bg-transparent"
                        />
                      </label>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                      2. Fon naqshi (Watermark)
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {CARD_PATTERNS.map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => setCardPattern(pat.id)}
                          className={cn(
                            "rounded-xl border px-3 py-2 text-xs font-bold transition-all",
                            cardPattern === pat.id
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                              : "border-border text-text-secondary hover:text-foreground"
                          )}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                        3. Tepa stikerlar (0–3 ta ixtiyoriy)
                      </Label>
                      {cardBadges.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setCardBadges([])}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          Tozalash
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {CARD_BADGES_CATALOG.map((emoji) => {
                        const selected = cardBadges.includes(emoji);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleBadgeToggle(emoji)}
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-xl border text-xl transition-all",
                              selected
                                ? "scale-105 border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/20"
                                : "border-border bg-surface/40 hover:border-foreground/30"
                            )}
                          >
                            {emoji}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-text-secondary">Summa formati:</span>
                    {(["UZS_USD", "UZS"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCardCurrencyMode(mode)}
                        className={cn(
                          "rounded-xl border px-3 py-1.5 text-xs font-bold",
                          cardCurrencyMode === mode
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "border-border text-text-secondary"
                        )}
                      >
                        {mode === "UZS_USD" ? "SO'M + USD" : "Faqat SO'M"}
                      </button>
                    ))}
                  </div>

                  <Button
                    type="button"
                    disabled={savingDesign}
                    onClick={() => void saveCardSettings()}
                    className="h-11 rounded-xl bg-emerald-500 px-6 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400"
                  >
                    {savingDesign ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Dizaynni saqlash
                  </Button>
                </div>
              </Card>
            )}

            {/* Tab 2: Secret Payout Card + Withdraw */}
            {tab === "payout" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Card className="space-y-4 p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        Maxfiy pul yechish kartangiz (Uzcard / Humo / Visa)
                      </h3>
                      <p className="text-[11px] text-text-secondary">
                        Saytdagi kartada raqamlar ko&apos;rinmaydi — faqat sizga pul o&apos;tkazish uchun ishlatiladi.
                      </p>
                    </div>
                  </div>

                  {payoutAccount && (
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="success" className="text-[10px]">
                            {payoutAccount.cardBrand}
                          </Badge>
                          <span className="font-mono text-sm font-extrabold text-foreground">
                            {payoutAccount.maskedNumber}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-semibold uppercase text-text-secondary">
                          {payoutAccount.cardHolderName}
                        </p>
                      </div>
                      <Lock className="h-4 w-4 text-emerald-500" />
                    </div>
                  )}

                  <form onSubmit={handleSavePayoutCard} className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Karta raqami (16 ta raqam)</Label>
                        {detectedBrand && (
                          <Badge variant="outline" className="text-[10px]">
                            {detectedBrand}
                          </Badge>
                        )}
                      </div>
                      <Input
                        value={formatReadableCardNumber(cardNumberInput)}
                        onChange={(e) => setCardNumberInput(normalizeCardNumber(e.target.value))}
                        placeholder="8600 0000 0000 0000"
                        maxLength={23}
                        required
                        className="h-11 font-mono text-sm font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Karta egasining ismi (Lotin harflarida)</Label>
                      <Input
                        value={cardHolderInput}
                        onChange={(e) => setCardHolderInput(e.target.value.toUpperCase())}
                        placeholder="SHAHZODBEK RAHMONOV"
                        required
                        className="h-11 font-mono text-xs uppercase"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={savingCard}
                      className="h-11 w-full rounded-xl text-xs font-extrabold"
                    >
                      {savingCard ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="mr-2 h-4 w-4" />
                      )}
                      {payoutAccount ? "Kartani yangilash" : "Kartani xavfsiz saqlash"}
                    </Button>
                  </form>
                </Card>

                <Card className="space-y-4 p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                      <ArrowDownToLine className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        Kartamga pul yechib olish
                      </h3>
                      <p className="text-[11px] text-text-secondary">
                        Minimal summa: {minPayoutUzs.toLocaleString("ru-RU")} so&apos;m · Click donatlaridan{" "}
                        {commissionPercent}% komissiya ushlanib sof balans yig&apos;iladi.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border/80 bg-surface/40 p-4">
                    <p className="text-[11px] font-semibold text-text-secondary">
                      Yechish uchun mavjud balans:
                    </p>
                    <p className="mt-1 font-heading text-2xl font-extrabold tabular-nums text-foreground">
                      {cardBalanceUzs.toLocaleString("ru-RU")} so&apos;m
                    </p>
                  </div>

                  <form onSubmit={handleWithdraw} className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Yechish summasi (so&apos;m)</Label>
                        {cardBalanceUzs >= minPayoutUzs && (
                          <button
                            type="button"
                            onClick={() => setWithdrawAmount(String(cardBalanceUzs))}
                            className="text-[11px] font-bold text-emerald-500 hover:underline"
                          >
                            Hammasini yechish
                          </button>
                        )}
                      </div>
                      <Input
                        type="number"
                        min={minPayoutUzs}
                        max={Math.max(minPayoutUzs, cardBalanceUzs)}
                        step={1000}
                        required
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder={String(minPayoutUzs)}
                        className="h-11 font-mono text-sm font-bold"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={withdrawing || !payoutAccount || cardBalanceUzs < minPayoutUzs}
                      className="h-11 w-full rounded-xl bg-amber-500 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                    >
                      {withdrawing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      So&apos;rov yuborish
                    </Button>
                  </form>
                </Card>
              </div>
            )}

            {/* Tab 3: Donations & Payout History */}
            {tab === "history" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Card className="space-y-3 p-5">
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    Click orqali tushgan donatlar ({donations.length})
                  </h3>
                  {donations.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-secondary">
                      Hozircha tasdiqlangan donat yo&apos;q.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {donations.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-surface/40 p-3 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-bold text-foreground">
                              {d.donorName || "Anonim mehmon"}
                            </p>
                            {d.message && (
                              <p className="truncate text-[11px] text-text-secondary">{d.message}</p>
                            )}
                            <p className="text-[10px] text-text-secondary">
                              {new Date(d.completedAt || d.createdAt).toLocaleString("ru-RU")}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                              +{d.netCreatorUzs.toLocaleString("ru-RU")} so&apos;m
                            </p>
                            <p className="text-[10px] text-text-secondary">
                              Jami: {d.grossAmountUzs.toLocaleString("ru-RU")} (-{d.commissionPercent}%)
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="space-y-3 p-5">
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    Yechib olish so&apos;rovlari ({payouts.length})
                  </h3>
                  {payouts.length === 0 ? (
                    <p className="py-6 text-center text-xs text-text-secondary">
                      Hozircha yechib olish so&apos;rovi yo&apos;q.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {payouts.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-surface/40 p-3 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-extrabold text-foreground">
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
                                className="text-[9px]"
                              >
                                {p.status}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-text-secondary">
                              {p.cardBrand} (*{p.cardLast4}) · {p.cardHolderName}
                            </p>
                            {p.adminNote && (
                              <p className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                                {p.adminNote}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-text-secondary">
                            {new Date(p.createdAt).toLocaleDateString("ru-RU")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}
      </div>

      <DonationGiftClaimDialog
        open={giftPreviewOpen}
        onClose={() => setGiftPreviewOpen(false)}
        giftAmountUzs={50000}
        previousBalanceUzs={cardBalanceUzs || 100000}
        newBalanceUzs={(cardBalanceUzs || 100000) + 50000}
        donorName="Ali"
        message="Ajoyib kontent uchun rahmat!"
        isPreview
      />
    </div>
  );
}
