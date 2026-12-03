import React from "react";
import Link from "next/link";
import {
  AtSign,
  Crown,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Lock,
  ShieldCheck,
  Zap,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AuctionUsernameLandingProps {
  username: string;
  price: number;
  priceUzs: number;
  tier: string | null;
  category: string | null;
  notes?: string | null;
  status: "AVAILABLE" | "RESERVED" | "SOLD" | "P2P_AUCTION";
  p2pAuction?: {
    id: string;
    startPriceUzs: number;
    currentBidUzs: number;
    buyNowPriceUzs: number | null;
    bidsCount: number;
    endsAt: string;
  } | null;
}

const TIER_BADGE: Record<string, string> = {
  LEGENDARY:
    "border-amber-400/40 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.25)]",
  VIP: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.2)]",
  RARE: "border-cyan-400/40 bg-cyan-500/15 text-cyan-300",
  SHORT: "border-zinc-500/40 bg-zinc-500/15 text-zinc-200",
};

export function AuctionUsernameLanding({
  username,
  price,
  priceUzs,
  tier,
  category,
  notes,
  status,
  p2pAuction,
}: AuctionUsernameLandingProps) {
  const formattedUzs = `${priceUzs.toLocaleString("ru-RU")} so'm`;
  const tierKey = (tier || "RARE").toUpperCase();
  const isAvailable = status === "AVAILABLE";
  const isP2PAuction = status === "P2P_AUCTION" && Boolean(p2pAuction);
  const isSold = status === "SOLD";

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-zinc-950 text-white">
      {/* Ambient gradient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-0 bg-[radial-gradient(60%_50%_at_50%_15%,rgba(16,185,129,0.16),transparent_65%),radial-gradient(50%_45%_at_80%_75%,rgba(245,158,11,0.12),transparent_60%)]"
      />

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 text-zinc-950 shadow-lg">
            <Sparkles className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="font-heading text-base font-extrabold tracking-tight text-white">
            Bio<span className="text-emerald-400">Space</span>
          </span>
        </Link>

        <Link href="/dashboard/usernames">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-white/15 bg-white/5 text-xs font-bold text-white hover:bg-white/10"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            <span>Auksion do&apos;koni</span>
          </Button>
        </Link>
      </header>

      {/* Main Showcase Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/80 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${
                TIER_BADGE[tierKey] || TIER_BADGE.RARE
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{tierKey} USERNAME</span>
            </span>

            {isP2PAuction ? (
              <Badge className="border-amber-500/35 bg-amber-500/15 px-3 py-1 text-[10px] font-extrabold text-amber-300">
                <Zap className="mr-1 h-3 w-3 fill-current" />
                JONLI P2P AUKSION
              </Badge>
            ) : isAvailable ? (
              <Badge className="border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[10px] font-extrabold text-emerald-300">
                <Zap className="mr-1 h-3 w-3 fill-current" />
                AUKSIONDA / SOTUVDA
              </Badge>
            ) : isSold ? (
              <Badge className="border-zinc-600 bg-zinc-800 px-3 py-1 text-[10px] font-bold text-zinc-300">
                <Lock className="mr-1 h-3 w-3" />
                BAND / SOTILGAN
              </Badge>
            ) : (
              <Badge className="border-amber-500/35 bg-amber-500/15 px-3 py-1 text-[10px] font-bold text-amber-300">
                <Lock className="mr-1 h-3 w-3" />
                ZAHIRALANGAN
              </Badge>
            )}
          </div>

          {/* Handle Display */}
          <div className="mt-6 text-center">
            <h1 className="break-all font-mono text-4xl font-black tracking-tight text-white sm:text-5xl">
              @{username}
            </h1>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-4 py-1.5 font-mono text-xs font-semibold text-zinc-300">
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              <span>biospace.site/{username}</span>
              {category && (
                <>
                  <span className="text-zinc-600">·</span>
                  <span className="text-[10px] font-bold uppercase text-zinc-400">{category}</span>
                </>
              )}
            </div>
            {notes && (
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-zinc-400">
                {notes}
              </p>
            )}
          </div>

          {/* Price Box */}
          <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-zinc-950/60 to-amber-500/[0.06] p-5">
            {isP2PAuction && p2pAuction ? (
              <div className="space-y-2.5">
                <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {p2pAuction.currentBidUzs > 0 ? "Hozirgi eng yuqori stavka" : "Boshlang'ich narx"}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-300">
                      {p2pAuction.bidsCount} ta stavka · Muddati:{" "}
                      {new Date(p2pAuction.endsAt).toLocaleString("uz-UZ")}
                    </p>
                  </div>
                  <div className="text-center sm:text-right">
                    <p className="font-heading text-2xl font-black tabular-nums leading-none text-white sm:text-3xl">
                      {(p2pAuction.currentBidUzs > 0
                        ? p2pAuction.currentBidUzs
                        : p2pAuction.startPriceUzs
                      ).toLocaleString("ru-RU")}{" "}
                      so&apos;m
                    </p>
                    {p2pAuction.buyNowPriceUzs && (
                      <p className="mt-1 font-mono text-xs font-bold text-amber-300">
                        Darhol olish: {p2pAuction.buyNowPriceUzs.toLocaleString("ru-RU")} so&apos;m
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {isAvailable ? "Auksion / Sotuv narxi" : "Qiymati"}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Bir martalik to&apos;lov — umrbod shaxsiy egalik
                  </p>
                </div>
                <div className="text-center sm:text-right">
                  <p className="font-heading text-3xl font-black tabular-nums leading-none text-white">
                    ${price}
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold tabular-nums text-emerald-400">
                    {formattedUzs}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Perks */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 text-xs text-zinc-300 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Rasmiy hisobingizga biriktiriladi</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <AtSign className="h-4 w-4 shrink-0 text-amber-400" />
              <span>Qisqa va esda qolarli manzil</span>
            </div>
          </div>

          {/* Actions — strictly inside biospace.site */}
          <div className="mt-6 flex flex-col gap-3">
            {isP2PAuction && p2pAuction ? (
              <Link href={`/dashboard/usernames?auction=${encodeURIComponent(p2pAuction.id)}`}>
                <Button className="h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-sm font-black text-zinc-950 shadow-xl transition-transform hover:scale-[1.01] hover:from-amber-300 hover:to-orange-400">
                  <span>@{username} auksionida qatnashish / olish</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : isAvailable ? (
              <Link href={`/dashboard/usernames?buy=${encodeURIComponent(username)}`}>
                <Button className="h-12 w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-sm font-black text-zinc-950 shadow-xl transition-transform hover:scale-[1.01] hover:from-emerald-300 hover:to-teal-400">
                  <span>@{username} manzilini sotib olish (${price})</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href="/dashboard/usernames">
                <Button className="h-12 w-full rounded-2xl bg-white text-sm font-extrabold text-zinc-950 hover:bg-zinc-200">
                  <span>Boshqa auksion niklarni ko&apos;rish</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}

            <Link
              href="/dashboard/usernames"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              Noyob Username Do&apos;koniga o&apos;tish
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
