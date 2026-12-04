"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { QrCode, X, Zap, Loader2, ShieldCheck, Heart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getPublicCardSerial,
  parseCardBadges,
  resolveCardAppearance,
  type CardPatternId,
} from "@/lib/creator-card-shared";

export interface PublicCreatorCardProfile {
  id: string;
  username: string;
  displayName?: string | null;
  cardEnabled?: boolean;
  cardBalanceUzs?: number;
  cardTotalDonatedUzs?: number;
  cardShowBalance?: boolean;
  cardPreset?: string | null;
  cardBgColor?: string | null;
  cardBgSecondary?: string | null;
  cardTextColor?: string | null;
  cardPattern?: string | null;
  cardBadgesJson?: string | null;
  cardBadges?: string[];
  cardCurrencyMode?: string | null;
}

interface PublicCreatorCardProps {
  profile: PublicCreatorCardProfile;
  usdUzsRate?: number;
  inPreview?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

function renderPatternSvg(pattern: CardPatternId) {
  if (pattern === "none") return null;

  const glyphs: Record<Exclude<CardPatternId, "none">, string> = {
    butterfly: `<path d="M12 12c-2-4-7-5-7-1 0 2 2 3 4 3-2 1-3 3-1 5 2 1 4-1 4-4 0 3 2 5 4 4 2-2 1-4-1-5 2 0 4-1 4-3 0-4-5-3-7 1z" fill="currentColor"/>`,
    diamond: `<path d="M12 3l8 7-8 11-8-11 8-7z" fill="currentColor"/>`,
    crown: `<path d="M3 17h18l-2-10-4.5 4L12 5l-2.5 6L5 7l-2 10z" fill="currentColor"/>`,
    star: `<path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" fill="currentColor"/>`,
    sparkle: `<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" fill="currentColor"/>`,
  };

  const inner = glyphs[pattern];
  if (!inner) return null;

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 24 24' fill='none' color='rgba(255,255,255,0.08)'><g transform='rotate(-14 12 12)'>${inner}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function PublicCreatorCard({
  profile,
  usdUzsRate = 12800,
  inPreview = false,
  className,
}: PublicCreatorCardProps) {
  const [balanceUzs, setBalanceUzs] = useState<number>(profile.cardBalanceUzs ?? 0);
  const [modalOpen, setModalOpen] = useState(false);
  const [amountInput, setAmountInput] = useState("25000");
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    setBalanceUzs(profile.cardBalanceUzs ?? 0);
  }, [profile.cardBalanceUzs]);

  // Handle Click checkout return (?donate_tx=...) & QR deep-link (?donate=1) on live bio page
  useEffect(() => {
    if (inPreview || typeof window === "undefined" || !profile.username) return;
    const params = new URLSearchParams(window.location.search);
    const donateTx = params.get("donate_tx");
    const openDonate = params.get("donate");

    if (donateTx) {
      fetch(`/api/card/donate?click_tx=${encodeURIComponent(donateTx)}`)
        .then((r) => r.json())
        .then(async (resData) => {
          if (resData?.paid) {
            toast.success("Rahmat! Donatingiz muvaffaqiyatli yuborildi!");
            const fresh = await fetch(
              `/api/card/donate?username=${encodeURIComponent(profile.username)}`,
              { cache: "no-store" }
            ).then((r) => r.json());
            if (typeof fresh?.cardBalanceUzs === "number") {
              setBalanceUzs(fresh.cardBalanceUzs);
            }
          } else {
            toast.info("Click to'lovi tasdiqlanishi kutilmoqda...");
          }
          window.history.replaceState({}, "", `/${profile.username}`);
        })
        .catch(() => {});
    } else if (openDonate === "1") {
      setModalOpen(true);
    }
  }, [inPreview, profile.username]);

  // Generate QR code pointing to direct donate page URL when modal opens
  useEffect(() => {
    if (!modalOpen || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    if (profile.username) {
      const donateUrl = `${window.location.origin}/${encodeURIComponent(profile.username)}?donate=1`;
      QRCode.toDataURL(donateUrl, {
        width: 180,
        margin: 1,
        color: { dark: "#09090b", light: "#ffffff" },
      })
        .then((url) => setQrDataUrl(url))
        .catch(() => {});
    }

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, profile.username]);

  const badges = useMemo(() => {
    if (Array.isArray(profile.cardBadges)) return profile.cardBadges.slice(0, 3);
    return parseCardBadges(profile.cardBadgesJson);
  }, [profile.cardBadges, profile.cardBadgesJson]);

  const appearance = useMemo(
    () =>
      resolveCardAppearance({
        cardPreset: profile.cardPreset,
        cardBgColor: profile.cardBgColor,
        cardBgSecondary: profile.cardBgSecondary,
        cardTextColor: profile.cardTextColor,
      }),
    [profile.cardPreset, profile.cardBgColor, profile.cardBgSecondary, profile.cardTextColor]
  );

  const patternBg = useMemo(() => {
    const pattern = (profile.cardPattern || "none") as CardPatternId;
    return renderPatternSvg(pattern);
  }, [profile.cardPattern]);

  const serialCode = useMemo(() => getPublicCardSerial(profile.id), [profile.id]);

  // Show BIO displayName at bottom; fallback to username if displayName is empty
  const holderName =
    (profile.displayName || "").trim() ||
    (profile.username || "").trim() ||
    "CREATOR";
  const showBalance = profile.cardShowBalance !== false;
  const formattedUzs = balanceUzs.toLocaleString("ru-RU");
  const usdApprox = (balanceUzs / Math.max(1000, usdUzsRate)).toFixed(2);
  const showUsdSub = (profile.cardCurrencyMode || "UZS_USD") === "UZS_USD";

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inPreview) {
      toast.info("Bu ko'rinish preview rejimi — haqiqiy sahifada Click to'lovi ishlaydi");
      return;
    }

    const numericAmount = Math.round(Number(amountInput));
    if (!Number.isFinite(numericAmount) || numericAmount < 5000) {
      toast.error("Minimal donat summasi 5 000 so'm");
      return;
    }

    setIsPaying(true);
    try {
      const res = await fetch("/api/card/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: profile.username,
          amountUzs: numericAmount,
          donorName: donorName.trim() || null,
          message: message.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Click to'lovini boshlab bo'lmadi");

      if (json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }
      throw new Error("Click manzili olinmadi");
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <>
      <div className={cn("w-full", badges.length > 0 ? "pt-6" : "pt-0", className)}>
        <div
          role="button"
          tabIndex={0}
          onClick={() => setModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setModalOpen(true);
            }
          }}
          aria-label={`${holderName} donat kartasi`}
          className="group relative w-full cursor-pointer select-none rounded-[22px] p-5 text-left shadow-[0_22px_50px_-24px_rgba(0,0,0,0.75)] transition-transform duration-300 ease-out hover:-translate-y-0.5 active:scale-[0.99] sm:p-6"
          style={{
            background: appearance.bgGradient,
            color: appearance.textColor,
            border: `1px solid ${appearance.borderColor}`,
          }}
        >
          {/* Optional Subtle Background Pattern Watermark */}
          {patternBg && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]"
              style={{
                backgroundImage: patternBg,
                backgroundSize: "54px 54px",
              }}
            />
          )}

          {/* Soft inner matte glass highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] bg-gradient-to-br from-white/[0.12] via-transparent to-black/[0.22]"
          />

          {/* Optional Top Floating Collectible Badges */}
          {badges.length > 0 && (
            <div className="pointer-events-none absolute -top-7 left-1/2 z-20 flex -translate-x-1/2 items-end gap-1.5">
              {badges.map((emoji, idx) => (
                <span
                  key={`${emoji}-${idx}`}
                  className={cn(
                    "inline-flex items-center justify-center drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-110",
                    badges.length === 3 && idx === 1
                      ? "-translate-y-1 text-4xl sm:text-5xl"
                      : "text-3xl sm:text-4xl"
                  )}
                >
                  {emoji}
                </span>
              ))}
            </div>
          )}

          {/* Vertical non-sensitive card serial along right edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 right-2.5 top-3.5 flex items-center justify-center font-mono text-[8.5px] font-semibold tracking-[0.14em] opacity-40 [writing-mode:vertical-rl]"
          >
            {serialCode}
          </span>

          {/* Card Interior Content */}
          <div className="relative z-10 flex min-h-[126px] flex-col justify-between pr-4 sm:min-h-[138px]">
            {/* Middle Balance + Right QR Action Button */}
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                {showBalance ? (
                  <>
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center self-center text-sky-300 drop-shadow-xs"
                      >
                        💎
                      </span>
                      <span className="font-heading text-[26px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[32px]">
                        {formattedUzs}
                      </span>
                      <span
                        className="text-base font-bold uppercase tracking-tight sm:text-xl"
                        style={{ color: appearance.mutedColor }}
                      >
                        SO&apos;M
                      </span>
                    </div>
                    {showUsdSub && (
                      <p
                        className="pl-6 font-mono text-xs font-semibold tabular-nums sm:text-sm"
                        style={{ color: appearance.mutedColor }}
                      >
                        ${usdApprox}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-emerald-300" />
                    <span className="font-heading text-lg font-extrabold tracking-tight">
                      DONATE CARD
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setModalOpen(true);
                }}
                aria-label="Donat yuborish va QR kod"
                className="flex h-11 w-14 shrink-0 items-center justify-center rounded-2xl shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 active:scale-95 sm:h-12 sm:w-16"
                style={{
                  backgroundColor: appearance.qrBg,
                  color: appearance.qrColor,
                }}
              >
                <QrCode className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
              </button>
            </div>

            {/* Bottom-Left BIO Display Name (never @username) */}
            <div className="mt-6 flex items-center justify-between gap-2">
              <p className="truncate font-heading text-xs font-bold uppercase tracking-[0.08em] opacity-90 sm:text-[13px]">
                {holderName}
              </p>
              <span
                className="text-[10px] font-semibold tracking-wide opacity-0 transition-opacity duration-200 group-hover:opacity-80"
                style={{ color: appearance.mutedColor }}
              >
                Donat yuborish →
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Click Donate + QR Modal (Portaled to document.body above sticky headers) */}
      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[85dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border border-zinc-200/80 bg-white p-5 pb-6 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-50"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    <Heart className="h-3 w-3 fill-current" />
                    Donat yuborish
                  </span>
                  <h3 className="mt-2 font-heading text-xl font-extrabold uppercase tracking-tight">
                    {holderName}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Uzcard va Humo kartalari orqali Click bilan bir zumda qo&apos;llab-quvvatlang
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalOpen(false);
                  }}
                  className="relative z-20 flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-zinc-100 text-zinc-600 transition-colors hover:bg-zinc-200 active:scale-95 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Yopish"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

            {qrDataUrl && (
              <div className="flex items-center gap-3.5 rounded-2xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <img
                  src={qrDataUrl}
                  alt={`${holderName} QR`}
                  className="h-20 w-20 shrink-0 rounded-xl border border-zinc-200 bg-white p-1"
                />
                <div className="space-y-1 text-xs">
                  <p className="font-bold">Telefondan skanerlang</p>
                  <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                    Kamerani qaratsangiz ushbu donat sahifasi darhol ochiladi. Karta raqami maxfiy saqlanadi.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleDonateSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Donat summasi (so&apos;m)</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmountInput(String(amt))}
                      className={cn(
                        "rounded-xl border px-2 py-2 font-mono text-[11px] font-bold transition-colors",
                        Number(amountInput) === amt
                          ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-zinc-200 bg-transparent text-zinc-600 hover:border-zinc-300 dark:border-white/10 dark:text-zinc-300"
                      )}
                    >
                      {(amt / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={5000}
                  max={50000000}
                  step={1000}
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-transparent px-3 font-mono text-sm font-bold focus:border-emerald-500 focus:outline-none dark:border-white/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Ismingiz (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="Masalan: Aziz"
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-transparent px-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Tilak / Xabar (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Omad! Ijodingiz zo'r"
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-transparent px-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPaying}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 text-xs font-extrabold text-white shadow-lg transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {isPaying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                <span>
                  Click orqali donat qilish ({Math.round(Number(amountInput || 0)).toLocaleString("ru-RU")} so&apos;m)
                </span>
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Xavfsiz Click to&apos;lovi · Muallif karta raqamlari sir saqlanadi</span>
              </p>
            </form>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
