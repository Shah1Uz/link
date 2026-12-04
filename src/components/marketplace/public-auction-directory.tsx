"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Crown,
  Sparkles,
  Gavel,
  Search,
  ExternalLink,
  Zap,
  Lock,
  Loader2,
  X,
  CreditCard,
  Send,
  AlertCircle,
  LogIn,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ChangeBadge,
  LiveMarketTickerBar,
  MiniPriceSparkline,
  UsernameExchangeChart,
  type PublicMarketSummary,
} from "@/components/marketplace/username-exchange-chart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface PublicListingItem {
  id: string;
  username: string;
  price: number;
  priceUzs: number;
  basePrice?: number;
  basePriceUzs?: number;
  change24hPct?: number;
  cryptoImpactPct?: number;
  demandImpactPct?: number;
  categoryVelocityPct?: number;
  views24h?: number;
  sparkline?: number[];
  tier: string;
  category: string;
  isFeatured: boolean;
  notes?: string | null;
}

export interface PublicAuctionItem {
  id: string;
  username: string;
  sellerId: string;
  winnerId: string | null;
  startPriceUzs: number;
  buyNowPriceUzs: number | null;
  currentBidUzs: number;
  minIncrementUzs: number;
  status: string;
  sellerNote: string | null;
  endsAt: string;
  seller?: {
    id: string;
    name: string | null;
    profile?: { username: string; displayName: string | null; verified: boolean } | null;
  };
  handle?: { tier: string | null; source: string | null } | null;
  _count?: { bids: number };
  bids?: Array<{
    id: string;
    amountUzs: number;
    createdAt: string;
    bidder?: { profile?: { username: string } | null } | null;
  }>;
}

export interface PublicSoldItem {
  id: string;
  username: string;
  price: number;
  priceUzs: number;
  tier: string;
  category: string;
}

interface PublicAuctionDirectoryProps {
  initialListings: PublicListingItem[];
  initialAuctions: PublicAuctionItem[];
  initialSoldShowcase: PublicSoldItem[];
  initialMarket: PublicMarketSummary | null;
  initialCurrentUserId: string | null;
  initialClickConfigured: boolean;
  initialStripeConfigured: boolean;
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
  { id: "REPEATING", label: "Takroriy (777)" },
  { id: "NUMERIC", label: "Raqamli (007)" },
  { id: "BRAND", label: "VIP Brendlar" },
];

function formatUzs(val: number): string {
  return `${Math.round(val).toLocaleString("ru-RU")} so'm`;
}

