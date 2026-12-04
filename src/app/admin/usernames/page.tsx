"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  AtSign,
  Crown,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Star,
  Trash2,
  Loader2,
  ExternalLink,
  Gavel,
  Activity,
  RefreshCw,
} from "lucide-react";
import { AdminHeader } from "@/components/layout/admin-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ChangeBadge, type PublicMarketSummary } from "@/components/marketplace/username-exchange-chart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ListingItem {
  id: string;
  username: string;
  price: number;
  priceUzs: number | null;
  livePrice?: number;
  livePriceUzs?: number;
  change24hPct?: number;
  demandImpactPct?: number;
  tier: string;
  category: string;
  status: string;
  isFeatured: boolean;
  notes: string | null;
  ownerId: string | null;
  purchasedAt: string | null;
  owner?: {
    id: string;
    email: string;
    name: string | null;
    profile?: { username: string } | null;
  } | null;
}

interface OrderItem {
  id: string;
  orderNumber: string;
  username: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  buyerNote: string | null;
  adminNote: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    profile?: { username: string } | null;
  };
}

const TIER_STYLES: Record<string, string> = {
  LEGENDARY: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300",
  VIP: "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  RARE: "border-cyan-500/40 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
  SHORT: "border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
};

interface AdminAuctionItem {
  id: string;
  username: string;
  startPriceUzs: number;
  buyNowPriceUzs: number | null;
  currentBidUzs: number;
  status: string;
  payoutStatus: string;
  sellerPayoutUzs: number | null;
  platformFeeUzs: number | null;
  endsAt: string;
  seller: { id: string; email: string; name: string | null; profile?: { username: string } | null };
  winner?: { id: string; email: string; name: string | null; profile?: { username: string } | null } | null;
  _count?: { bids: number };
}

