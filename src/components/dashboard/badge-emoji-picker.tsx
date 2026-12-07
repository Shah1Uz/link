"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { TelegramEmojiRenderer } from "@/components/shared/telegram-emoji-renderer";
import {
  BADGE_EMOJI_CATEGORIES,
  FEATURED_TELEGRAM_EMOJI_PACKS,
  extractFirstValidEmoji,
  parseTelegramPackName,
  type FeaturedTelegramEmojiPack,
  type TelegramEmojiFormat,
} from "@/lib/badge-emoji";
import {
  Crown,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Smile,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface TelegramPackItem {
  fileId: string;
  fileUniqueId: string;
  format: TelegramEmojiFormat;
  token: string;
  emoji: string;
}

interface TelegramPackState {
  name: string;
  title: string;
  totalCount: number;
  packTotalCount: number;
  hasMore: boolean;
  items: TelegramPackItem[];
}

interface BadgeEmojiPickerProps {
  displayName: string;
  username: string;
  badgeEmoji: string | null;
  verified: boolean;
  vipBadge: boolean;
  canUse: boolean;
  onChange: (nextEmoji: string | null) => void;
}

const PAGE_SIZE = 48;

export function BadgeEmojiPicker({
  displayName,
  username,
  badgeEmoji,
  verified,
  vipBadge,
  canUse,
  onChange,
}: BadgeEmojiPickerProps) {
  const [sourceTab, setSourceTab] = useState<"telegram" | "unicode">("telegram");

  // Standard Unicode catalog state
  const [activeCategory, setActiveCategory] = useState(BADGE_EMOJI_CATEGORIES[0].id);
  const [customInput, setCustomInput] = useState("");

  // Telegram pack browser state
  const [tgConfigured, setTgConfigured] = useState<boolean | null>(null);
  const [featuredPacks, setFeaturedPacks] = useState<FeaturedTelegramEmojiPack[]>(
    FEATURED_TELEGRAM_EMOJI_PACKS
  );
  const [packUrlInput, setPackUrlInput] = useState("");
  const [activePackName, setActivePackName] = useState(
    FEATURED_TELEGRAM_EMOJI_PACKS[0].shortName
  );
  const [packSearchEmoji, setPackSearchEmoji] = useState("");
  const [packData, setPackData] = useState<TelegramPackState | null>(null);
  const [isLoadingPack, setIsLoadingPack] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);

  const currentCategory =
    BADGE_EMOJI_CATEGORIES.find((cat) => cat.id === activeCategory) ||
    BADGE_EMOJI_CATEGORIES[0];

  const previewName = displayName.trim() || `@${username || "creator"}`;
  const hasAnyBadge = Boolean(badgeEmoji || vipBadge || verified);

  const loadTelegramPack = useCallback(
    async (
      packNameOrUrl: string,
      opts?: { offset?: number; append?: boolean; query?: string }
    ) => {
      const parsed = parseTelegramPackName(packNameOrUrl);
      if (!parsed) {
        setPackError(
          "Noto'g'ri link. Misol: https://t.me/addemoji/RestrictedEmoji"
        );
        return;
      }

      const offset = opts?.offset ?? 0;
      const append = Boolean(opts?.append);
      const q = opts?.query ?? "";

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingPack(true);
        setPackError(null);
      }

      try {
        const params = new URLSearchParams({
          name: parsed,
          offset: String(offset),
          limit: String(PAGE_SIZE),
        });
        if (q.trim()) params.set("q", q.trim());

        const res = await fetch(`/api/telegram/emoji/pack?${params.toString()}`);
        const json = await res.json().catch(() => ({}));

        if (!res.ok) {
          if (json?.code === "TELEGRAM_BOT_TOKEN_MISSING") {
            setTgConfigured(false);
            setPackData(null);
            return;
          }
          throw new Error(json?.error || "Packni yuklab bo'lmadi");
        }

        setActivePackName(json.name || parsed);
        setPackData((prev) => {
          if (append && prev && prev.name === json.name) {
            const seen = new Set(prev.items.map((i) => i.fileId));
            const merged = [
              ...prev.items,
              ...(json.items as TelegramPackItem[]).filter(
                (i) => !seen.has(i.fileId)
              ),
            ];
            return {
              name: json.name,
              title: json.title,
              totalCount: json.totalCount,
              packTotalCount: json.packTotalCount ?? json.totalCount,
              hasMore: Boolean(json.hasMore),
              items: merged,
            };
          }
          return {
            name: json.name,
            title: json.title,
            totalCount: json.totalCount,
            packTotalCount: json.packTotalCount ?? json.totalCount,
            hasMore: Boolean(json.hasMore),
            items: json.items || [],
          };
        });
      } catch (err: any) {
        setPackError(err?.message || "Telegram packni yuklashda xatolik");
      } finally {
        setIsLoadingPack(false);
        setIsLoadingMore(false);
      }
    },
    []
  );

  const checkTelegramStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/emoji/status", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      const configured = Boolean(json?.configured);
      setTgConfigured(configured);
      if (Array.isArray(json?.featuredPacks) && json.featuredPacks.length > 0) {
        setFeaturedPacks(json.featuredPacks);
      }
      if (configured && canUse) {
        const initialPack =
          json?.featuredPacks?.[0]?.shortName ||
          FEATURED_TELEGRAM_EMOJI_PACKS[0].shortName;
        loadTelegramPack(initialPack, { offset: 0, append: false });
      }
    } catch {
      setTgConfigured(false);
    }
  }, [canUse, loadTelegramPack]);

  useEffect(() => {
    checkTelegramStatus();
  }, [checkTelegramStatus]);

  const handleSelectEmoji = (tokenOrEmoji: string | null) => {
    if (!canUse) {
      toast.info("Emoji status faqat PRO yoki Verified foydalanuvchilar uchun!");
      return;
    }
    onChange(tokenOrEmoji);
  };

  const handleCustomUnicodeApply = () => {
    if (!canUse) {
      toast.info("Emoji status faqat PRO yoki Verified foydalanuvchilar uchun!");
      return;
    }
    const trimmed = customInput.trim();
    if (!trimmed) {
      onChange(null);
      return;
    }
    const extracted = extractFirstValidEmoji(trimmed);
    if (!extracted) {
      toast.error("Iltimos, klaviaturadan bitta haqiqiy emoji kiriting (masalan 🔥, 👑, 🇺🇿)");
      return;
    }
    onChange(extracted);
    setCustomInput("");
    toast.success(`Emoji status o'rnatildi: ${extracted}`);
  };

  const handleLoadCustomPack = () => {
    const raw = packUrlInput.trim();
    if (!raw) {
      toast.error("Telegram emoji pack linkini kiriting (t.me/addemoji/...)");
      return;
    }
    setPackSearchEmoji("");
    loadTelegramPack(raw, { offset: 0, append: false });
  };

  const handlePackSearchSubmit = () => {
    loadTelegramPack(activePackName, {
      offset: 0,
      append: false,
      query: packSearchEmoji,
    });
  };

  return (
    <div className="p-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[13px] font-bold text-foreground">
              Telegram Status Emoji (Verified badge o&apos;rniga)
            </h4>
            {canUse ? (
              <Badge variant="verified" className="text-[9px]">
                PRO / VERIFIED
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1 text-[9px]">
                <Lock className="h-2.5 w-2.5" />
                PRO FEATURE
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
            Telegram Premium kabi ismingiz yonidagi verified belgi o&apos;rniga haqiqiy Telegram animatsiyali status emojisi (`.tgs` / `.webm`) yoki oddiy emoji qo&apos;ying.
          </p>
        </div>

        {canUse && badgeEmoji && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSelectEmoji(null)}
            className="h-8 gap-1.5 rounded-full px-3 text-[11px] font-bold"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Standart badgega qaytarish</span>
          </Button>
        )}
      </div>

      {/* Live Preview Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/50 px-4 py-3">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            Jonli ko&apos;rinish
          </span>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="truncate font-heading text-base font-extrabold tracking-tight text-foreground">
              {previewName}
            </span>
            {hasAnyBadge ? (
              <VerifiedBadge
                variant={vipBadge ? "vip" : "blue"}
                emoji={canUse ? badgeEmoji : null}
                size="md"
              />
            ) : (
              <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                Badge o&apos;chirilgan
              </span>
            )}
          </div>
        </div>

        {canUse && badgeEmoji ? (
          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-background px-2.5 py-1">
            <VerifiedBadge
              variant={vipBadge ? "vip" : "blue"}
              emoji={badgeEmoji}
              size="sm"
            />
            <span className="text-[11px] font-bold text-foreground">Tanlangan</span>
            <button
              type="button"
              onClick={() => handleSelectEmoji(null)}
              aria-label="Emojini olib tashlash"
              className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-3 py-1 text-[11px] font-semibold text-text-secondary">
            <VerifiedBadge variant={vipBadge ? "vip" : "blue"} size="xs" />
            <span>{vipBadge ? "VIP Gold badge" : "Standart Verified"}</span>
          </div>
        )}
      </div>

      {/* Locked State Banner for Free / Non-Verified Users */}
      {!canUse ? (
        <div className="mt-4 rounded-2xl border border-border/80 bg-surface/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#254f1a] text-[#d2e823]">
                <Crown className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground">
                  PRO yoki Verified foydalanuvchilar uchun ochiq
                </p>
                <p className="text-[11px] text-text-secondary">
                  PRO tarifga o&apos;tib Telegramning animatsiyali status emojilari (`t.me/addemoji/...`) va istalgan emojilarni ismingiz yoniga qo&apos;ying.
                </p>
              </div>
            </div>
            <Link href="/dashboard/upgrade">
              <Button
                type="button"
                size="sm"
                className="gap-1.5 rounded-full text-xs font-bold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>PRO ga o&apos;tish</span>
              </Button>
            </Link>
          </div>

          <div className="pointer-events-none mt-3 grid grid-cols-8 gap-1.5 opacity-55 sm:grid-cols-12">
            {BADGE_EMOJI_CATEGORIES[0].emojis.slice(0, 12).map((em) => (
              <div
                key={em}
                className="flex h-9 items-center justify-center rounded-xl border border-border/60 bg-background text-lg"
              >
                {em}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Source Mode Tabs: Telegram Animated Status vs Standard Unicode */}
          <div className="inline-flex rounded-full border border-border/80 bg-surface/60 p-1">
            <button
              type="button"
              onClick={() => setSourceTab("telegram")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                sourceTab === "telegram"
                  ? "bg-[#229ED9] text-white shadow-xs"
                  : "text-text-secondary hover:text-foreground"
              }`}
            >
              <Send className="h-3 w-3" />
              <span>Telegram Status</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                  sourceTab === "telegram"
                    ? "bg-white/20 text-white"
                    : "bg-[#229ED9]/15 text-[#229ED9]"
                }`}
              >
                LIVE
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("unicode")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                sourceTab === "unicode"
                  ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                  : "text-text-secondary hover:text-foreground"
              }`}
            >
              <Smile className="h-3 w-3" />
              <span>Oddiy Emojilar</span>
            </button>
          </div>

          {/* TAB 1: REAL TELEGRAM ANIMATED STATUS EMOJI PACKS */}
          {sourceTab === "telegram" ? (
            tgConfigured === false ? (
              <div className="rounded-2xl border border-[#229ED9]/30 bg-[#229ED9]/[0.06] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#229ED9] text-white shadow-sm">
                      <Send className="h-4 w-4" />
                    </span>
                    <div className="space-y-1">
                      <h5 className="text-xs font-extrabold text-foreground">
                        Telegram Bot Tokenni ulang (15 soniya, bepul)
                      </h5>
                      <p className="text-[11px] leading-relaxed text-text-secondary">
                        Haqiqiy Telegram animatsiyali status emojilari (`.tgs` / `.webm`) va istalgan{" "}
                        <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[10px]">
                          t.me/addemoji/...
                        </code>{" "}
                        packlarini yuklash uchun:
                      </p>
                      <ol className="list-decimal space-y-1 pl-4 pt-1 text-[11px] text-foreground/90">
                        <li>
                          Telegramda <strong>@BotFather</strong> ga kiring va{" "}
                          <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[10px]">
                            /newbot
                          </code>{" "}
                          orqali bepul bot yarating.
                        </li>
                        <li>
                          Berilgan tokenni loyihadagi{" "}
                          <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[10px]">
                            .env
                          </code>{" "}
                          (va server env) fayliga{" "}
                          <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[10px]">
                            TELEGRAM_BOT_TOKEN=...
                          </code>{" "}
                          qilib qo&apos;shing va serverni qayta ishga tushiring.
                        </li>
                        <li>
                          Shundan so&apos;ng barcha Telegram status emojilari va{" "}
                          <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[10px]">
                            t.me/addemoji/...
                          </code>{" "}
                          packlari avtomatik ochiladi.
                        </li>
                      </ol>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={checkTelegramStatus}
                    className="h-8 gap-1.5 rounded-full text-[11px] font-bold"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Qayta tekshirish</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Paste ANY Telegram Emoji Pack URL */}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
                    <Input
                      type="text"
                      value={packUrlInput}
                      onChange={(e) => setPackUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleLoadCustomPack();
                        }
                      }}
                      placeholder="Telegram pack linki: https://t.me/addemoji/RestrictedEmoji"
                      className="h-10 rounded-xl pl-9 pr-9 text-xs"
                    />
                    {packUrlInput && (
                      <button
                        type="button"
                        onClick={() => setPackUrlInput("")}
                        aria-label="Tozalash"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleLoadCustomPack}
                    disabled={isLoadingPack}
                    className="h-10 shrink-0 gap-1.5 rounded-xl px-4 text-xs font-bold"
                  >
                    {isLoadingPack ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Packni yuklash</span>
                  </Button>
                </div>

                {/* Featured Official Telegram Packs */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {featuredPacks.map((pack) => {
                    const isActive =
                      activePackName.toLowerCase() === pack.shortName.toLowerCase();
                    return (
                      <button
                        key={pack.shortName}
                        type="button"
                        onClick={() => {
                          setPackSearchEmoji("");
                          setPackUrlInput("");
                          loadTelegramPack(pack.shortName, {
                            offset: 0,
                            append: false,
                          });
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                          isActive
                            ? "border-[#229ED9] bg-[#229ED9] text-white"
                            : "border-border/80 bg-surface/50 text-text-secondary hover:border-border hover:text-foreground"
                        }`}
                      >
                        <span className="text-sm leading-none">{pack.badge}</span>
                        <span>{pack.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Pack Header + Filter */}
                {packData && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface/40 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground">
                        {packData.title}
                      </p>
                      <p className="text-[10px] text-text-secondary">
                        t.me/addemoji/{packData.name} · {packData.totalCount} ta emoji
                      </p>
                    </div>
                    {packData.packTotalCount > 24 && (
                      <div className="flex items-center gap-1.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-text-secondary" />
                          <Input
                            type="text"
                            value={packSearchEmoji}
                            onChange={(e) => setPackSearchEmoji(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handlePackSearchSubmit();
                              }
                            }}
                            placeholder="Emoji bo'yicha (🔥)"
                            className="h-8 w-36 rounded-lg pl-7 pr-2 text-[11px]"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handlePackSearchSubmit}
                          className="h-8 rounded-lg px-2.5 text-[11px] font-bold"
                        >
                          Topish
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {packError && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
                    {packError}
                  </div>
                )}

                {/* Animated Telegram Emoji Grid */}
                {isLoadingPack || tgConfigured === null ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/70 bg-surface/30 py-10">
                    <Loader2 className="h-5 w-5 animate-spin text-[#229ED9]" />
                    <span className="text-xs font-semibold text-text-secondary">
                      Telegram animatsiyali emojilari yuklanmoqda...
                    </span>
                  </div>
                ) : packData && packData.items.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid max-h-[296px] grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8 md:grid-cols-10">
                      {/* Reset to standard verified badge tile */}
                      <button
                        type="button"
                        onClick={() => handleSelectEmoji(null)}
                        title="Standart Verified Badge"
                        className={`flex h-11 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                          !badgeEmoji
                            ? "border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/25"
                            : "border-border/70 bg-background hover:border-border hover:bg-surface/60"
                        }`}
                      >
                        <VerifiedBadge
                          variant={vipBadge ? "vip" : "blue"}
                          size="sm"
                        />
                      </button>

                      {packData.items.map((item) => {
                        const isSelected = badgeEmoji === item.token;
                        return (
                          <button
                            key={item.fileUniqueId || item.fileId}
                            type="button"
                            onClick={() => {
                              handleSelectEmoji(item.token);
                              toast.success("Telegram status emoji o'rnatildi!");
                            }}
                            title={`Telegram status: ${item.emoji}`}
                            className={`flex h-11 items-center justify-center rounded-xl border p-1.5 transition-all hover:scale-105 active:scale-95 ${
                              isSelected
                                ? "border-[#229ED9] bg-[#229ED9]/15 shadow-xs ring-2 ring-[#229ED9]/30"
                                : "border-border/70 bg-background hover:border-[#229ED9]/50 hover:bg-surface/60"
                            }`}
                          >
                            <TelegramEmojiRenderer
                              fileId={item.fileId}
                              format={item.format}
                              fallbackEmoji={item.emoji}
                              className="h-7 w-7"
                              title={item.emoji}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {packData.hasMore && (
                      <div className="flex justify-center">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isLoadingMore}
                          onClick={() =>
                            loadTelegramPack(packData.name, {
                              offset: packData.items.length,
                              append: true,
                              query: packSearchEmoji,
                            })
                          }
                          className="h-8 gap-1.5 rounded-full px-4 text-[11px] font-bold"
                        >
                          {isLoadingMore && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                          <span>
                            Yana yuklash ({packData.items.length} /{" "}
                            {packData.totalCount})
                          </span>
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  !packError && (
                    <div className="rounded-2xl border border-dashed border-border/80 bg-surface/30 py-8 text-center text-xs text-text-secondary">
                      Bu packda mos emoji topilmadi. Boshqa{" "}
                      <code className="font-mono text-[11px]">t.me/addemoji/...</code>{" "}
                      linkini sinab ko&apos;ring.
                    </div>
                  )
                )}
              </div>
            )
          ) : (
            /* TAB 2: STANDARD UNICODE EMOJI CATALOG */
            <div className="space-y-3.5">
              {/* Custom Keyboard Emoji Input */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCustomUnicodeApply();
                      }
                    }}
                    placeholder="Klaviaturadan istalgan emoji kiriting (masalan: 🦅, 🇺🇿, 🎧)..."
                    className="h-10 rounded-xl pr-10 text-xs"
                  />
                  {customInput && (
                    <button
                      type="button"
                      onClick={() => setCustomInput("")}
                      aria-label="Tozalash"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCustomUnicodeApply}
                  className="h-10 shrink-0 rounded-xl px-4 text-xs font-bold"
                >
                  Qo&apos;llash
                </Button>
              </div>

              {/* Category Tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {BADGE_EMOJI_CATEGORIES.map((cat) => {
                  const isActive = cat.id === currentCategory.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                        isActive
                          ? "border-[#254f1a] bg-[#254f1a] text-[#d2e823] dark:border-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                          : "border-border/80 bg-surface/50 text-text-secondary hover:border-border hover:text-foreground"
                      }`}
                    >
                      <span className="text-sm leading-none">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Emoji Grid */}
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-12">
                <button
                  type="button"
                  onClick={() => handleSelectEmoji(null)}
                  title="Standart Verified Badge"
                  className={`flex h-10 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                    !badgeEmoji
                      ? "border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/25"
                      : "border-border/70 bg-background hover:border-border hover:bg-surface/60"
                  }`}
                >
                  <VerifiedBadge variant={vipBadge ? "vip" : "blue"} size="sm" />
                </button>

                {currentCategory.emojis.map((em) => {
                  const isSelected = badgeEmoji === em;
                  return (
                    <button
                      key={`${currentCategory.id}-${em}`}
                      type="button"
                      onClick={() => handleSelectEmoji(em)}
                      title={`Emoji status: ${em}`}
                      className={`flex h-10 items-center justify-center rounded-xl border text-xl leading-none transition-all hover:scale-105 active:scale-95 ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-500/15 shadow-xs ring-2 ring-emerald-500/25"
                          : "border-border/70 bg-background hover:border-border hover:bg-surface/60"
                      }`}
                    >
                      {em}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
