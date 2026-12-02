"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AtSign,
  Crown,
  Search,
  Sparkles,
  CheckCircle2,
  Clock,
  CreditCard,
  Send,
  Loader2,
  X,
  Lock,
  Zap,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/context/dashboard-context";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ListingItem {
  id: string;
  username: string;
  price: number;
  priceUzs: number;
  tier: string;
  category: string;
  isFeatured: boolean;
  notes?: string | null;
}

interface OwnedItem {
  id: string;
  username: string;
  price: number;
  priceUzs: number;
  tier: string;
  isActiveProfile: boolean;
}

interface OrderItem {
  id: string;
  orderNumber: string;
  username: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

const TIER_STYLES: Record<string, string> = {
  LEGENDARY: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300",
  VIP: "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  RARE: "border-cyan-500/40 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
  SHORT: "border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
};

const CATEGORIES = [
  { id: "ALL", label: "Barchasi" },
  { id: "SHORT", label: "2–3 harfli" },
  { id: "REPEATING", label: "Takroriy (777, aaa)" },
  { id: "NUMERIC", label: "Raqamli (007)" },
  { id: "BRAND", label: "VIP Brendlar" },
];

export default function UsernameStorePage() {
  const { profile, updateProfile, refreshData } = useDashboard();

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [soldShowcase, setSoldShowcase] = useState<ListingItem[]>([]);
  const [owned, setOwned] = useState<OwnedItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState("ALL");
  const [customQuery, setCustomQuery] = useState("");
  const [customCheck, setCustomCheck] = useState<any>(null);
  const [isCheckingCustom, setIsCheckingCustom] = useState(false);

  // Purchase modal
  const [buyTarget, setBuyTarget] = useState<{
    username: string;
    price: number;
    priceUzs: number;
    tier: string;
    notes?: string | null;
  } | null>(null);
  const [buyerNote, setBuyerNote] = useState("");
  const [isPurchasing, setIsPurchasing] = useState(false);

  const loadStore = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/usernames");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setListings(data.listings || []);
      setSoldShowcase(data.soldShowcase || []);
      setOwned(data.ownedUsernames || []);
      setOrders(data.orders || []);
      setStripeConfigured(Boolean(data.stripeConfigured));
    } catch {
      toast.error("Username do'konini yuklab bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStore();

    // Verify Stripe session or auto-open auction purchase modal via ?buy=<username>
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id");
      const buyParam = params.get("buy")?.trim().toLowerCase();

      if (sessionId) {
        fetch(`/api/usernames/purchase?session_id=${encodeURIComponent(sessionId)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.fulfilled && data.username) {
              updateProfile({ username: data.username });
              refreshData?.();
              loadStore();
              toast.success(`Tabriklaymiz! "@${data.username}" endi sizniki!`);
              window.history.replaceState({}, "", "/dashboard/usernames");
            }
          })
          .catch(() => {});
      } else if (buyParam) {
        setCustomQuery(buyParam);
        fetch(`/api/profile/check-username?username=${encodeURIComponent(buyParam)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data?.available && data?.isPremium && !data?.ownedByUser) {
              setBuyTarget({
                username: buyParam,
                price: data.price,
                priceUzs: data.priceUzs,
                tier: data.tier || "RARE",
                notes: data.message,
              });
            }
          })
          .catch(() => {});
      }
    }
  }, []);

  // Debounced custom handle evaluator
  useEffect(() => {
    const clean = customQuery.trim().toLowerCase();
    if (clean.length < 2) {
      setCustomCheck(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingCustom(true);
      try {
        const res = await fetch(`/api/profile/check-username?username=${encodeURIComponent(clean)}`);
        const data = await res.json();
        setCustomCheck(data);
      } catch {
        setCustomCheck(null);
      } finally {
        setIsCheckingCustom(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [customQuery]);

  const handleActivateHandle = async (targetUsername: string) => {
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/usernames/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername, action: "ACTIVATE" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Faollashtirishda xatolik");

      updateProfile({ username: targetUsername });
      await loadStore();
      toast.success(json.message || `"@${targetUsername}" faollashtirildi!`);
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsPurchasing(false);
    }
  };

  const handlePurchase = async (paymentMethod: "STRIPE" | "ORDER_REQUEST") => {
    if (!buyTarget) return;
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/usernames/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: buyTarget.username,
          action: "PURCHASE",
          paymentMethod,
          buyerNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Buyurtmada xatolik");

      if (json.mode === "STRIPE" && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }

      toast.success(json.message || "Buyurtmangiz yuborildi!");
      setBuyTarget(null);
      setBuyerNote("");
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Xaridni bajarib bo'lmadi");
    } finally {
      setIsPurchasing(false);
    }
  };

  const filteredListings = listings.filter((item) => {
    const cleanQ = customQuery.trim().toLowerCase();
    const matchesQ = !cleanQ || item.username.includes(cleanQ);
    const matchesCat = category === "ALL" || item.category === category;
    return matchesQ && matchesCat;
  });

  const formatUzs = (val: number) => `${val.toLocaleString("ru-RU")} so'm`;

  return (
    <div>
      <DashboardHeader
        title="Noyob Username Do'koni"
        description="Telegram Fragment uslubidagi bir martalik qisqa va eksklyuziv BioSpace manzillari."
      />

      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero Checker: Inspect ANY handle's rarity & price live */}
        <Card className="relative overflow-hidden border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.06] via-card to-card p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                <Crown className="h-3 w-3" />
                <span>Bir martalik umrbod egalik</span>
              </div>
              <h2 className="font-heading text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                Istalgan username narxini tekshiring
              </h2>
              <p className="text-xs text-text-secondary">
                2–3 harfli (@uz, @ai), takroriy (@777, @aaa) yoki sevimli nomingizni yozib ko&apos;ring.
              </p>
            </div>
            {profile?.username && (
              <div className="shrink-0 rounded-2xl border border-border/80 bg-background/70 px-3.5 py-2 text-xs">
                <span className="text-text-secondary">Hozirgi manzilingiz: </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  @{profile.username}
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center rounded-2xl border border-border/90 bg-background/80 px-3.5 shadow-xs focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
            <span className="select-none text-xs font-semibold text-text-secondary sm:text-sm">
              biospace.site/
            </span>
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
              placeholder="uz, ai, 777, vip, sardor..."
              className="h-12 w-full bg-transparent px-1 font-mono text-sm font-bold text-foreground placeholder:font-sans placeholder:font-medium placeholder:text-text-secondary/50 focus:outline-none sm:text-base"
            />
            {isCheckingCustom && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-500" />}
          </div>

          {/* Live Check Result Card */}
          {customQuery.trim().length >= 2 && customCheck && (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/90 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-foreground">
                    @{customQuery.trim().toLowerCase()}
                  </span>
                  {customCheck.isPremium && customCheck.tier && (
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase",
                        TIER_STYLES[customCheck.tier] || TIER_STYLES.RARE
                      )}
                    >
                      {customCheck.tier}
                    </span>
                  )}
                  {customCheck.available && !customCheck.isPremium && (
                    <Badge variant="success" className="text-[10px]">
                      BEPUL
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-text-secondary">{customCheck.message}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {customCheck.isCurrent ? (
                  <Badge variant="success" className="min-h-[38px] px-3 text-xs">
                    Faol manzilingiz
                  </Badge>
                ) : customCheck.available && customCheck.ownedByUser ? (
                  <Button
                    onClick={() => handleActivateHandle(customQuery.trim().toLowerCase())}
                    disabled={isPurchasing}
                    className="min-h-[44px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    Profilingizga ulash
                  </Button>
                ) : customCheck.available && customCheck.isPremium ? (
                  <Button
                    onClick={() =>
                      setBuyTarget({
                        username: customQuery.trim().toLowerCase(),
                        price: customCheck.price,
                        priceUzs: customCheck.priceUzs,
                        tier: customCheck.tier || "RARE",
                      })
                    }
                    className="min-h-[44px] gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      ${customCheck.price} ({formatUzs(customCheck.priceUzs)}) · Olish
                    </span>
                  </Button>
                ) : customCheck.available ? (
                  <Button
                    onClick={() => handleActivateHandle(customQuery.trim().toLowerCase())}
                    disabled={isPurchasing}
                    variant="outline"
                    className="min-h-[44px] rounded-xl px-4 text-xs font-bold"
                  >
                    Bepul olish ($0)
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Band</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Owned Rare Handles */}
        {owned.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
              Siz sotib olgan noyob manzillar ({owned.length})
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {owned.map((item) => (
                <Card key={item.id} className="flex items-center justify-between gap-3 border-emerald-500/30 bg-emerald-500/[0.05] p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono text-sm font-extrabold text-foreground">
                        @{item.username}
                      </span>
                      <Badge variant="success" className="text-[9px]">
                        SIZNIKI
                      </Badge>
                    </div>
                    <Link
                      href={`/${item.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-emerald-500 hover:underline"
                    >
                      <span>biospace.site/{item.username}</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                  {item.isActiveProfile ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Faol
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={isPurchasing}
                      onClick={() => handleActivateHandle(item.username)}
                      className="min-h-[40px] shrink-0 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-zinc-950"
                    >
                      Ulash
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                "min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-bold transition-all active:scale-95",
                category === cat.id
                  ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                  : "border-border bg-card text-text-secondary hover:text-foreground"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Available Marketplace Grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((item) => (
              <Card
                key={item.id}
                onClick={() => setBuyTarget(item)}
                className={cn(
                  "group flex cursor-pointer flex-col justify-between gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-500/45 hover:shadow-md",
                  item.isFeatured && "border-amber-500/30 bg-gradient-to-b from-amber-500/[0.04] to-card"
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-mono text-lg font-extrabold tracking-tight text-foreground transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                          @{item.username}
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase",
                            TIER_STYLES[item.tier] || TIER_STYLES.RARE
                          )}
                        >
                          {item.tier}
                        </span>
                      </div>
                      <Link
                        href={`/${item.username}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-emerald-500 hover:underline"
                      >
                        <span>biospace.site/{item.username}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </Link>
                    </div>
                    {item.isFeatured && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                        <Zap className="h-3.5 w-3.5 fill-current" />
                      </span>
                    )}
                  </div>
                  {item.notes && (
                    <p className="line-clamp-2 text-xs text-text-secondary">{item.notes}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div>
                    <p className="font-heading text-lg font-extrabold tabular-nums leading-none text-foreground">
                      ${item.price}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-text-secondary">
                      {formatUzs(item.priceUzs)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBuyTarget(item);
                    }}
                    className="min-h-[44px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    Sotib olish
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Recent Orders */}
        {orders.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
              Mening buyurtmalarim
            </h3>
            <div className="space-y-2">
              {orders.map((order) => (
                <Card key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-text-secondary" />
                    <div>
                      <p className="font-mono text-xs font-bold text-foreground">
                        @{order.username} · <span className="text-text-secondary">{order.orderNumber}</span>
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        ${order.amount} · {order.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      order.status === "COMPLETED"
                        ? "success"
                        : order.status === "PENDING"
                          ? "warning"
                          : "destructive"
                    }
                    className="text-[10px]"
                  >
                    {order.status === "PENDING"
                      ? "Kutilmoqda (Admin)"
                      : order.status === "COMPLETED"
                        ? "Tasdiqlangan"
                        : order.status}
                  </Badge>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Sold Prestige Showcase */}
        {soldShowcase.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
              Yaqinda sotilgan noyob manzillar
            </h3>
            <div className="flex flex-wrap gap-2">
              {soldShowcase.map((s) => (
                <Link
                  key={s.id}
                  href={`/${s.username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface/50 px-3 py-1.5 text-xs transition-colors hover:border-emerald-500/40 hover:bg-surface"
                >
                  <Lock className="h-3 w-3 text-text-secondary" />
                  <span className="font-mono font-bold text-foreground">@{s.username}</span>
                  <span className="font-mono text-[11px] tabular-nums text-emerald-600 dark:text-emerald-400">
                    ${s.price}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Purchase / Order Confirmation Modal */}
      {buyTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setBuyTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 border border-border p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={cn(
                    "inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                    TIER_STYLES[buyTarget.tier] || TIER_STYLES.RARE
                  )}
                >
                  {buyTarget.tier} USERNAME
                </span>
                <h3 className="mt-2 font-mono text-2xl font-extrabold text-foreground">
                  @{buyTarget.username}
                </h3>
                <Link
                  href={`/${buyTarget.username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-emerald-500 hover:underline"
                >
                  <span>biospace.site/{buyTarget.username}</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setBuyTarget(null)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-text-secondary">Bir martalik narx:</span>
                <div className="text-right">
                  <span className="font-heading text-2xl font-extrabold tabular-nums text-foreground">
                    ${buyTarget.price}
                  </span>
                  <span className="block text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatUzs(buyTarget.priceUzs)}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">
                Xariddan so&apos;ng bu noyob manzil umrbod sizning hisobingizga biriktiriladi va profilingiz URL’i avtomatik yangilanadi.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Aloqa uchun Telegram / Telefon (Admin tasdiqlashi uchun)
              </label>
              <Input
                value={buyerNote}
                onChange={(e) => setBuyerNote(e.target.value)}
                placeholder="@telegram_yoki_+998..."
                className="h-11 text-xs"
              />
            </div>

            <div className="space-y-2 pt-1">
              {stripeConfigured && (
                <Button
                  type="button"
                  disabled={isPurchasing}
                  onClick={() => handlePurchase("STRIPE")}
                  className="min-h-[44px] w-full gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                >
                  {isPurchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  <span>Karta orqali darhol to&apos;lash (Stripe · ${buyTarget.price})</span>
                </Button>
              )}

              <Button
                type="button"
                variant={stripeConfigured ? "outline" : "default"}
                disabled={isPurchasing}
                onClick={() => handlePurchase("ORDER_REQUEST")}
                className={cn(
                  "min-h-[44px] w-full gap-2 rounded-xl text-xs font-bold",
                  !stripeConfigured && "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                )}
              >
                {isPurchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>Buyurtma yuborish (Click / Payme / Admin orqali)</span>
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