export default function AdminUsernamesPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [p2pAuctions, setP2PAuctions] = useState<AdminAuctionItem[]>([]);
  const [metrics, setMetrics] = useState({
    totalListings: 0,
    availableCount: 0,
    soldCount: 0,
    pendingOrdersCount: 0,
    activeAuctionsCount: 0,
    pendingPayoutsCount: 0,
    totalRevenueUsd: 0,
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"orders" | "auctions" | "listings">("orders");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add / Upsert Username form
  const [newUsername, setNewUsername] = useState("");
  const [newPrice, setNewPrice] = useState("25");
  const [newPriceUzs, setNewPriceUzs] = useState("");
  const [newTier, setNewTier] = useState("VIP");
  const [newCategory, setNewCategory] = useState("BRAND");
  const [newStatus, setNewStatus] = useState("AVAILABLE");
  const [newFeatured, setNewFeatured] = useState(false);
  const [newNotes, setNewNotes] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Direct assign form
  const [assignUsername, setAssignUsername] = useState("");
  const [assignEmail, setAssignEmail] = useState("");
  const [assignPrice, setAssignPrice] = useState("15");
  const [isAssigning, setIsAssigning] = useState(false);

  // Hybrid Exchange Controls
  const [market, setMarket] = useState<PublicMarketSummary | null>(null);
  const [exDynamic, setExDynamic] = useState(true);
  const [exMode, setExMode] = useState("HYBRID");
  const [exBaseRateUzs, setExBaseRateUzs] = useState("12800");
  const [exSensitivity, setExSensitivity] = useState("1.0");
  const [isSavingExchange, setIsSavingExchange] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/usernames");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setListings(data.listings || []);
      setOrders(data.orders || []);
      setP2PAuctions(data.p2pAuctions || []);
      if (data.metrics) setMetrics(data.metrics);
      if (data.market) {
        setMarket(data.market);
        if (data.market.config) {
          setExDynamic(Boolean(data.market.config.dynamicPricing));
          setExMode(data.market.config.mode || "HYBRID");
          setExBaseRateUzs(String(data.market.config.baseRateUzs || 12800));
          setExSensitivity(String(data.market.config.sensitivity ?? 1.0));
        }
      }
    } catch {
      toast.error("Username do'koni ma'lumotlarini yuklab bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (clean.length < 2) {
      toast.error("Kamida 2 ta belgi kiriting");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE",
          username: clean,
          price: Number(newPrice || 0),
          priceUzs: newPriceUzs ? Number(newPriceUzs) : undefined,
          tier: newTier,
          category: newCategory,
          status: newStatus,
          isFeatured: newFeatured,
          notes: newNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Saqlashda xatolik");

      toast.success(`"@${clean}" do'konga qo'shildi / yangilandi`);
      setNewUsername("");
      setNewNotes("");
      setNewPriceUzs("");
      await loadData();
      setTab("listings");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDirectAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = assignUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (clean.length < 2 || !assignEmail.trim()) {
      toast.error("Username va foydalanuvchi emailini kiriting");
      return;
    }

    setIsAssigning(true);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ASSIGN",
          username: clean,
          targetEmail: assignEmail.trim(),
          price: Number(assignPrice || 0),
          tier: clean.length <= 2 ? "LEGENDARY" : "VIP",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Biriktirishda xatolik");

      toast.success(`"@${clean}" muvaffaqiyatli biriktirildi!`);
      setAssignUsername("");
      setAssignEmail("");
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsAssigning(false);
    }
  };

  const handleOrderDecision = async (orderId: string, decision: "APPROVE" | "REJECT") => {
    setBusyId(orderId);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, decision }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Buyurtma yangilanmadi");

      toast.success(
        decision === "APPROVE"
          ? "Buyurtma tasdiqlandi va username foydalanuvchiga biriktirildi!"
          : "Buyurtma rad etildi"
      );
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (item: ListingItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isFeatured: !item.isFeatured }),
      });
      if (!res.ok) throw new Error("Yangilanmadi");
      await loadData();
    } catch {
      toast.error("Xatolik yuz berdi");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (item: ListingItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/usernames?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("O'chirilmadi");
      toast.success(`"@${item.username}" o'chirildi`);
      await loadData();
    } catch {
      toast.error("O'chirishda xatolik");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminAuctionAction = async (
    auctionId: string,
    auctionAction: "MARK_PAID_OUT" | "MODERATE_CANCEL"
  ) => {
    setBusyId(auctionId);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auctionId, auctionAction }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xatolik");
      toast.success(
        auctionAction === "MARK_PAID_OUT"
          ? "Sotuvchiga payout to'lab berilgan deb belgilandi!"
          : "Auksion bekor qilindi"
      );
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveExchangeConfig = async (forceRefresh = false) => {
    setIsSavingExchange(true);
    try {
      const res = await fetch("/api/admin/usernames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: forceRefresh ? "REFRESH_MARKET" : "UPDATE_EXCHANGE_CONFIG",
          dynamicPricing: exDynamic,
          mode: exMode,
          baseRateUzs: Number(exBaseRateUzs || 12800),
          sensitivity: Number(exSensitivity || 1.0),
          forceRefresh,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xatolik");
      if (json.market) setMarket(json.market);
      toast.success(
        forceRefresh ? "TON/USD va CBU kursi yangilandi!" : "Gibrid birja sozlamalari saqlandi!"
      );
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Saqlab bo'lmadi");
    } finally {
      setIsSavingExchange(false);
    }
  };

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter(
      (l) =>
        !q ||
        l.username.includes(q) ||
        l.tier.toLowerCase().includes(q) ||
        l.owner?.email?.toLowerCase().includes(q)
    );
  }, [listings, search]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        !q ||
        o.username.includes(q) ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.user.email.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const filteredAuctions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return p2pAuctions.filter(
      (a) =>
        !q ||
        a.username.includes(q) ||
        a.seller.email.toLowerCase().includes(q) ||
        a.winner?.email?.toLowerCase().includes(q)
    );
  }, [p2pAuctions, search]);

  return (
    <div>
      <AdminHeader
        title="Noyob Username Do'koni"
        description="Telegram Fragment uslubidagi qisqa va brend manzillarni narxlash, kiritish va buyurtmalarni tasdiqlash."
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Sotuvdagi manzillar
            </p>
            <p className="mt-1.5 font-heading text-2xl font-extrabold tabular-nums text-foreground">
              {metrics.availableCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Sotilganlar
            </p>
            <p className="mt-1.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {metrics.soldCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Kutilayotgan buyurtma
            </p>
            <p className="mt-1.5 font-heading text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
              {metrics.pendingOrdersCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Jami tushum
            </p>
            <p className="mt-1.5 font-heading text-2xl font-extrabold tabular-nums text-foreground">
              ${metrics.totalRevenueUsd.toFixed(0)}
            </p>
          </Card>
        </div>

        {/* Hybrid Exchange Controls */}
        <Card className="border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.05] via-card to-card p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <Activity className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground">
                  Gibrid Birja (TON/USD + Talab Dinamik Narxlash)
                </h2>
                <p className="text-[11px] text-text-secondary">
                  {market
                    ? `TON: $${market.tonUsd.toFixed(2)} (${market.tonChange24hPct >= 0 ? "+" : ""}${market.tonChange24hPct.toFixed(1)}%) · USD/UZS: ${market.usdUzsRate.toLocaleString("ru-RU")} so'm · Manba: ${market.source}`
                    : "Bozor ma'lumotlari yuklanmoqda..."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-background px-3 py-1.5">
                <span className="text-xs font-semibold text-foreground">Dinamik narx</span>
                <Switch checked={exDynamic} onCheckedChange={setExDynamic} />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSavingExchange}
                onClick={() => handleSaveExchangeConfig(true)}
                className="h-9 gap-1.5 rounded-xl text-xs font-bold"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isSavingExchange && "animate-spin")} />
                <span>Kursni yangilash</span>
              </Button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs">Birja rejimi</Label>
              <select
                value={exMode}
                onChange={(e) => setExMode(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="HYBRID">HYBRID (TON + Talab)</option>
                <option value="CRYPTO_ONLY">CRYPTO_ONLY (TON + UZS)</option>
                <option value="DEMAND_ONLY">DEMAND_ONLY (Faqat talab)</option>
                <option value="FIXED">FIXED (Qat&apos;iy narx)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Zaxira USD/UZS kursi</Label>
              <Input
                type="number"
                min={9000}
                max={30000}
                step={50}
                value={exBaseRateUzs}
                onChange={(e) => setExBaseRateUzs(e.target.value)}
                className="h-10 font-mono text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Tebranish koeffitsienti</Label>
              <select
                value={exSensitivity}
                onChange={(e) => setExSensitivity(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="0.5">0.5x (Yumshoq)</option>
                <option value="1">1.0x (Standart)</option>
                <option value="1.5">1.5x (Faol)</option>
                <option value="2">2.0x (Yuqori)</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                disabled={isSavingExchange}
                onClick={() => handleSaveExchangeConfig(false)}
                className="h-10 w-full rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
              >
                {isSavingExchange ? <Loader2 className="h-4 w-4 animate-spin" /> : "Birjani saqlash"}
              </Button>
            </div>
          </div>
        </Card>

        {/* Forms Grid: Add Rare Username + Direct Assign */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <Plus className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground">
                  Yangi noyob username qo&apos;shish / narx belgilash
                </h2>
                <p className="text-[11px] text-text-secondary">
                  2–3 harfli (@uz, @ai) yoki brend nomlar uchun narx kiriting (avtomatik qoidalarni ham ustidan yozadi).
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateOrUpdate} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Username (@ siz)</Label>
                <Input
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                  placeholder="uz, ai, 777, vip..."
                  className="h-10 font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Narx (USD $)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="h-10 font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Narx (UZS so&apos;m, ixtiyoriy)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  value={newPriceUzs}
                  onChange={(e) => setNewPriceUzs(e.target.value)}
                  placeholder="Avto hisoblanadi"
                  className="h-10 font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Daraja (Tier)</Label>
                <select
                  value={newTier}
                  onChange={(e) => setNewTier(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
                >
                  <option value="LEGENDARY">LEGENDARY (Eng noyob)</option>
                  <option value="VIP">VIP</option>
                  <option value="RARE">RARE</option>
                  <option value="SHORT">SHORT (Qisqa)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Toifa (Category)</Label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
                >
                  <option value="SHORT">SHORT (2–3 belgi)</option>
                  <option value="REPEATING">REPEATING (777, aaa)</option>
                  <option value="NUMERIC">NUMERIC (007, 100)</option>
                  <option value="BRAND">BRAND / VIP so&apos;z</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Holat</Label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
                >
                  <option value="AVAILABLE">AVAILABLE (Sotuvda)</option>
                  <option value="RESERVED">RESERVED (Zahiralangan)</option>
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Izoh (ixtiyoriy)</Label>
                <Input
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Masalan: Milliy brend manzil"
                  className="h-10 text-xs"
                />
              </div>

              <div className="flex items-end gap-2">
                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={newFeatured}
                    onChange={(e) => setNewFeatured(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Top</span>
                </label>
                <Button type="submit" disabled={isCreating} className="h-10 flex-1 rounded-xl text-xs font-bold">
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Saqlash"}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Crown className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground">
                  To&apos;g&apos;ridan-to&apos;g&apos;ri biriktirish
                </h2>
                <p className="text-[11px] text-text-secondary">
                  Mijozga admin orqali darhol noyob username berish.
                </p>
              </div>
            </div>

            <form onSubmit={handleDirectAssign} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Username</Label>
                <Input
                  value={assignUsername}
                  onChange={(e) => setAssignUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                  placeholder="uz"
                  className="h-10 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Foydalanuvchi Emaili</Label>
                <Input
                  type="email"
                  value={assignEmail}
                  onChange={(e) => setAssignEmail(e.target.value)}
                  placeholder="user@gmail.com"
                  className="h-10 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Qayd qilingan narx ($)</Label>
                <Input
                  type="number"
                  min="0"
                  value={assignPrice}
                  onChange={(e) => setAssignPrice(e.target.value)}
                  className="h-10 font-mono text-xs tabular-nums"
                />
              </div>
              <Button type="submit" disabled={isAssigning} className="h-10 w-full rounded-xl text-xs font-bold">
                {isAssigning ? <Loader2 className="h-4 w-4 animate-spin" /> : "Foydalanuvchiga biriktirish"}
              </Button>
            </form>
          </Card>
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-border bg-surface/50 p-1">
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all",
                tab === "orders"
                  ? "bg-emerald-500 text-zinc-950 shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Buyurtmalar ({orders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("auctions")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all",
                tab === "auctions"
                  ? "bg-amber-500 text-zinc-950 shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              )}
            >
              <Gavel className="h-3.5 w-3.5" />
              <span>
                P2P Auksion ({p2pAuctions.length}
                {metrics.pendingPayoutsCount > 0 ? ` · ${metrics.pendingPayoutsCount} payout` : ""})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab("listings")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all",
                tab === "listings"
                  ? "bg-emerald-500 text-zinc-950 shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              )}
            >
              <AtSign className="h-3.5 w-3.5" />
              <span>Katalog ({listings.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Username yoki email qidirish..."
              className="h-10 pl-9 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
          </div>
        ) : tab === "orders" ? (
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Hozircha buyurtmalar yo&apos;q.
              </Card>
            ) : (
              filteredOrders.map((order) => (
                <Card key={order.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-foreground">
                        @{order.username}
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {order.orderNumber}
                      </Badge>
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
                        {order.status}
                      </Badge>
                      <span className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        ${order.amount}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary">
                      Xaridor: <strong className="text-foreground">{order.user.name || "User"}</strong> ({order.user.email})
                      {order.user.profile?.username ? ` · Hozirgi: @${order.user.profile.username}` : ""}
                    </p>
                    {order.buyerNote && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        Aloqa/Izoh: {order.buyerNote}
                      </p>
                    )}
                  </div>

                  {order.status === "PENDING" && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === order.id}
                        onClick={() => handleOrderDecision(order.id, "APPROVE")}
                        className="h-9 gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Tasdiqlash</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === order.id}
                        onClick={() => handleOrderDecision(order.id, "REJECT")}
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
        ) : tab === "auctions" ? (
          <div className="space-y-3">
            {filteredAuctions.length === 0 ? (
              <Card className="p-8 text-center text-xs text-text-secondary">
                Hozircha foydalanuvchilar qo&apos;ygan P2P auksionlar yo&apos;q.
              </Card>
            ) : (
              filteredAuctions.map((auc) => (
                <Card key={auc.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-foreground">
                        @{auc.username}
                      </span>
                      <Badge
                        variant={
                          auc.status === "COMPLETED"
                            ? "success"
                            : auc.status === "ACTIVE"
                              ? "warning"
                              : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {auc.status}
                      </Badge>
                      {auc.status === "COMPLETED" && (
                        <Badge
                          variant={auc.payoutStatus === "PAID_OUT" ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {auc.payoutStatus === "PAID_OUT" ? "PAYOUT BERILDI" : "PAYOUT KUTILMOQDA"}
                        </Badge>
                      )}
                      <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                        {(auc.currentBidUzs > 0 ? auc.currentBidUzs : auc.startPriceUzs).toLocaleString("ru-RU")} so&apos;m
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary">
                      Sotuvchi: <strong className="text-foreground">{auc.seller.email}</strong>
                      {auc.winner ? ` · Xaridor: ${auc.winner.email}` : ` · ${auc._count?.bids ?? 0} ta stavka`}
                    </p>
                    {auc.status === "COMPLETED" && auc.sellerPayoutUzs !== null && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        Sotuvchi ulushi: {auc.sellerPayoutUzs.toLocaleString("ru-RU")} so&apos;m ·
                        Komissiya: {(auc.platformFeeUzs || 0).toLocaleString("ru-RU")} so&apos;m
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {auc.status === "COMPLETED" && auc.payoutStatus === "PENDING_PAYOUT" && (
                      <Button
                        size="sm"
                        disabled={busyId === auc.id}
                        onClick={() => handleAdminAuctionAction(auc.id, "MARK_PAID_OUT")}
                        className="h-9 gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Payout berildi</span>
                      </Button>
                    )}
                    {(auc.status === "ACTIVE" || auc.status === "AWAITING_PAYMENT") && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === auc.id}
                        onClick={() => handleAdminAuctionAction(auc.id, "MODERATE_CANCEL")}
                        className="h-9 gap-1.5 rounded-xl border-rose-500/30 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Bekor qilish</span>
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between gap-3 p-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-mono text-base font-extrabold text-foreground">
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
                      <div className="flex items-center gap-1.5 text-[11px] text-text-secondary">
                        <Link
                          href={`/${item.username}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-emerald-500 hover:underline"
                        >
                          <span>biospace.site/{item.username}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </Link>
                        <span>· {item.category}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(item)}
                      disabled={busyId === item.id}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
                        item.isFeatured
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-500"
                          : "border-border text-text-secondary hover:text-foreground"
                      )}
                      title="Top sifatida belgilash"
                    >
                      <Star className={cn("h-3.5 w-3.5", item.isFeatured && "fill-current")} />
                    </button>
                  </div>

                  {item.notes && (
                    <p className="line-clamp-1 text-[11px] text-text-secondary">{item.notes}</p>
                  )}

                  {item.status === "SOLD" && item.owner && (
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Egasi: {item.owner.email}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-border/70 pt-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-heading text-base font-extrabold tabular-nums text-foreground">
                        ${item.livePrice ?? item.price}
                      </span>
                      {item.livePrice !== undefined && item.livePrice !== item.price && (
                        <span className="font-mono text-[11px] text-text-secondary line-through">
                          ${item.price}
                        </span>
                      )}
                      <ChangeBadge pct={item.change24hPct} compact />
                    </div>
                    <span className="text-[11px] tabular-nums text-text-secondary">
                      {(((item.livePriceUzs ?? item.priceUzs ?? item.price * 12800)) / 1000).toFixed(0)}k so&apos;m
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={
                        item.status === "AVAILABLE"
                          ? "success"
                          : item.status === "SOLD"
                            ? "secondary"
                            : "warning"
                      }
                      className="text-[9px]"
                    >
                      {item.status}
                    </Badge>
                    {item.status !== "SOLD" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item)}
                        disabled={busyId === item.id}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                        title="O'chirish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
