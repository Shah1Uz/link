"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import {
  Crown,
  Sparkles,
  Clock,
  CreditCard,
  Send,
  Loader2,
  X,
  Lock,
  Zap,
  AlertCircle,
  ExternalLink,
  ArrowLeftRight,
  Gavel,
  ShieldAlert,
  Link2,
  Link2Off,
  Plus,
  Coins,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useDashboard } from "@/context/dashboard-context";
import {
  ChangeBadge,
  LiveMarketTickerBar,
  MiniPriceSparkline,
  UsernameExchangeChart,
  type PublicMarketSummary,
} from "@/components/marketplace/username-exchange-chart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ListingItem {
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

interface ExtraHandleItem {
  id: string;
  username: string;
  source: string;
  tier: string | null;
  isAttached: boolean;
  acquiredAt: string;
  activeAuction: {
    id: string;
    status: string;
    startPriceUzs: number;
    buyNowPriceUzs: number | null;
    currentBidUzs: number;
    endsAt: string;
    bidsCount: number;
  } | null;
}

interface HandlePortfolio {
  primary: {
    username: string;
    source: string;
    showSecondaryUsernames: boolean;
  } | null;
  extraHandles: ExtraHandleItem[];
  usedExtraSlots: number;
  remainingExtraSlots: number;
  maxExtraSlots: number;
}

interface P2PAuctionItem {
  id: string;
  username: string;
  sellerId: string;
  winnerId: string | null;
  startPriceUzs: number;
  buyNowPriceUzs: number | null;
  currentBidUzs: number;
  minIncrementUzs: number;
  commissionPercent: number;
  status: string;
  sellerNote: string | null;
  endsAt: string;
  payoutStatus?: string;
  sellerPayoutUzs?: number | null;
  platformFeeUzs?: number | null;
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
  STANDARD: "border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
};

const CATEGORIES = [
  { id: "ALL", label: "Barchasi" },
  { id: "SHORT", label: "2–3 harfli" },
  { id: "REPEATING", label: "Takroriy (777, aaa)" },
  { id: "NUMERIC", label: "Raqamli (007)" },
  { id: "BRAND", label: "VIP Brendlar" },
];

const DURATION_OPTIONS = [
  { hours: 24, label: "24 soat (1 kun)" },
  { hours: 72, label: "72 soat (3 kun)" },
  { hours: 168, label: "168 soat (7 kun)" },
];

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