function formatRemainingTime(endsAtIso: string): string {
  const diff = new Date(endsAtIso).getTime() - Date.now();
  if (diff <= 0) return "Yakunlanmoqda";
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days} kun ${remHours} soat`;
  if (hours > 0) return `${hours} soat ${mins} daq`;
  return `${mins} daqiqa`;
}

export function PublicAuctionDirectory({
  initialListings,
  initialAuctions,
  initialSoldShowcase,
  initialMarket,
  initialCurrentUserId,
  initialClickConfigured,
  initialStripeConfigured,
}: PublicAuctionDirectoryProps) {
  const [listings, setListings] = useState<PublicListingItem[]>(initialListings);
  const [auctions, setAuctions] = useState<PublicAuctionItem[]>(initialAuctions);
  const [soldShowcase, setSoldShowcase] = useState<PublicSoldItem[]>(initialSoldShowcase);
  const [market, setMarket] = useState<PublicMarketSummary | null>(initialMarket);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initialCurrentUserId);
  const [clickConfigured, setClickConfigured] = useState(initialClickConfigured);
  const [stripeConfigured, setStripeConfigured] = useState(initialStripeConfigured);

  const [tab, setTab] = useState<"all" | "auctions" | "store">("all");
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [customCheck, setCustomCheck] = useState<any>(null);
  const [isCheckingCustom, setIsCheckingCustom] = useState(false);

  const [buyTarget, setBuyTarget] = useState<{
    username: string;
    price: number;
    priceUzs: number;
    basePrice?: number;
    change24hPct?: number;
    cryptoImpactPct?: number;
    demandImpactPct?: number;
    categoryVelocityPct?: number;
    views24h?: number;
    tier: string;
    notes?: string | null;
  } | null>(null);
  const [buyerNote, setBuyerNote] = useState("");
  const [isPurchasing, setIsPurchasing] = useState(false);

  const [selectedAuction, setSelectedAuction] = useState<PublicAuctionItem | null>(null);
  const [bidAmountInput, setBidAmountInput] = useState("");
  const [auctionBusy, setAuctionBusy] = useState(false);

  const refreshMarketplace = useCallback(async () => {
    try {
      const res = await fetch("/api/usernames", { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      setListings(data.listings || []);
      setAuctions(data.p2pAuctions || []);
      setSoldShowcase(data.soldShowcase || []);
      if (data.market) setMarket(data.market);
      setCurrentUserId(data.currentUserId || null);
      setClickConfigured(Boolean(data.clickConfigured));
      setStripeConfigured(Boolean(data.stripeConfigured));
      return data;
    } catch {
      return null;
    }
  }, []);

  // Poll live hybrid exchange quotes periodically every 45s while visible
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void refreshMarketplace();
      }
    }, 45_000);
    return () => clearInterval(timer);
  }, [refreshMarketplace]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const clickTx = params.get("click_tx");
    const sessionId = params.get("session_id");
    const buyParam = params.get("buy")?.trim().toLowerCase();
    const auctionParam = params.get("auction")?.trim();

    if (clickTx) {
      fetch(`/api/usernames/purchase?click_tx=${encodeURIComponent(clickTx)}`)
        .then((r) => r.json())
        .then((resData) => {
          if (resData?.paid) {
            toast.success("Click to'lovi tasdiqlandi! Username hisobingizga o'tkazildi!");
            void refreshMarketplace();
          } else {
            toast.info("Click to'lovi tasdiqlanishi kutilmoqda...");
          }
          window.history.replaceState({}, "", "/auction");
        })
        .catch(() => {});
    } else if (sessionId) {
      fetch(`/api/usernames/purchase?session_id=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((sData) => {
          if (sData.fulfilled && sData.username) {
            toast.success(`Tabriklaymiz! "@${sData.username}" endi sizniki!`);
            void refreshMarketplace();
          }
          window.history.replaceState({}, "", "/auction");
        })
        .catch(() => {});
    } else if (auctionParam) {
      const found = auctions.find((a) => a.id === auctionParam);
      if (found) {
        setSelectedAuction(found);
        const minBid =
          found.currentBidUzs > 0
            ? found.currentBidUzs + found.minIncrementUzs
            : found.startPriceUzs;
        setBidAmountInput(String(minBid));
      }
    } else if (buyParam) {
      setQuery(buyParam);
      fetch(`/api/profile/check-username?username=${encodeURIComponent(buyParam)}`)
        .then((r) => r.json())
        .then((cData) => {
          if (cData?.available && cData?.isPremium && !cData?.ownedByUser) {
            setBuyTarget({
              username: buyParam,
              price: cData.price,
              priceUzs: cData.priceUzs,
              basePrice: cData.basePrice,
              change24hPct: cData.change24hPct,
              cryptoImpactPct: cData.cryptoImpactPct,
              demandImpactPct: cData.demandImpactPct,
              views24h: cData.views24h,
              tier: cData.tier || "RARE",
              notes: cData.message,
            });
          }
        })
        .catch(() => {});
    }
  }, [auctions, refreshMarketplace]);

  useEffect(() => {
    const clean = query.trim().toLowerCase();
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
  }, [query]);

  const handleStorePurchase = async (paymentMethod: "CLICK" | "STRIPE" | "ORDER_REQUEST") => {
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
          returnTo: "/auction",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Buyurtmada xatolik");

      if ((json.mode === "STRIPE" || json.mode === "CLICK") && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }

      toast.success(json.message || "Buyurtmangiz yuborildi!");
      setBuyTarget(null);
      setBuyerNote("");
      await refreshMarketplace();
    } catch (err: any) {
      toast.error(err.message || "Xaridni rasmiylashtirib bo'lmadi");
    } finally {
      setIsPurchasing(false);
    }
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuction) return;
    setAuctionBusy(true);
    try {
      const res = await fetch(`/api/usernames/auctions/${selectedAuction.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BID",
          amountUzs: Number(bidAmountInput),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Stavka qabul qilinmadi");
      toast.success(json.message);
      setSelectedAuction(null);
      await refreshMarketplace();
    } catch (err: any) {
      toast.error(err.message || "Stavka qo'yishda xatolik");
    } finally {
      setAuctionBusy(false);
    }
  };

  const handleAuctionBuyNow = async (
    auctionId: string,
    paymentMethod: "CLICK" | "ORDER_REQUEST"
  ) => {
    setAuctionBusy(true);
    try {
      const res = await fetch(`/api/usernames/auctions/${auctionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BUY_NOW",
          paymentMethod,
          buyerNote,
          returnTo: "/auction",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Sotib olishda xatolik");

      if (json.mode === "CLICK" && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }

      toast.success(json.message);
      setSelectedAuction(null);
      setBuyerNote("");
      await refreshMarketplace();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setAuctionBusy(false);
    }
  };

  const cleanQ = query.trim().toLowerCase();
  const filteredAuctions = auctions.filter(
    (a) => !cleanQ || a.username.toLowerCase().includes(cleanQ)
  );
  const filteredListings = listings.filter((item) => {
    const matchesQ = !cleanQ || item.username.toLowerCase().includes(cleanQ);
    const matchesCat = category === "ALL" || item.category === category;
    return matchesQ && matchesCat;
  });

  const openAuctionModal = (auction: PublicAuctionItem) => {
    setSelectedAuction(auction);
    const minBid =
      auction.currentBidUzs > 0
        ? auction.currentBidUzs + auction.minIncrementUzs
        : auction.startPriceUzs;
    setBidAmountInput(String(minBid));
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Hero + Live Username Search/Checker */}
      <section className="relative isolate overflow-hidden pb-6 pt-12 sm:pt-16">
        <div aria-hidden="true" className="aurora" />
        <div
          aria-hidden="true"
          className="grid-pattern pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] opacity-50 dark:opacity-30"
        />

        <div className="container mx-auto px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow">
              <Crown className="h-3 w-3 text-amber-500" />
              BioSpace Username Marketplace &amp; P2P Auksion
            </span>
            <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-[-0.04em] text-foreground sm:text-5xl">
              Pulli va Auksion{" "}
              <span className="text-gradient-ink">Usernamelar</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
              Qisqa 2–3 harfli (@uz, @ai), takroriy (@777, @aaa), brend nomlar va foydalanuvchilar
              tomonidan auksionga qo&apos;yilgan barcha noyob manzillar bitta bozorda.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link href={currentUserId ? "/dashboard/usernames" : "/sign-in?redirect_url=/dashboard/usernames"}>
                <Button size="sm" variant="outline" className="gap-1.5 rounded-xl font-bold">
                  <Gavel className="h-3.5 w-3.5 text-amber-500" />
                  <span>O&apos;z username&apos;imni auksionga qo&apos;yish</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              {!currentUserId && (
                <Link href="/sign-in?redirect_url=/auction">
                  <Button size="sm" className="gap-1.5 rounded-xl font-bold">
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Kirish</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Search & Instant Rarity Checker */}
          <Card className="mx-auto mt-7 max-w-3xl border-emerald-500/25 bg-card/85 p-4 shadow-soft backdrop-blur-xl sm:p-5">
            <div className="flex items-center rounded-2xl border border-border/90 bg-background/85 px-3.5 shadow-xs focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
              <Search className="mr-2 h-4 w-4 shrink-0 text-text-secondary" />
              <span className="select-none text-xs font-semibold text-text-secondary sm:text-sm">
                biospace.site/
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                }
                placeholder="uz, ai, 777, vip, sardor..."
                aria-label="Pulli username qidirish"
                className="h-12 w-full bg-transparent px-1 font-mono text-sm font-bold text-foreground placeholder:font-sans placeholder:font-medium placeholder:text-text-secondary/50 focus:outline-none sm:text-base"
              />
              {isCheckingCustom && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-500" />
              )}
            </div>

            {query.trim().length >= 2 && customCheck && (
              <div className="mt-3.5 flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/90 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-foreground">
                      @{query.trim().toLowerCase()}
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
                    {customCheck.inAuction && (
                      <Badge variant="warning" className="text-[10px]">
                        P2P AUKSIONDA
                      </Badge>
                    )}
                    {customCheck.isPremium && !customCheck.inAuction && (
                      <ChangeBadge pct={customCheck.change24hPct} compact />
                    )}
                  </div>
                  <p className="text-xs text-text-secondary">{customCheck.message}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {customCheck.inAuction && customCheck.auctionId ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        const found = auctions.find((a) => a.id === customCheck.auctionId);
                        if (found) openAuctionModal(found);
                      }}
                      className="min-h-[40px] gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                    >
                      <Gavel className="h-3.5 w-3.5" />
                      <span>Auksionga kirish</span>
                    </Button>
                  ) : customCheck.available && customCheck.isPremium ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        setBuyTarget({
                          username: query.trim().toLowerCase(),
                          price: customCheck.price,
                          priceUzs: customCheck.priceUzs,
                          basePrice: customCheck.basePrice,
                          change24hPct: customCheck.change24hPct,
                          cryptoImpactPct: customCheck.cryptoImpactPct,
                          demandImpactPct: customCheck.demandImpactPct,
                          views24h: customCheck.views24h,
                          tier: customCheck.tier || "RARE",
                          notes: customCheck.message,
                        })
                      }
                      className="min-h-[40px] gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        ${customCheck.price} ({formatUzs(customCheck.priceUzs)}) · Olish
                      </span>
                    </Button>
                  ) : customCheck.available ? (
                    <Link
                      href={
                        currentUserId
                          ? "/dashboard/usernames"
                          : `/sign-up?username=${encodeURIComponent(query.trim().toLowerCase())}`
                      }
                    >
                      <Button size="sm" variant="outline" className="min-h-[40px] rounded-xl text-xs font-bold">
                        Bepul olish ($0)
                      </Button>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Band</span>
                    </span>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      </section>

      {/* Main Content Tabs & Grids */}
      <section className="container mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <LiveMarketTickerBar
          market={market}
          listings={listings}
          onSelectUsername={(uname) => {
            const found = listings.find((l) => l.username === uname);
            if (found) setBuyTarget(found);
          }}
          onRefresh={() => void refreshMarketplace()}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={cn(
                "min-h-[40px] rounded-xl border px-4 text-xs font-bold transition-all",
                tab === "all"
                  ? "border-foreground bg-foreground text-background shadow-xs"
                  : "border-border bg-card text-text-secondary hover:text-foreground"
              )}
            >
              Hammasi ({filteredAuctions.length + filteredListings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("auctions")}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all",
                tab === "auctions"
                  ? "border-amber-500 bg-amber-500 text-zinc-950 shadow-xs"
                  : "border-border bg-card text-text-secondary hover:text-foreground"
              )}
            >
              <Gavel className="h-3.5 w-3.5" />
              <span>P2P Auksionlar ({filteredAuctions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("store")}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all",
                tab === "store"
                  ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                  : "border-border bg-card text-text-secondary hover:text-foreground"
              )}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Pulli Do&apos;kon ({filteredListings.length})</span>
            </button>
          </div>
        </div>

        {/* P2P Auctions Section */}
        {(tab === "all" || tab === "auctions") && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-heading text-base font-extrabold text-foreground sm:text-lg">
                <Gavel className="h-4 w-4 text-amber-500" />
                <span>Foydalanuvchilar qo&apos;ygan P2P Auksionlar</span>
              </h2>
              <span className="text-xs font-semibold text-text-secondary">
                {filteredAuctions.length} ta faol
              </span>
            </div>

            {filteredAuctions.length === 0 ? (
              <Card className="p-6 text-center text-xs text-text-secondary">
                Hozircha mos keluvchi faol P2P auksion yo&apos;q. Pastdagi rasmiy pulli katalogdan
                xarid qilishingiz mumkin.
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAuctions.map((auction) => {
                  const displayPrice =
                    auction.currentBidUzs > 0 ? auction.currentBidUzs : auction.startPriceUzs;
                  return (
                    <Card
                      key={auction.id}
                      onClick={() => openAuctionModal(auction)}
                      className="group flex cursor-pointer flex-col justify-between gap-4 border-amber-500/25 p-4 transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-mono text-lg font-extrabold text-foreground group-hover:text-amber-500">
                                @{auction.username}
                              </span>
                              <Badge variant="warning" className="text-[9px]">
                                P2P AUKSION
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-[11px] text-text-secondary">
                              Sotuvchi:{" "}
                              <span className="font-mono font-semibold text-foreground">
                                @{auction.seller?.profile?.username || "creator"}
                              </span>
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                            {formatRemainingTime(auction.endsAt)}
                          </span>
                        </div>

                        {auction.sellerNote && (
                          <p className="line-clamp-2 text-xs text-text-secondary">
                            {auction.sellerNote}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 border-t border-border/70 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-bold uppercase text-text-secondary">
                              {auction.currentBidUzs > 0 ? "Joriy stavka" : "Boshlang'ich"}
                            </p>
                            <p className="font-heading text-base font-extrabold tabular-nums text-foreground">
                              {formatUzs(displayPrice)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-text-secondary">
                              {auction._count?.bids ?? 0} ta stavka
                            </p>
                            {auction.buyNowPriceUzs && (
                              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                Darhol: {formatUzs(auction.buyNowPriceUzs)}
                              </p>
                            )}
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          className="min-h-[40px] w-full rounded-xl bg-amber-500 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                        >
                          Stavka qo&apos;yish / Sotib olish
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Paid Marketplace Catalog */}
        {(tab === "all" || tab === "store") && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="flex items-center gap-2 font-heading text-base font-extrabold text-foreground sm:text-lg">
                <Crown className="h-4 w-4 text-emerald-500" />
                <span>Pulli Usernamelar Ro&apos;yxati (Darhol sotib olish)</span>
              </h2>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      "min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-bold transition-all",
                      category === cat.id
                        ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                        : "border-border bg-card text-text-secondary hover:text-foreground"
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredListings.length === 0 ? (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Tanlangan filtr bo&apos;yicha sotuvdagi pulli username topilmadi.
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredListings.map((item) => (
                  <Card
                    key={item.id}
                    onClick={() => setBuyTarget(item)}
                    className={cn(
                      "group flex cursor-pointer flex-col justify-between gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-500/45 hover:shadow-md",
                      item.isFeatured &&
                        "border-amber-500/30 bg-gradient-to-b from-amber-500/[0.04] to-card"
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
                            <ChangeBadge pct={item.change24hPct} compact />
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
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {item.isFeatured && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                              <Zap className="h-3 w-3 fill-current" />
                            </span>
                          )}
                          <MiniPriceSparkline
                            values={item.sparkline}
                            changePct={item.change24hPct}
                          />
                        </div>
                      </div>
                      {item.notes && (
                        <p className="line-clamp-2 text-xs text-text-secondary">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <p className="font-heading text-lg font-extrabold tabular-nums leading-none text-foreground">
                            ${item.price}
                          </p>
                          {item.basePrice !== undefined && item.basePrice !== item.price && (
                            <span className="font-mono text-[11px] text-text-secondary line-through tabular-nums">
                              ${item.basePrice}
                            </span>
                          )}
                        </div>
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
                        className="min-h-[42px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        Grafik &amp; Olish
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sold Showcase */}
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
      </section>

      {/* Modal 1: Store Paid Username Purchase */}
      {buyTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setBuyTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto border border-border p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                      TIER_STYLES[buyTarget.tier] || TIER_STYLES.RARE
                    )}
                  >
                    {buyTarget.tier} USERNAME
                  </span>
                  <ChangeBadge pct={buyTarget.change24hPct} compact />
                </div>
                <h3 className="mt-2 font-mono text-2xl font-extrabold text-foreground">
                  @{buyTarget.username}
                </h3>
                <p className="text-xs text-text-secondary">
                  biospace.site/{buyTarget.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuyTarget(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <UsernameExchangeChart
              username={buyTarget.username}
              initialQuote={buyTarget}
              usdUzsRate={market?.usdUzsRate || 12800}
            />

            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-text-secondary">Jonli birja narxi:</span>
                <div className="text-right">
                  <span className="font-heading text-2xl font-extrabold tabular-nums text-foreground">
                    ${buyTarget.price}
                  </span>
                  <span className="block text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatUzs(buyTarget.priceUzs)}
                  </span>
                </div>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-text-secondary">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>
                  To&apos;lov boshlanganda narx 10 daqiqaga qotiriladi (Price Lock). Umrbod egalik kafolati.
                </span>
              </p>
            </div>

            {currentUserId ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Aloqa uchun Telegram / Telefon
                  </label>
                  <Input
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    placeholder="@telegram_yoki_+998..."
                    className="h-11 text-xs"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  {clickConfigured && (
                    <Button
                      type="button"
                      disabled={isPurchasing}
                      onClick={() => handleStorePurchase("CLICK")}
                      className="min-h-[44px] w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-bold text-white"
                    >
                      {isPurchasing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                      <span>Click orqali darhol to&apos;lash ({formatUzs(buyTarget.priceUzs)})</span>
                    </Button>
                  )}

                  {stripeConfigured && (
                    <Button
                      type="button"
                      disabled={isPurchasing}
                      onClick={() => handleStorePurchase("STRIPE")}
                      className="min-h-[44px] w-full gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      {isPurchasing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      <span>Karta orqali to&apos;lash (Stripe · ${buyTarget.price})</span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant={clickConfigured || stripeConfigured ? "outline" : "default"}
                    disabled={isPurchasing}
                    onClick={() => handleStorePurchase("ORDER_REQUEST")}
                    className={cn(
                      "min-h-[44px] w-full gap-2 rounded-xl text-xs font-bold",
                      !clickConfigured &&
                        !stripeConfigured &&
                        "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                    )}
                  >
                    {isPurchasing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>Buyurtma yuborish (Admin orqali)</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5 pt-1">
                <p className="text-center text-xs text-text-secondary">
                  Sotib olish uchun tizimga kiring yoki bepul ro&apos;yxatdan o&apos;ting.
                </p>
                <Link
                  href={`/sign-in?redirect_url=${encodeURIComponent(`/auction?buy=${buyTarget.username}`)}`}
                  className="block"
                >
                  <Button className="min-h-[44px] w-full gap-2 rounded-xl bg-emerald-500 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400">
                    <LogIn className="h-4 w-4" />
                    <span>Kirish va @{buyTarget.username} ni olish</span>
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Modal 2: Live P2P Auction Modal */}
      {selectedAuction && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedAuction(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 border border-border p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="warning" className="text-[10px]">
                  JONLI P2P AUKSION
                </Badge>
                <h3 className="mt-2 font-mono text-2xl font-extrabold text-foreground">
                  @{selectedAuction.username}
                </h3>
                <p className="text-xs text-text-secondary">
                  Sotuvchi: @{selectedAuction.seller?.profile?.username || "creator"} ·{" "}
                  {formatRemainingTime(selectedAuction.endsAt)} qoldi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAuction(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase text-text-secondary">
                  {selectedAuction.currentBidUzs > 0 ? "Joriy stavka" : "Start narxi"}
                </p>
                <p className="font-heading text-lg font-extrabold text-foreground">
                  {formatUzs(
                    selectedAuction.currentBidUzs > 0
                      ? selectedAuction.currentBidUzs
                      : selectedAuction.startPriceUzs
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-text-secondary">Stavkalar</p>
                <p className="font-heading text-lg font-extrabold text-foreground">
                  {selectedAuction._count?.bids ?? 0} ta
                </p>
              </div>
            </div>

            {selectedAuction.bids && selectedAuction.bids.length > 0 && (
              <div className="space-y-1 rounded-xl border border-border/70 bg-surface/40 p-2.5 text-xs">
                {selectedAuction.bids.map((b) => (
                  <div key={b.id} className="flex items-center justify-between">
                    <span className="font-mono text-text-secondary">
                      @{b.bidder?.profile?.username || "foydalanuvchi"}
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {formatUzs(b.amountUzs)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!currentUserId ? (
              <Link
                href={`/sign-in?redirect_url=${encodeURIComponent(`/auction?auction=${selectedAuction.id}`)}`}
                className="block"
              >
                <Button className="h-11 w-full gap-2 rounded-xl bg-amber-500 text-xs font-extrabold text-zinc-950 hover:bg-amber-400">
                  <LogIn className="h-4 w-4" />
                  <span>Stavka qo&apos;yish / olish uchun kiring</span>
                </Button>
              </Link>
            ) : selectedAuction.sellerId === currentUserId ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-center text-xs font-semibold text-amber-700 dark:text-amber-300">
                Bu sizning auksioningiz — o&apos;zingiz stavka qo&apos;ya olmaysiz.
              </p>
            ) : (
              <div className="space-y-3">
                <form onSubmit={handlePlaceBid} className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">
                    Stavka summasi (min{" "}
                    {formatUzs(
                      selectedAuction.currentBidUzs > 0
                        ? selectedAuction.currentBidUzs + selectedAuction.minIncrementUzs
                        : selectedAuction.startPriceUzs
                    )}
                    )
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={
                        selectedAuction.currentBidUzs > 0
                          ? selectedAuction.currentBidUzs + selectedAuction.minIncrementUzs
                          : selectedAuction.startPriceUzs
                      }
                      step={1000}
                      required
                      value={bidAmountInput}
                      onChange={(e) => setBidAmountInput(e.target.value)}
                      className="h-11 font-mono text-sm font-bold"
                    />
                    <Button
                      type="submit"
                      disabled={auctionBusy}
                      className="h-11 shrink-0 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                    >
                      {auctionBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Stavka"}
                    </Button>
                  </div>
                </form>

                {selectedAuction.buyNowPriceUzs && (
                  <div className="space-y-2 border-t border-border/70 pt-3">
                    {clickConfigured && (
                      <Button
                        type="button"
                        disabled={auctionBusy}
                        onClick={() => handleAuctionBuyNow(selectedAuction.id, "CLICK")}
                        className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-extrabold text-white"
                      >
                        <Zap className="h-4 w-4" />
                        <span>
                          Click orqali darhol olish ({formatUzs(selectedAuction.buyNowPriceUzs)})
                        </span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant={clickConfigured ? "outline" : "default"}
                      disabled={auctionBusy}
                      onClick={() => handleAuctionBuyNow(selectedAuction.id, "ORDER_REQUEST")}
                      className={cn(
                        "h-11 w-full gap-2 rounded-xl text-xs font-bold",
                        !clickConfigured && "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      )}
                    >
                      <Send className="h-4 w-4" />
                      <span>
                        Buyurtma orqali darhol olish ({formatUzs(selectedAuction.buyNowPriceUzs)})
                      </span>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