export default function UsernameStorePage() {
  const { L } = useI18n();
  const { profile, subscriptionTier, updateProfile, refreshData } = useDashboard();

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [market, setMarket] = useState<PublicMarketSummary | null>(null);
  const [p2pAuctions, setP2PAuctions] = useState<P2PAuctionItem[]>([]);
  const [myAuctions, setMyAuctions] = useState<P2PAuctionItem[]>([]);
  const [portfolio, setPortfolio] = useState<HandlePortfolio | null>(null);
  const [soldShowcase, setSoldShowcase] = useState<ListingItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [clickConfigured, setClickConfigured] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"auctions" | "store" | "activity">("auctions");
  const [category, setCategory] = useState("ALL");
  const [customQuery, setCustomQuery] = useState("");
  const [customCheck, setCustomCheck] = useState<any>(null);
  const [isCheckingCustom, setIsCheckingCustom] = useState(false);

  // Store Purchase Modal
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

  // Create P2P Auction Modal
  const [auctionDraftHandle, setAuctionDraftHandle] = useState<ExtraHandleItem | null>(null);
  const [startPriceUzs, setStartPriceUzs] = useState("25000");
  const [buyNowPriceUzs, setBuyNowPriceUzs] = useState("");
  const [durationHours, setDurationHours] = useState<number>(72);
  const [sellerNote, setSellerNote] = useState("");
  const [creatingAuction, setCreatingAuction] = useState(false);

  // Bid / Buy P2P Auction Modal
  const [selectedAuction, setSelectedAuction] = useState<P2PAuctionItem | null>(null);
  const [bidAmountInput, setBidAmountInput] = useState("");
  const [auctionBusy, setAuctionBusy] = useState(false);

  const formatUzs = (val: number) => `${Math.round(val).toLocaleString("ru-RU")} so'm`;

  const loadStore = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/usernames", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setListings(data.listings || []);
      if (data.market) setMarket(data.market);
      setP2PAuctions(data.p2pAuctions || []);
      setMyAuctions(data.myAuctions || []);
      setPortfolio(data.portfolio || null);
      setSoldShowcase(data.soldShowcase || []);
      setOrders(data.orders || []);
      setStripeConfigured(Boolean(data.stripeConfigured));
      setClickConfigured(Boolean(data.clickConfigured));
      setCurrentUserId(data.currentUserId || null);
      return data;
    } catch {
      toast.error("Username do'konini yuklab bo'lmadi");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStore().then((data) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id");
      const clickTx = params.get("click_tx");
      const buyParam = params.get("buy")?.trim().toLowerCase();
      const auctionParam = params.get("auction")?.trim();

      if (clickTx) {
        fetch(`/api/usernames/purchase?click_tx=${encodeURIComponent(clickTx)}`)
          .then((r) => r.json())
          .then((resData) => {
            if (resData?.paid) {
              toast.success("Click to'lovi tasdiqlandi! Username hisobingizga o'tkazildi!");
              void loadStore();
              refreshData?.();
            } else {
              toast.info("Click to'lovi tasdiqlanishi kutilmoqda...");
            }
            window.history.replaceState({}, "", "/dashboard/usernames");
          })
          .catch(() => { });
      } else if (sessionId) {
        fetch(`/api/usernames/purchase?session_id=${encodeURIComponent(sessionId)}`)
          .then((r) => r.json())
          .then((sData) => {
            if (sData.fulfilled && sData.username) {
              refreshData?.();
              void loadStore();
              toast.success(`Tabriklaymiz! "@${sData.username}" endi sizniki!`);
              window.history.replaceState({}, "", "/dashboard/usernames");
            }
          })
          .catch(() => { });
      } else if (auctionParam && data?.p2pAuctions) {
        const found = data.p2pAuctions.find((a: P2PAuctionItem) => a.id === auctionParam);
        if (found) {
          setSelectedAuction(found);
          const minBid =
            found.currentBidUzs > 0
              ? found.currentBidUzs + found.minIncrementUzs
              : found.startPriceUzs;
          setBidAmountInput(String(minBid));
          setActiveTab("auctions");
        }
      } else if (buyParam) {
        setCustomQuery(buyParam);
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
          .catch(() => { });
      }
    });
  }, [loadStore, refreshData]);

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

  const handleClaimExtraAlias = async (targetUsername: string) => {
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/usernames/handles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CLAIM_EXTRA", username: targetUsername }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Qo'shib bo'lmadi");

      setPortfolio(json.portfolio);
      toast.success(json.message || `"@${targetUsername}" qo'shimcha slotga qo'shildi!`);
      setCustomQuery("");
      setCustomCheck(null);
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleSwapPrimary = async (handleId: string) => {
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/usernames/handles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SWAP_PRIMARY", handleId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Almashtirib bo'lmadi");

      if (json.primaryUsername) updateProfile({ username: json.primaryUsername });
      setPortfolio(json.portfolio);
      toast.success(json.message || "Asosiy username almashtirildi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleToggleAttached = async (handle: ExtraHandleItem) => {
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/usernames/handles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_ATTACHED",
          handleId: handle.id,
          isAttached: !handle.isAttached,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Holat yangilanmadi");
      setPortfolio(json.portfolio);
      toast.success(json.message);
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleToggleShowSecondary = async (checked: boolean) => {
    try {
      const res = await fetch("/api/usernames/handles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_SHOW_SECONDARY",
          showSecondaryUsernames: checked,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Yangilanmadi");
      setPortfolio(json.portfolio);
      toast.success(json.message);
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    }
  };

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auctionDraftHandle) return;
    setCreatingAuction(true);
    try {
      const res = await fetch("/api/usernames/auctions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handleId: auctionDraftHandle.id,
          startPriceUzs: Number(startPriceUzs),
          buyNowPriceUzs: buyNowPriceUzs.trim() ? Number(buyNowPriceUzs) : null,
          durationHours,
          sellerNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Auksion yaratilmadi");

      toast.success(json.message || "Auksion boshlandi!");
      setAuctionDraftHandle(null);
      setBuyNowPriceUzs("");
      setSellerNote("");
      setActiveTab("auctions");
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setCreatingAuction(false);
    }
  };

  const handleCancelAuction = async (auctionId: string) => {
    setAuctionBusy(true);
    try {
      const res = await fetch(`/api/usernames/auctions/${auctionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bekor qilib bo'lmadi");
      toast.success(json.message);
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setAuctionBusy(false);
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
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Stavkada xatolik");
    } finally {
      setAuctionBusy(false);
    }
  };

  const handleAuctionCheckout = async (
    auctionId: string,
    action: "BUY_NOW" | "PAY_WIN",
    paymentMethod: "CLICK" | "ORDER_REQUEST"
  ) => {
    setAuctionBusy(true);
    try {
      const res = await fetch(`/api/usernames/auctions/${auctionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, paymentMethod, buyerNote }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "To'lovni boshlab bo'lmadi");

      if (json.mode === "CLICK" && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }

      toast.success(json.message);
      setSelectedAuction(null);
      setBuyerNote("");
      await loadStore();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setAuctionBusy(false);
    }
  };

  const handlePurchase = async (paymentMethod: "CLICK" | "STRIPE" | "ORDER_REQUEST") => {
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

      if ((json.mode === "STRIPE" || json.mode === "CLICK") && json.checkoutUrl) {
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

  const filteredAuctions = p2pAuctions.filter((item) => {
    const cleanQ = customQuery.trim().toLowerCase();
    return !cleanQ || item.username.toLowerCase().includes(cleanQ);
  });

  const primaryUsername = portfolio?.primary?.username || profile?.username || "";
  const extraHandles = portfolio?.extraHandles || [];
  const remainingExtraSlots = portfolio?.remainingExtraSlots ?? 3;
  const emptySlotNumbers = Array.from({ length: remainingExtraSlots }, (_, i) => extraHandles.length + i + 1);

  return (
    <div>
      <DashboardHeader
        title={L("Multi-Username va P2P Auksion", "Мульти-имена и P2P Аукцион", "Multi-Username & P2P Auction")}
        description={L(
          "Telegram Fragment uslubida 1 ta asosiy + 3 tagacha qo'shimcha username oling va auksionda soting.",
          "В стиле Telegram Fragment: получите 1 основное + до 3 дополнительных имён и продавайте их на аукционе.",
          "Telegram Fragment-style handles: collect 1 primary + up to 3 extra usernames and trade them on live auctions."
        )}
      />

      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* 1 Primary + 3 Collectible Slots Portfolio */}
        <Card className="space-y-4 border-emerald-500/25 bg-card p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="pro" className="text-[10px]">
                  TELEGRAM USLUBI
                </Badge>
                <span className="text-xs font-bold text-text-secondary">
                  1 Asosiy + {portfolio?.usedExtraSlots ?? 0}/{portfolio?.maxExtraSlots ?? 3} Qo&apos;shimcha
                </span>
              </div>
              <h2 className="font-heading text-base font-extrabold tracking-tight text-foreground sm:text-lg">
                Mening Username Slotlarim (Jami 4 tagacha)
              </h2>
            </div>

            {portfolio?.primary && (
              <label className="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-surface/50 px-3 py-2 text-xs">
                <span className="font-semibold text-foreground">
                  Profilda qo&apos;shimchalarni ko&apos;rsatish
                </span>
                <Switch
                  checked={portfolio.primary.showSecondaryUsernames}
                  onCheckedChange={handleToggleShowSecondary}
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Primary Slot */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.08] p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="success" className="text-[9px] font-extrabold">
                    ASOSIY MANZIL
                  </Badge>
                  <Crown className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="truncate font-mono text-base font-extrabold text-foreground">
                  @{primaryUsername || "creator"}
                </p>
                {primaryUsername && (
                  <Link
                    href={`/${primaryUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    <span>biospace.site/{primaryUsername}</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </Link>
                )}
              </div>
              <p className="text-[10.5px] text-text-secondary">
                Barcha qo&apos;shimcha ulangan manzillar shu profilni ochadi.
              </p>
            </div>

            {/* Filled Extra Slots (up to 3) */}
            {extraHandles.map((handle, idx) => (
              <div
                key={handle.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-2xl border p-4",
                  handle.activeAuction
                    ? "border-amber-500/40 bg-amber-500/[0.06]"
                    : "border-border/80 bg-surface/40"
                )}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                      Qo&apos;shimcha #{idx + 1}
                    </span>
                    <Badge
                      variant={handle.activeAuction ? "warning" : handle.isAttached ? "outline" : "secondary"}
                      className="text-[9px]"
                    >
                      {handle.activeAuction
                        ? "AUKSIONDA"
                        : handle.isAttached
                          ? "ULANGAN"
                          : "UZILGAN"}
                    </Badge>
                  </div>

                  <p className="truncate font-mono text-base font-extrabold text-foreground">
                    @{handle.username}
                  </p>

                  {handle.activeAuction ? (
                    <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      {handle.activeAuction.currentBidUzs > 0
                        ? `Stavka: ${formatUzs(handle.activeAuction.currentBidUzs)}`
                        : `Start: ${formatUzs(handle.activeAuction.startPriceUzs)}`}
                    </p>
                  ) : (
                    <Link
                      href={`/${handle.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-emerald-500 hover:underline"
                    >
                      <span>biospace.site/{handle.username}</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  )}
                </div>

                {handle.activeAuction ? (
                  <div className="flex flex-wrap gap-1.5">
                    {handle.activeAuction.bidsCount === 0 &&
                      handle.activeAuction.status === "ACTIVE" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={auctionBusy}
                        onClick={() => handleCancelAuction(handle.activeAuction!.id)}
                        className="h-9 w-full rounded-xl text-[11px] font-bold"
                      >
                        Auksionni bekor qilish
                      </Button>
                    ) : (
                      <span className="text-[10.5px] font-medium text-text-secondary">
                        {handle.activeAuction.bidsCount} ta stavka · yakuni kutilmoqda
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPurchasing}
                      onClick={() => handleSwapPrimary(handle.id)}
                      className="h-9 gap-1 rounded-xl px-2 text-[11px] font-bold"
                      title="Asosiy username bilan almashtirish"
                    >
                      <ArrowLeftRight className="h-3 w-3 shrink-0" />
                      <span className="truncate">Asosiy</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPurchasing}
                      onClick={() => handleToggleAttached(handle)}
                      className="h-9 gap-1 rounded-xl px-2 text-[11px] font-semibold"
                    >
                      {handle.isAttached ? (
                        <Link2 className="h-3 w-3 shrink-0 text-emerald-500" />
                      ) : (
                        <Link2Off className="h-3 w-3 shrink-0 text-text-secondary" />
                      )}
                      <span className="truncate">{handle.isAttached ? "Faol" : "Ulash"}</span>
                    </Button>
                    <Button
                      size="sm"
                      disabled={isPurchasing}
                      onClick={() => {
                        setAuctionDraftHandle(handle);
                        setStartPriceUzs("25000");
                        setBuyNowPriceUzs("");
                      }}
                      className="col-span-2 h-9 gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 text-[11px] font-bold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                    >
                      <Gavel className="h-3.5 w-3.5 shrink-0" />
                      <span>Auksionga qo&apos;yish</span>
                    </Button>
                  </div>
                )}
              </div>
            ))}

            {/* Remaining Empty Slots */}
            {emptySlotNumbers.map((slotNum) => (
              <div
                key={`empty-${slotNum}`}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-surface/20 p-4 text-center"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-text-secondary">
                  <Plus className="h-4 w-4" />
                </span>
                <p className="text-xs font-bold text-foreground">Bo&apos;sh slot (#{slotNum})</p>
                <p className="text-[10.5px] leading-snug text-text-secondary">
                  Store yoki P2P Auksiondan oling (PRO: oddiy nom ham qo&apos;shish mumkin)
                </p>
              </div>
            ))}
          </div>

          {/* Anti-Squatting Guard Notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5 text-[11px] leading-relaxed text-text-secondary">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span>
              <strong className="text-foreground">Spekulyatsiyadan himoya qoidalari:</strong>{" "}
              Har bir hisob ko&apos;pi bilan 1 asosiy + 3 ta qo&apos;shimcha username (jami 4 ta) olishi mumkin.
              Bepul hisoblar oddiy nomlarni zaxiralab qo&apos;ya olmaydi (qo&apos;shimcha oddiy alias faqat Creator PRO da).
              P2P auksion minimal narxi 10 000 so&apos;m, stavka tushgan auksion bekor qilinmaydi va sotuvdan 10% platforma komissiyasi olinadi.
            </span>
          </div>
        </Card>

        {/* Hero Checker: Inspect ANY handle's rarity, price, or add to slot */}
        <Card className="relative overflow-hidden border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.06] via-card to-card p-5 sm:p-6">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-extrabold tracking-tight text-foreground sm:text-lg">
              Istalgan username&apos;ni tekshiring yoki qo&apos;shing
            </h2>
            <p className="text-xs text-text-secondary">
              Noyob nomlar (@uz, @ai, @777), P2P auksionlar yoki oddiy nomlarni qidirib ko&apos;ring.
            </p>
          </div>

          <div className="mt-3.5 flex items-center rounded-2xl border border-border/90 bg-background/80 px-3.5 shadow-xs focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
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
                  {customCheck.inAuction && (
                    <Badge variant="warning" className="text-[10px]">
                      P2P AUKSIONDA
                    </Badge>
                  )}
                  {customCheck.available && !customCheck.isPremium && (
                    <Badge variant="success" className="text-[10px]">
                      BEPUL
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-text-secondary">{customCheck.message}</p>
              </div>

              <div className="flex flex-wrap shrink-0 items-center gap-2">
                {customCheck.inAuction && customCheck.auctionId ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      const found = p2pAuctions.find((a) => a.id === customCheck.auctionId);
                      if (found) {
                        setSelectedAuction(found);
                        const minBid =
                          found.currentBidUzs > 0
                            ? found.currentBidUzs + found.minIncrementUzs
                            : found.startPriceUzs;
                        setBidAmountInput(String(minBid));
                      }
                      setActiveTab("auctions");
                    }}
                    className="min-h-[42px] gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                  >
                    <Gavel className="h-3.5 w-3.5" />
                    <span>Auksionga o&apos;tish</span>
                  </Button>
                ) : customCheck.isCurrent ? (
                  <Badge variant="success" className="min-h-[38px] px-3 text-xs">
                    {customCheck.isPrimary ? "Asosiy manzilingiz" : "Qo'shimcha slotingizda"}
                  </Badge>
                ) : customCheck.available && customCheck.ownedByUser ? (
                  <Button
                    onClick={() => handleActivateHandle(customQuery.trim().toLowerCase())}
                    disabled={isPurchasing}
                    className="min-h-[44px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    Asosiyga almashtirish
                  </Button>
                ) : customCheck.available && customCheck.isPremium ? (
                  <Button
                    onClick={() =>
                      setBuyTarget({
                        username: customQuery.trim().toLowerCase(),
                        price: customCheck.price,
                        priceUzs: customCheck.priceUzs,
                        basePrice: customCheck.basePrice,
                        change24hPct: customCheck.change24hPct,
                        cryptoImpactPct: customCheck.cryptoImpactPct,
                        demandImpactPct: customCheck.demandImpactPct,
                        views24h: customCheck.views24h,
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
                  <>
                    <Button
                      onClick={() => handleActivateHandle(customQuery.trim().toLowerCase())}
                      disabled={isPurchasing}
                      variant="outline"
                      className="min-h-[42px] rounded-xl px-3.5 text-xs font-bold"
                    >
                      Asosiy qilish (Bepul)
                    </Button>
                    {subscriptionTier === "PRO" ? (
                      <Button
                        onClick={() => handleClaimExtraAlias(customQuery.trim().toLowerCase())}
                        disabled={isPurchasing || remainingExtraSlots <= 0}
                        className="min-h-[42px] gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Qo&apos;shimcha slotga olish</span>
                      </Button>
                    ) : (
                      <Link href="/dashboard/upgrade">
                        <Button
                          variant="outline"
                          className="min-h-[42px] gap-1.5 rounded-xl border-emerald-500/35 text-xs font-bold text-emerald-600 dark:text-emerald-400"
                        >
                          <Crown className="h-3.5 w-3.5" />
                          <span>Qo&apos;shimcha (PRO)</span>
                        </Button>
                      </Link>
                    )}
                  </>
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

        {/* Live Market Ticker + TradingView Switch */}
        <LiveMarketTickerBar
          market={market}
          listings={listings}
          onSelectUsername={(uname) => {
            const found = listings.find((l) => l.username === uname);
            if (found) {
              setBuyTarget(found);
              setActiveTab("store");
            }
          }}
          onRefresh={() => void loadStore()}
        />

        {/* Marketplace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("auctions")}
            className={cn(
              "inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
              activeTab === "auctions"
                ? "border-amber-500 bg-amber-500 text-zinc-950 shadow-xs"
                : "border-border bg-card text-text-secondary hover:text-foreground"
            )}
          >
            <Gavel className="h-4 w-4" />
            <span>P2P Auksionlar ({filteredAuctions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("store")}
            className={cn(
              "inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
              activeTab === "store"
                ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                : "border-border bg-card text-text-secondary hover:text-foreground"
            )}
          >
            <Crown className="h-4 w-4" />
            <span>Rasmiy Do&apos;kon ({filteredListings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={cn(
              "inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all",
              activeTab === "activity"
                ? "border-foreground bg-foreground text-background shadow-xs"
                : "border-border bg-card text-text-secondary hover:text-foreground"
            )}
          >
            <Coins className="h-4 w-4" />
            <span>Faolligim ({myAuctions.length + orders.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
          </div>
        ) : activeTab === "auctions" ? (
          <div className="space-y-4">
            {filteredAuctions.length === 0 ? (
              <Card className="p-8 text-center">
                <Gavel className="mx-auto h-8 w-8 text-text-secondary/60" />
                <p className="mt-3 font-heading text-sm font-bold text-foreground">
                  Hozircha faol P2P auksionlar yo&apos;q
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  O&apos;zingizdagi qo&apos;shimcha username&apos;larni yuqoridagi slotlardan auksionga chiqarishingiz mumkin.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAuctions.map((auction) => {
                  const displayPrice =
                    auction.currentBidUzs > 0 ? auction.currentBidUzs : auction.startPriceUzs;
                  const isMine = auction.sellerId === currentUserId;
                  return (
                    <Card
                      key={auction.id}
                      onClick={() => {
                        setSelectedAuction(auction);
                        const minBid =
                          auction.currentBidUzs > 0
                            ? auction.currentBidUzs + auction.minIncrementUzs
                            : auction.startPriceUzs;
                        setBidAmountInput(String(minBid));
                      }}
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
                              {auction.currentBidUzs > 0 ? "Joriy stavka" : "Start narxi"}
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
                          {isMine ? "Auksionimni ko'rish" : "Stavka / Sotib olish"}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "store" ? (
          <div className="space-y-4">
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
                      className="min-h-[44px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      Grafik &amp; Olish
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* My Auctions & Won Payments */}
            {myAuctions.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Mening auksionlarim va yutuqlarim
                </h3>
                <div className="space-y-2">
                  {myAuctions.map((auc) => {
                    const isSeller = auc.sellerId === currentUserId;
                    const isWinner = auc.winnerId === currentUserId;
                    return (
                      <Card
                        key={auc.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-extrabold text-foreground">
                              @{auc.username}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {isSeller ? "SOTUVCHI" : isWinner ? "G'OLIB / YETAKCHI" : "STAVKA"}
                            </Badge>
                            <Badge
                              variant={
                                auc.status === "COMPLETED"
                                  ? "success"
                                  : auc.status === "AWAITING_PAYMENT"
                                    ? "warning"
                                    : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {auc.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-text-secondary">
                            Summa:{" "}
                            <strong className="text-foreground">
                              {formatUzs(auc.currentBidUzs > 0 ? auc.currentBidUzs : auc.startPriceUzs)}
                            </strong>
                            {isSeller && auc.status === "COMPLETED" && auc.sellerPayoutUzs
                              ? ` · Sizning daromadingiz: ${formatUzs(auc.sellerPayoutUzs)} (${auc.payoutStatus === "PAID_OUT" ? "To'lab berildi" : "To'lov navbatida"})`
                              : ""}
                          </p>
                        </div>

                        {auc.status === "AWAITING_PAYMENT" && isWinner && (
                          <div className="flex flex-wrap gap-2">
                            {clickConfigured && (
                              <Button
                                size="sm"
                                disabled={auctionBusy}
                                onClick={() => handleAuctionCheckout(auc.id, "PAY_WIN", "CLICK")}
                                className="h-9 rounded-xl bg-cyan-500 text-xs font-bold text-white hover:bg-cyan-400"
                              >
                                Click orqali to&apos;lash
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={auctionBusy}
                              onClick={() => handleAuctionCheckout(auc.id, "PAY_WIN", "ORDER_REQUEST")}
                              className="h-9 rounded-xl text-xs font-bold"
                            >
                              Karta / Admin orqali
                            </Button>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Store/Auction Orders */}
            {orders.length > 0 && (
              <div className="space-y-2.5">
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
                            @{order.username} ·{" "}
                            <span className="text-text-secondary">{order.orderNumber}</span>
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

            {myAuctions.length === 0 && orders.length === 0 && (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Hozircha faol auksionlar, stavkalar yoki buyurtmalar yo&apos;q.
              </Card>
            )}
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

      {/* Modal 1: Store Purchase */}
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
              <p className="mt-2 text-[11px] text-text-secondary">
                To&apos;lovga o&apos;tganda narx 10 daqiqaga qotiriladi. Xariddan so&apos;ng @{buyTarget.username} qo&apos;shimcha slotingizga qo&apos;shiladi va xohlasangiz asosiy manzilga almashtirishingiz yoki P2P auksionda sotishingiz mumkin.
              </p>
            </div>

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
                  onClick={() => handlePurchase("CLICK")}
                  className="min-h-[44px] w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-bold text-white hover:opacity-95"
                >
                  {isPurchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                  <span>Click orqali darhol to&apos;lash ({formatUzs(buyTarget.priceUzs)})</span>
                </Button>
              )}

              {stripeConfigured && (
                <Button
                  type="button"
                  disabled={isPurchasing}
                  onClick={() => handlePurchase("STRIPE")}
                  className="min-h-[44px] w-full gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                >
                  {isPurchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  <span>Karta orqali to&apos;lash (Stripe · ${buyTarget.price})</span>
                </Button>
              )}

              <Button
                type="button"
                variant={clickConfigured || stripeConfigured ? "outline" : "default"}
                disabled={isPurchasing}
                onClick={() => handlePurchase("ORDER_REQUEST")}
                className={cn(
                  "min-h-[44px] w-full gap-2 rounded-xl text-xs font-bold",
                  !clickConfigured && !stripeConfigured && "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                )}
              >
                {isPurchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>Buyurtma yuborish (Admin orqali)</span>
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Modal 2: Seller Lists Extra Handle for P2P Auction */}
      {auctionDraftHandle && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setAuctionDraftHandle(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 border border-border p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="warning" className="text-[10px]">
                  P2P AUKSION OCHISH
                </Badge>
                <h3 className="mt-2 font-mono text-2xl font-extrabold text-foreground">
                  @{auctionDraftHandle.username}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuctionDraftHandle(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAuction} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Boshlang&apos;ich narx (so&apos;m, min 10 000)
                </label>
                <Input
                  type="number"
                  min={10000}
                  step={1000}
                  required
                  value={startPriceUzs}
                  onChange={(e) => setStartPriceUzs(e.target.value)}
                  className="h-11 font-mono text-sm font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Darhol sotib olish narxi — ixtiyoriy (so&apos;m)
                </label>
                <Input
                  type="number"
                  min={10000}
                  step={1000}
                  placeholder="Masalan: 150000"
                  value={buyNowPriceUzs}
                  onChange={(e) => setBuyNowPriceUzs(e.target.value)}
                  className="h-11 font-mono text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Auksion muddati</label>
                <div className="grid grid-cols-3 gap-2">
                  {DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.hours}
                      type="button"
                      onClick={() => setDurationHours(opt.hours)}
                      className={cn(
                        "rounded-xl border px-2 py-2.5 text-[11px] font-bold transition-colors",
                        durationHours === opt.hours
                          ? "border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                          : "border-border text-text-secondary hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Izoh (ixtiyoriy)</label>
                <Input
                  value={sellerNote}
                  onChange={(e) => setSellerNote(e.target.value)}
                  maxLength={240}
                  placeholder="Masalan: Chiroyli brend nomi, @telegram..."
                  className="h-10 text-xs"
                />
              </div>

              <p className="rounded-xl border border-border/70 bg-surface/50 p-3 text-[11px] text-text-secondary">
                Auksion paytida manzilingiz bozorga chiqariladi. Muvaffaqiyatli sotuvdan 10% platforma komissiyasi olinadi, 90% sizga o&apos;tkaziladi.
              </p>

              <Button
                type="submit"
                disabled={creatingAuction}
                className="h-11 w-full gap-2 rounded-xl bg-amber-500 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
              >
                {creatingAuction ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
                <span>Auksionga chiqarish</span>
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Modal 3: Bid / Buy Now on Active P2P Auction */}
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
                  {selectedAuction.currentBidUzs > 0 ? "Eng yuqori stavka" : "Start narxi"}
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
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Oxirgi stavkalar
                </p>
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
              </div>
            )}

            {selectedAuction.sellerId !== currentUserId ? (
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
                    <p className="text-[11px] font-semibold text-text-secondary">
                      Yoki kutmasdan darhol sotib oling:
                    </p>
                    {clickConfigured && (
                      <Button
                        type="button"
                        disabled={auctionBusy}
                        onClick={() => handleAuctionCheckout(selectedAuction.id, "BUY_NOW", "CLICK")}
                        className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-extrabold text-white"
                      >
                        <Zap className="h-4 w-4" />
                        <span>Click orqali darhol olish ({formatUzs(selectedAuction.buyNowPriceUzs)})</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant={clickConfigured ? "outline" : "default"}
                      disabled={auctionBusy}
                      onClick={() => handleAuctionCheckout(selectedAuction.id, "BUY_NOW", "ORDER_REQUEST")}
                      className={cn(
                        "h-11 w-full gap-2 rounded-xl text-xs font-bold",
                        !clickConfigured && "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      )}
                    >
                      <Send className="h-4 w-4" />
                      <span>Buyurtma orqali darhol olish ({formatUzs(selectedAuction.buyNowPriceUzs)})</span>
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-center text-xs font-semibold text-amber-700 dark:text-amber-300">
                Bu sizning auksioningiz — o&apos;zingiz stavka qo&apos;ya olmaysiz.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
