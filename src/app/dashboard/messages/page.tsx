"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import {
  ArrowLeft,
  BarChart2,
  Ban,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  Inbox,
  Loader2,
  Lock,
  Mail,
  Megaphone,
  MoreHorizontal,
  MousePointerClick,
  Pencil,
  Share,
  Sparkles,
  Trash2,
  Wand2,
  Zap,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useDashboard } from "@/context/dashboard-context";
import { isPremiumTier } from "@/lib/utils";
import {
  LINK_RULE_COUNTRIES,
  LINK_RULE_LANGUAGES,
  LINK_RULE_PLATFORMS,
  MESSAGE_ME_ANIMATION_OPTIONS,
  MESSAGE_ME_PRIORITIZE_OPTIONS,
  MESSAGE_ME_TITLE_SUGGESTIONS,
  getMessageMeAnimationLabel,
  getMessageMePrioritizeLabel,
  type LinkRule,
  type MessageMeAnimation,
  type MessageMeDisplay,
  type MessageMePrioritize,
} from "@/lib/message-me";
import { MessageMeRuleModal } from "@/components/dashboard/message-me-rule-modal";
import { MessageMePromoModal } from "@/components/dashboard/message-me-promo-modal";
import { toast } from "sonner";

type MainTab = "details" | "powerups" | "insights";
type PowerUpSubView = null | "animate" | "prioritize" | "rules";

interface InboxMessage {
  id: string;
  senderName: string | null;
  senderContact: string | null;
  content: string;
  isRead: boolean;
  country: string | null;
  device: string | null;
  referrer: string | null;
  createdAt: string;
}

interface InsightsData {
  clicks: {
    total: { lifetime: number; last7Days: number };
    onProfile: { lifetime: number; last7Days: number };
    shortLink: { lifetime: number; last7Days: number };
  };
  dailyActivity: Array<{ label: string; profile: number; shortLink: number }>;
  topReferrers: Array<{ source: string; clicks: number }>;
  topLocations: Array<{ code: string; clicks: number; rate: number }>;
  devices: { mobile: number; desktop: number; tablet: number };
  subscribers: {
    lastMessageAt: string | null;
    totalSubscribers: number;
    messagesReceived: number;
    conversionCtr: number;
  };
}

const SAMPLE_ACTIVITY = [
  { label: "Jan 15", profile: 5, shortLink: 3 },
  { label: "Jan 16", profile: 8, shortLink: 6 },
  { label: "Jan 17", profile: 4, shortLink: 2 },
  { label: "Jan 18", profile: 10, shortLink: 8 },
  { label: "Jan 19", profile: 12, shortLink: 8 },
  { label: "Jan 20", profile: 7, shortLink: 4 },
  { label: "Jan 21", profile: 4, shortLink: 4 },
];

const SAMPLE_LOCATIONS = [
  { code: "US", label: "United States", rate: 22, clicks: 678 },
  { code: "AU", label: "Australia", rate: 18, clicks: 432 },
  { code: "SE", label: "Sweden", rate: 15, clicks: 325 },
  { code: "MX", label: "Mexico", rate: 12, clicks: 265 },
  { code: "IS", label: "Iceland", rate: 11, clicks: 128 },
];

async function compressSquareThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const size = 480;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/webp", 0.84);
        URL.revokeObjectURL(url);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

function AnimationTileArtwork({ id }: { id: MessageMeAnimation }) {
  if (id === "none") {
    return <Ban className="h-9 w-9 text-zinc-400" strokeWidth={2.2} />;
  }
  if (id === "wiggle") {
    return (
      <div className="relative flex items-center justify-center">
        <span className="h-9 w-9 -rotate-12 rounded-xl bg-zinc-300" />
        <span className="absolute -left-2 top-1 text-[10px] font-black text-zinc-400">
          ((
        </span>
        <span className="absolute -right-2 bottom-1 text-[10px] font-black text-zinc-400">
          ))
        </span>
      </div>
    );
  }
  if (id === "pop") {
    return (
      <div className="relative flex items-center justify-center">
        <span className="h-9 w-9 rounded-xl bg-zinc-300" />
        <span className="absolute -left-2.5 text-[10px] font-black text-zinc-400">
          ≡
        </span>
        <span className="absolute -right-2.5 text-[10px] font-black text-zinc-400">
          ≡
        </span>
      </div>
    );
  }
  if (id === "electricity") {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-dashed border-zinc-400 p-1">
        <span className="h-full w-full rounded-lg bg-zinc-300" />
      </div>
    );
  }
  if (id === "glitch") {
    return (
      <div className="relative flex h-9 w-9 flex-col justify-between overflow-hidden rounded-xl">
        <span className="h-[44%] w-full translate-x-0.5 rounded-t-xl bg-zinc-300" />
        <span className="h-[44%] w-full -translate-x-0.5 rounded-b-xl bg-zinc-300" />
      </div>
    );
  }
  if (id === "scramble") {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-300 text-[11px] font-black text-white">
        &amp;#%
      </div>
    );
  }
  if (id === "orbit") {
    return (
      <div className="relative flex h-10 w-10 items-center justify-center">
        <span className="absolute inset-0 rounded-xl border border-zinc-300" />
        <span className="h-7 w-7 rounded-lg bg-zinc-300" />
      </div>
    );
  }
  if (id === "emoji") {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-300 text-sm text-white">
        ♥
      </div>
    );
  }
  // shimmer
  return (
    <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-zinc-300">
      <span className="h-14 w-2 rotate-12 bg-white/90" />
    </div>
  );
}

export default function MessageMeStudioPage() {
  const { L } = useI18n();
  const router = useRouter();
  const { profile, subscriptionTier, updateProfile } = useDashboard();
  const isPro = isPremiumTier(subscriptionTier);

  const [activeTab, setActiveTab] = useState<MainTab>("details");
  const [powerUpSubView, setPowerUpSubView] = useState<PowerUpSubView>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [showPromoPreview, setShowPromoPreview] = useState(false);
  const [showOptimizeTip, setShowOptimizeTip] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [enabled, setEnabled] = useState(Boolean(profile?.messageMeEnabled));
  const [title, setTitle] = useState(profile?.messageMeTitle || "Message me");
  const [subtitle, setSubtitle] = useState(
    profile?.messageMeSubtitle || "Let's chat!"
  );
  const [display, setDisplay] = useState<MessageMeDisplay>(
    profile?.messageMeDisplay === "featured" ? "featured" : "classic"
  );
  const [thumbnail, setThumbnail] = useState<string | null>(
    profile?.messageMeThumbnail || null
  );
  const [animation, setAnimation] = useState<MessageMeAnimation>(
    (profile?.messageMeAnimation as MessageMeAnimation) || "none"
  );
  const [prioritize, setPrioritize] = useState<MessageMePrioritize>(
    (profile?.messageMePrioritize as MessageMePrioritize) || "none"
  );
  const [redirectUrl, setRedirectUrl] = useState(
    profile?.messageMeRedirectUrl || ""
  );
  const [rules, setRules] = useState<LinkRule[]>([]);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [insights, setInsights] = useState<InsightsData | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const titleSuggestionIdxRef = useRef(0);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/message-me", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.config) {
        setEnabled(Boolean(json.config.enabled));
        setTitle(json.config.title || "Message me");
        setSubtitle(json.config.subtitle || "Let's chat!");
        setDisplay(json.config.display === "featured" ? "featured" : "classic");
        setThumbnail(json.config.thumbnail || null);
        setAnimation(json.config.animation || "none");
        setPrioritize(json.config.prioritize || "none");
        setRedirectUrl(json.config.redirectUrl || "");
        setRules(Array.isArray(json.config.rules) ? json.config.rules : []);
      }
      setMessages(Array.isArray(json.messages) ? json.messages : []);
      setUnreadCount(Number(json.unreadCount || 0));
      if (json.insights) setInsights(json.insights);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const persistUpdate = useCallback(
    async (
      payload: Record<string, any>,
      opts?: { silent?: boolean; delay?: number }
    ) => {
      const run = async () => {
        try {
          const res = await fetch("/api/message-me", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            toast.error(json.error || "Could not save changes");
            return false;
          }
          if (json.config) {
            updateProfile({
              messageMeEnabled: json.config.enabled,
              messageMeTitle: json.config.title,
              messageMeSubtitle: json.config.subtitle,
              messageMeDisplay: json.config.display,
              messageMeThumbnail: json.config.thumbnail,
              messageMeAnimation: json.config.animation,
              messageMePrioritize: json.config.prioritize,
              messageMeRedirectUrl: json.config.redirectUrl,
              messageMeRulesJson: JSON.stringify(json.config.rules || []),
              messageMePromoCompleted: json.config.promoCompleted,
            });
          }
          if (!opts?.silent) toast.success("Saved");
          return true;
        } catch {
          toast.error("Network error while saving");
          return false;
        }
      };

      if (opts?.delay && opts.delay > 0) {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(run, opts.delay);
        return true;
      }
      return run();
    },
    [updateProfile]
  );

  const shortLinkUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${profile?.username || "creator"}?message=1`
      : `https://biospace.site/${profile?.username || "creator"}?message=1`;

  const handleCopyShortLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shortLinkUrl);
      toast.success("Message link copied!");
    }
  };

  const handleCycleTitleSuggestion = () => {
    titleSuggestionIdxRef.current =
      (titleSuggestionIdxRef.current + 1) % MESSAGE_ME_TITLE_SUGGESTIONS.length;
    const nextTitle =
      MESSAGE_ME_TITLE_SUGGESTIONS[titleSuggestionIdxRef.current];
    setTitle(nextTitle);
    updateProfile({ messageMeTitle: nextTitle });
    persistUpdate({ title: nextTitle }, { silent: true });
  };

  const handleThumbnailUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    const toastId = toast.loading("Uploading thumbnail...");
    try {
      const compressed = await compressSquareThumbnail(file);
      setThumbnail(compressed);
      updateProfile({ messageMeThumbnail: compressed });
      const ok = await persistUpdate({ thumbnail: compressed }, { silent: true });
      if (ok) toast.success("Thumbnail updated", { id: toastId });
      else toast.dismiss(toastId);
    } catch {
      toast.error("Failed to process image", { id: toastId });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveRule = async (newRule: LinkRule) => {
    const nextRules = [...rules, newRule];
    const ok = await persistUpdate({ rules: nextRules }, { silent: true });
    if (ok) {
      setRules(nextRules);
      toast.success("Link rule added!");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    const nextRules = rules.filter((r) => r.id !== ruleId);
    setRules(nextRules);
    await persistUpdate({ rules: nextRules }, { silent: true });
    toast.success("Rule removed");
  };

  const handleToggleMessageRead = async (msg: InboxMessage) => {
    const nextRead = !msg.isRead;
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, isRead: nextRead } : m))
    );
    setUnreadCount((prev) => Math.max(0, prev + (nextRead ? -1 : 1)));
    await fetch(`/api/message-me/messages/${msg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: nextRead }),
    }).catch(() => {});
  };

  const handleDeleteMessage = async (msg: InboxMessage) => {
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    if (!msg.isRead) setUnreadCount((prev) => Math.max(0, prev - 1));
    await fetch(`/api/message-me/messages/${msg.id}`, {
      method: "DELETE",
    }).catch(() => {});
    toast.success("Message deleted");
  };

  const handleBack = () => {
    if (activeTab === "powerups" && powerUpSubView) {
      setPowerUpSubView(null);
      return;
    }
    router.push("/dashboard/links");
  };

  const breadcrumbSubLabel =
    powerUpSubView === "animate"
      ? "Animate"
      : powerUpSubView === "prioritize"
        ? "Prioritize"
        : powerUpSubView === "rules"
          ? "Rules"
          : null;

  const formatRuleSummary = (rule: LinkRule) => {
    const labelMap =
      rule.conditionType === "platform"
        ? LINK_RULE_PLATFORMS
        : rule.conditionType === "location"
          ? LINK_RULE_COUNTRIES
          : LINK_RULE_LANGUAGES;
    const vals = rule.values
      .map((v) => labelMap.find((x) => x.id === v)?.label || v)
      .join(", ");
    const condLabel =
      rule.conditionType === "platform"
        ? "Platform"
        : rule.conditionType === "location"
          ? "Location"
          : "Language";
    const opLabel = rule.operator === "is" ? "is" : "is not";
    const actLabel =
      rule.action === "hide"
        ? "Hide link"
        : `Title → "${rule.alternativeTitle}"`;
    return `If ${condLabel} ${opLabel} ${vals} · Then ${actLabel}`;
  };

  const totalLifetimeClicks = insights?.clicks.total.lifetime ?? 0;
  const chartData =
    isPro && insights?.dailyActivity?.length
      ? insights.dailyActivity
      : SAMPLE_ACTIVITY;
  const maxChartVal = Math.max(
    1,
    ...chartData.map((d) => d.profile + d.shortLink)
  );
  const locationRows =
    isPro && insights?.topLocations?.length
      ? insights.topLocations.map((loc) => ({
          code: loc.code,
          label:
            LINK_RULE_COUNTRIES.find((c) => c.id === loc.code)?.label ||
            loc.code,
          rate: loc.rate,
          clicks: loc.clicks,
        }))
      : SAMPLE_LOCATIONS;
  const deviceStats =
    isPro &&
    insights &&
    insights.devices.mobile +
      insights.devices.desktop +
      insights.devices.tablet >
      0
      ? insights.devices
      : { mobile: 85, desktop: 14, tablet: 1 };

  return (
    <div className="min-h-screen bg-[#f8f8f6] text-zinc-950 dark:bg-[#0d1018] dark:text-zinc-50">
      <div className="mx-auto w-full max-w-[740px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Navigation Bar matching Linktree screenshots */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-900 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate font-heading text-xl font-black tracking-[-0.025em] sm:text-[22px]">
                {title || L("Menga yozing", "Написать мне", "Message me")}
              </h1>
              {breadcrumbSubLabel && (
                <>
                  <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="truncate font-heading text-xl font-black tracking-[-0.025em] sm:text-[22px]">
                    {breadcrumbSubLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Share & More actions */}
          <div className="relative flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShortLink}
              title="Copy Message me short link"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-800 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              <Share className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-label="More options"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-800 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-12 z-30 w-56 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowPromoPreview(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Preview promo modal</span>
                </button>
                <a
                  href={`/${profile?.username || ""}?message=1`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setShowMoreMenu(false)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open on live profile</span>
                </a>
                {thumbnail && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setThumbnail(null);
                      updateProfile({ messageMeThumbnail: null });
                      persistUpdate({ thumbnail: null }, { silent: true });
                      toast.success("Thumbnail cleared");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove thumbnail</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3-Tab Segmented Control (hidden when drilled into a Power-ups sub-view) */}
        {!breadcrumbSubLabel && (
          <div className="mt-5 grid grid-cols-3 rounded-full bg-zinc-200/70 p-1 dark:bg-white/[0.08]">
            {(
              [
                { id: "details", label: L("Tafsilotlar", "Детали", "Details"), icon: Mail },
                { id: "powerups", label: L("Kengaytmalar", "Возможности", "Power-ups"), icon: Sparkles },
                { id: "insights", label: L("Statistika", "Статистика", "Insights"), icon: BarChart2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPowerUpSubView(null);
                  }}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition-all ${
                    isActive
                      ? "border border-zinc-900/15 bg-white text-zinc-950 shadow-xs dark:border-white/20 dark:bg-zinc-900 dark:text-white"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="mt-10 flex flex-col items-center justify-center gap-2 py-16 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-xs font-semibold">
              {L("Xabarlar yuklanmoqda...", "Загрузка сообщений...", "Loading Message me...")}
            </span>
          </div>
        ) : (
          <div className="mt-6">
            {/* ===================================================== */}
            {/* TAB 1: DETAILS                                        */}
            {/* ===================================================== */}
            {activeTab === "details" && (
              <div className="space-y-7">
                {/* Active Toggle Strip */}
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 shadow-2xs dark:border-white/10 dark:bg-zinc-900/80">
                  <div>
                    <p className="text-[14px] font-extrabold">
                      Show &ldquo;Message me&rdquo; on your BioSpace
                    </p>
                    <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      Let visitors send direct messages straight to your inbox.
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(val) => {
                      setEnabled(val);
                      updateProfile({
                        messageMeEnabled: val,
                        ...(val ? { messageMePromoCompleted: true } : {}),
                      });
                      persistUpdate({ enabled: val }, { silent: true });
                      toast.success(
                        val
                          ? '"Message me" is now live on your profile!'
                          : '"Message me" hidden from your profile'
                      );
                    }}
                  />
                </div>

                {/* Info Section */}
                <section className="space-y-3">
                  <h2 className="font-heading text-[18px] font-black tracking-tight">
                    Info
                  </h2>
                  <div className="relative">
                    <input
                      type="text"
                      value={title}
                      maxLength={80}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTitle(val);
                        updateProfile({ messageMeTitle: val });
                        persistUpdate({ title: val }, { silent: true, delay: 450 });
                      }}
                      placeholder="Message me"
                      className="h-13 w-full rounded-2xl border border-zinc-200/90 bg-white pl-4 pr-12 text-[15px] font-medium outline-none transition-colors focus:border-zinc-900 dark:border-white/15 dark:bg-zinc-900 dark:focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={handleCycleTitleSuggestion}
                      title="Suggest title"
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <Wand2 className="h-4 w-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={subtitle}
                    maxLength={120}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSubtitle(val);
                      updateProfile({ messageMeSubtitle: val });
                      persistUpdate({ subtitle: val }, { silent: true, delay: 450 });
                    }}
                    placeholder="Let's chat! (Welcome prompt)"
                    className="h-11 w-full rounded-2xl border border-zinc-200/80 bg-white/80 px-4 text-[13px] font-medium text-zinc-700 outline-none transition-colors focus:border-zinc-900 dark:border-white/10 dark:bg-zinc-900/60 dark:text-zinc-200"
                  />
                </section>

                <div className="h-px bg-zinc-200/80 dark:bg-white/10" />

                {/* Display Section (Classic vs Featured) */}
                <section className="space-y-3">
                  <div>
                    <h2 className="font-heading text-[18px] font-black tracking-tight">
                      Display
                    </h2>
                    <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
                      How you display your content
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {/* Classic Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setDisplay("classic");
                        updateProfile({ messageMeDisplay: "classic" });
                        persistUpdate({ display: "classic" }, { silent: true });
                      }}
                      className={`flex flex-col items-center justify-between rounded-[22px] border-2 bg-white px-4 py-6 transition-all dark:bg-zinc-900 ${
                        display === "classic"
                          ? "border-zinc-950 shadow-xs dark:border-white"
                          : "border-zinc-200/80 hover:border-zinc-300 dark:border-white/10"
                      }`}
                    >
                      <div className="flex h-20 w-full items-center justify-center">
                        <div className="flex h-10 w-36 items-center gap-2.5 rounded-xl border-2 border-zinc-300 bg-zinc-50 px-2 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800">
                          <span className="h-6 w-6 shrink-0 overflow-hidden rounded-md bg-amber-300/70">
                            {(thumbnail || profile?.avatarUrl) && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumbnail || profile?.avatarUrl || ""}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            )}
                          </span>
                          <span className="h-1.5 w-14 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                        </div>
                      </div>
                      <span
                        className={`mt-3 text-[13px] ${
                          display === "classic"
                            ? "font-extrabold text-zinc-950 dark:text-white"
                            : "font-semibold text-zinc-500"
                        }`}
                      >
                        Classic
                      </span>
                    </button>

                    {/* Featured Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setDisplay("featured");
                        updateProfile({ messageMeDisplay: "featured" });
                        persistUpdate({ display: "featured" }, { silent: true });
                      }}
                      className={`flex flex-col items-center justify-between rounded-[22px] border-2 bg-white px-4 py-6 transition-all dark:bg-zinc-900 ${
                        display === "featured"
                          ? "border-zinc-950 shadow-xs dark:border-white"
                          : "border-zinc-200/80 hover:border-zinc-300 dark:border-white/10"
                      }`}
                    >
                      <div className="flex h-20 w-full items-center justify-center">
                        <div className="flex h-[74px] w-32 flex-col items-center justify-between rounded-xl border-2 border-zinc-300 bg-zinc-50 p-2 dark:border-zinc-700 dark:bg-zinc-800">
                          <div className="h-11 w-full rounded-lg bg-zinc-300/80 dark:bg-zinc-600" />
                          <span className="h-1.5 w-12 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                        </div>
                      </div>
                      <span
                        className={`mt-3 text-[13px] ${
                          display === "featured"
                            ? "font-extrabold text-zinc-950 dark:text-white"
                            : "font-semibold text-zinc-500"
                        }`}
                      >
                        Featured
                      </span>
                    </button>
                  </div>
                </section>

                {/* Thumbnail Section */}
                <section className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-zinc-900/80">
                  <div>
                    <h3 className="text-[14px] font-extrabold">Thumbnail</h3>
                    <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      Square images work best. Use 1080 x 1080px or larger.
                    </p>
                  </div>

                  <div className="relative shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleThumbnailUpload}
                    />
                    <div className="h-16 w-16 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-white/15 dark:bg-zinc-800">
                      {thumbnail || profile?.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumbnail || profile?.avatarUrl || ""}
                          alt="Thumbnail"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-lg font-black text-zinc-400">
                          {(profile?.displayName || profile?.username || "M")
                            .slice(0, 1)
                            .toUpperCase()}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Edit thumbnail"
                      className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-md transition-transform hover:scale-105 dark:border-white/15 dark:bg-zinc-800 dark:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </section>

                {/* Direct Messages Inbox */}
                <section className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Inbox className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
                      <h2 className="font-heading text-[16px] font-black tracking-tight">
                        Inbox
                      </h2>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#d2e823] dark:text-[#1e2330]">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-500">
                      {messages.length} total
                    </span>
                  </div>

                  {messages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-5 py-8 text-center dark:border-white/15 dark:bg-zinc-900/40">
                      <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                        No messages yet
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        When visitors write to you from your BioSpace page, their messages appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-2xl border p-4 transition-colors ${
                            msg.isRead
                              ? "border-zinc-200/80 bg-white dark:border-white/10 dark:bg-zinc-900/70"
                              : "border-zinc-950/20 bg-white shadow-xs dark:border-[#d2e823]/40 dark:bg-zinc-900"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {!msg.isRead && (
                                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                )}
                                <span className="text-xs font-extrabold">
                                  {msg.senderName || "Anonymous visitor"}
                                </span>
                                {msg.senderContact && (
                                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                                    {msg.senderContact}
                                  </span>
                                )}
                              </div>
                              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                                {msg.content}
                              </p>
                              <p className="mt-2 text-[10px] font-medium text-zinc-400">
                                {new Date(msg.createdAt).toLocaleString()}
                                {msg.country ? ` · ${msg.country}` : ""}
                                {msg.device ? ` · ${msg.device}` : ""}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleMessageRead(msg)}
                                title={
                                  msg.isRead ? "Mark as unread" : "Mark as read"
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-white/10 dark:hover:text-white"
                              >
                                {msg.isRead ? (
                                  <CheckCheck className="h-4 w-4 text-emerald-500" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(msg)}
                                title="Delete message"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ===================================================== */}
            {/* TAB 2: POWER-UPS                                      */}
            {/* ===================================================== */}
            {activeTab === "powerups" && !powerUpSubView && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-[22px] border border-zinc-200/80 bg-white divide-y divide-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:divide-white/10">
                  {/* Animate Row */}
                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("animate")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <Sparkles className="h-5 w-5 shrink-0 text-zinc-800 dark:text-zinc-200" />
                      <div>
                        <p className="text-[14px] font-bold">Animate</p>
                        <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                          Apply a motion effect to this link
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <span>{getMessageMeAnimationLabel(animation)}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>

                  {/* Prioritize Row */}
                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("prioritize")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <Megaphone className="h-5 w-5 shrink-0 text-zinc-800 dark:text-zinc-200" />
                      <div>
                        <p className="text-[14px] font-bold">Prioritize</p>
                        <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                          Maximize traffic to this link
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <span>{getMessageMePrioritizeLabel(prioritize)}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>

                  {/* Rules Row */}
                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("rules")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <GitBranch className="h-5 w-5 shrink-0 text-zinc-800 dark:text-zinc-200" />
                      <div>
                        <p className="text-[14px] font-bold">Rules</p>
                        <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                          Hide or personalize this link for different visitors
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      {rules.length > 0 && <span>{rules.length} active</span>}
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>
                </div>

                <p className="pt-2 text-[12px] text-zinc-500">
                  Got ideas? We&apos;re listening!{" "}
                  <Link
                    href="/contact"
                    className="font-semibold text-zinc-900 underline underline-offset-2 dark:text-zinc-100"
                  >
                    Share feedback
                  </Link>
                </p>
              </div>
            )}

            {/* POWER-UPS > ANIMATE (Screenshot 4) */}
            {activeTab === "powerups" && powerUpSubView === "animate" && (
              <div className="space-y-5">
                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Apply a fun and engaging motion effect to this link. Only one
                  link can be animated at a time.
                </p>

                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {MESSAGE_ME_ANIMATION_OPTIONS.map((opt) => {
                    const isSelected = animation === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setAnimation(opt.id);
                          updateProfile({ messageMeAnimation: opt.id });
                          persistUpdate({ animation: opt.id }, { silent: true });
                          toast.success(`Animation: ${opt.label}`);
                        }}
                        className={`relative flex flex-col items-center justify-between rounded-[20px] border-2 bg-white px-2 pb-3 pt-5 transition-all hover:scale-[1.02] active:scale-[0.98] dark:bg-zinc-900 ${
                          isSelected
                            ? "border-zinc-950 shadow-sm dark:border-white"
                            : "border-zinc-200/80 hover:border-zinc-300 dark:border-white/10"
                        }`}
                      >
                        {opt.proOnly && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-500 text-white">
                            <Zap className="h-3 w-3 fill-current" />
                          </span>
                        )}
                        <div className="flex h-12 items-center justify-center">
                          <AnimationTileArtwork id={opt.id} />
                        </div>
                        <span className="mt-2.5 text-[12px] font-bold">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* POWER-UPS > PRIORITIZE (Screenshot 5) */}
            {activeTab === "powerups" && powerUpSubView === "prioritize" && (
              <div className="space-y-4">
                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Draw attention or even redirect traffic to your important
                  link. Only one link can be prioritized at a time.
                </p>

                <div className="space-y-3">
                  {MESSAGE_ME_PRIORITIZE_OPTIONS.map((opt) => {
                    const isSelected = prioritize === opt.id;
                    return (
                      <div
                        key={opt.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setPrioritize(opt.id);
                          updateProfile({ messageMePrioritize: opt.id });
                          persistUpdate({ prioritize: opt.id }, { silent: true });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setPrioritize(opt.id);
                            updateProfile({ messageMePrioritize: opt.id });
                            persistUpdate(
                              { prioritize: opt.id },
                              { silent: true }
                            );
                          }
                        }}
                        className={`cursor-pointer rounded-[20px] border-2 bg-white p-4 transition-all dark:bg-zinc-900 ${
                          isSelected
                            ? "border-zinc-950 dark:border-white"
                            : "border-zinc-200/80 hover:border-zinc-300 dark:border-white/10"
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                              isSelected
                                ? "border-zinc-950 bg-zinc-950 dark:border-white dark:bg-white"
                                : "border-zinc-300 dark:border-zinc-600"
                            }`}
                          >
                            {isSelected && (
                              <span className="h-2 w-2 rounded-full bg-white dark:bg-zinc-950" />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-bold">
                                {opt.label}
                              </span>
                              {opt.badge && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                                  <Zap className="h-3 w-3 fill-current" />
                                  {opt.badge}
                                </span>
                              )}
                            </div>
                            {opt.description && (
                              <p className="mt-1 text-[12px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {opt.description}
                              </p>
                            )}

                            {opt.id === "redirect" && isSelected && (
                              <div
                                className="mt-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="url"
                                  value={redirectUrl}
                                  onChange={(e) => {
                                    setRedirectUrl(e.target.value);
                                    persistUpdate(
                                      { redirectUrl: e.target.value },
                                      { silent: true, delay: 500 }
                                    );
                                  }}
                                  placeholder="Optional external chat URL (e.g. https://t.me/username)"
                                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs outline-none focus:border-zinc-900 dark:border-white/15 dark:bg-zinc-800"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* POWER-UPS > RULES (Screenshots 10-14) */}
            {activeTab === "powerups" && powerUpSubView === "rules" && (
              <div className="space-y-5">
                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Change the visibility or details based on who is visiting your
                  page.
                </p>

                <button
                  type="button"
                  onClick={() => setShowRuleModal(true)}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-zinc-950 text-[14px] font-bold text-white shadow-sm ring-2 ring-zinc-950/15 ring-offset-2 transition-all hover:bg-zinc-800 active:scale-[0.99] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Add a rule
                </button>

                {rules.length > 0 && (
                  <div className="space-y-2.5">
                    {rules.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-900"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100">
                            {formatRuleSummary(rule)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          aria-label="Delete rule"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===================================================== */}
            {/* TAB 3: INSIGHTS (Screenshots 6, 7, 8, 9)              */}
            {/* ===================================================== */}
            {activeTab === "insights" && (
              <div className="space-y-8">
                {/* Lavender Optimization Banner */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-full bg-[#f8f0fc] px-4 py-3 dark:bg-purple-500/15">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                      <MousePointerClick className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                      <span>
                        This link has {totalLifetimeClicks} click
                        {totalLifetimeClicks === 1 ? "" : "s"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOptimizeTip((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[13px] font-bold text-purple-600 hover:text-purple-700 dark:text-purple-300"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>How can I optimize it?</span>
                    </button>
                  </div>

                  {showOptimizeTip && (
                    <div className="rounded-2xl border border-purple-200/80 bg-white p-4 text-[12px] leading-relaxed text-zinc-600 dark:border-purple-500/25 dark:bg-zinc-900 dark:text-zinc-300">
                      <p className="font-bold text-zinc-950 dark:text-white">
                        Quick ways to get more conversations:
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4">
                        <li>
                          Switch Display to <strong>Featured</strong> so visitors see the floating &ldquo;Send a message&rdquo; card immediately.
                        </li>
                        <li>
                          Turn on an attention-grabbing <strong>Animate</strong> effect like <em>Electricity</em> or <em>Shimmer</em>.
                        </li>
                        <li>
                          Share your direct short link in Instagram Stories or Telegram bio.
                        </li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Clicks Table */}
                <section className="space-y-4">
                  <h2 className="font-heading text-[16px] font-extrabold">
                    Clicks
                  </h2>

                  <div className="overflow-hidden rounded-2xl border border-zinc-200/70 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="grid grid-cols-[1fr_80px_90px] items-center pb-3 text-[12px] font-semibold text-zinc-500">
                      <span>Click type</span>
                      <span className="text-right">Lifetime</span>
                      <span className="text-right">Last 7 days</span>
                    </div>

                    <div className="space-y-4 text-[14px]">
                      <div className="grid grid-cols-[1fr_80px_90px] items-center">
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="h-2.5 w-2.5 rounded-full bg-zinc-950 dark:bg-white" />
                          Total
                        </span>
                        <span className="text-right font-bold tabular-nums">
                          {insights?.clicks.total.lifetime ?? 0}
                        </span>
                        <span
                          className={`text-right font-bold tabular-nums ${
                            !isPro ? "select-none blur-[5px]" : ""
                          }`}
                        >
                          {isPro ? (insights?.clicks.total.last7Days ?? 0) : 42}
                        </span>
                      </div>

                      <div className="grid grid-cols-[1fr_80px_90px] items-center">
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="h-2.5 w-2.5 rounded-full bg-purple-700" />
                          On your BioSpace
                        </span>
                        <span className="text-right font-bold tabular-nums">
                          {insights?.clicks.onProfile.lifetime ?? 0}
                        </span>
                        <span
                          className={`text-right font-bold tabular-nums ${
                            !isPro ? "select-none blur-[5px]" : ""
                          }`}
                        >
                          {isPro
                            ? (insights?.clicks.onProfile.last7Days ?? 0)
                            : 28}
                        </span>
                      </div>

                      <div className="grid grid-cols-[1fr_80px_90px] items-center">
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="h-2.5 w-2.5 rounded-full bg-purple-300" />
                          <span>Via BioSpace short link</span>
                          <button
                            type="button"
                            onClick={handleCopyShortLink}
                            title="Copy short link"
                            className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </span>
                        <span className="text-right font-bold tabular-nums">
                          {insights?.clicks.shortLink.lifetime ?? 0}
                        </span>
                        <span
                          className={`text-right font-bold tabular-nums ${
                            !isPro ? "select-none blur-[5px]" : ""
                          }`}
                        >
                          {isPro
                            ? (insights?.clicks.shortLink.last7Days ?? 0)
                            : 14}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Upgrade Banner for Free Users */}
                  {!isPro && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-200/80 bg-gradient-to-r from-white via-purple-50/60 to-purple-100/80 p-4 sm:px-5 dark:border-purple-500/20 dark:from-zinc-900 dark:to-purple-950/40">
                      <p className="max-w-sm text-[13px] font-medium text-zinc-700 dark:text-zinc-200">
                        <strong className="font-extrabold text-zinc-950 dark:text-white">
                          Turn insights into more clicks
                        </strong>{" "}
                        — understand your audience
                      </p>
                      <Link
                        href="/dashboard/upgrade"
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-950 px-5 text-[13px] font-bold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
                      >
                        <Zap className="h-3.5 w-3.5 fill-current" />
                        <span>Upgrade</span>
                      </Link>
                    </div>
                  )}
                </section>

                {/* Activity Bar Chart (Screenshot 7) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">
                        BioSpace activity
                      </h3>
                      {!isPro && (
                        <p className="text-[12px] italic text-zinc-500">
                          *Sample data
                        </p>
                      )}
                    </div>
                    {!isPro && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-zinc-950">
                        Pro <Lock className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-zinc-200/70 bg-white p-5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="grid h-44 grid-cols-7 items-end gap-3 pt-4">
                      {chartData.map((bar) => {
                        const total = bar.profile + bar.shortLink;
                        const heightPct = Math.max(
                          6,
                          Math.round((total / maxChartVal) * 100)
                        );
                        const shortPct =
                          total > 0
                            ? Math.round((bar.shortLink / total) * 100)
                            : 35;
                        return (
                          <div
                            key={bar.label}
                            className="flex h-full flex-col items-center justify-end gap-2"
                          >
                            <div
                              className="flex w-7 flex-col justify-end overflow-hidden rounded-t-md bg-purple-600/85 transition-all"
                              style={{ height: `${heightPct}%` }}
                              title={`${bar.label}: ${total} clicks`}
                            >
                              <div
                                className="w-full bg-purple-200/90"
                                style={{ height: `${shortPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-medium text-zinc-500">
                              {bar.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Top Traffic Sources (Screenshot 7) */}
                <section className="space-y-3">
                  <h3 className="font-heading text-[16px] font-extrabold">
                    Top traffic sources
                  </h3>
                  {insights && insights.topReferrers.length > 0 ? (
                    <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 divide-y divide-zinc-100 dark:border-white/10 dark:bg-zinc-900/80 dark:divide-white/10">
                      {insights.topReferrers.map((ref) => (
                        <div
                          key={ref.source}
                          className="flex items-center justify-between py-2.5 text-[13px]"
                        >
                          <span className="font-semibold">{ref.source}</span>
                          <span className="font-bold tabular-nums text-zinc-600 dark:text-zinc-300">
                            {ref.clicks}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200/70 bg-white py-10 text-center dark:border-white/10 dark:bg-zinc-900/80">
                      <Globe className="h-12 w-12 text-zinc-300" strokeWidth={1.3} />
                      <p className="mt-3 text-[14px] font-bold">
                        No referral data
                      </p>
                      <p className="mt-1 text-[12px] text-zinc-500">
                        This link has no traffic source data yet.
                      </p>
                    </div>
                  )}
                </section>

                {/* Top Locations (Screenshot 8) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">
                        Top locations
                      </h3>
                      {!isPro && (
                        <p className="text-[12px] italic text-zinc-500">
                          *Sample data
                        </p>
                      )}
                    </div>
                    {!isPro && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-zinc-950">
                        Pro <Lock className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-zinc-200/70 bg-white p-5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="grid grid-cols-[1fr_80px_70px] pb-3 text-[12px] font-semibold text-zinc-500">
                      <span>Country</span>
                      <span className="text-right">Click rate</span>
                      <span className="text-right">Clicks</span>
                    </div>
                    <div className="space-y-3.5 text-[13px]">
                      {locationRows.map((row, idx) => (
                        <div
                          key={row.code}
                          className="grid grid-cols-[1fr_80px_70px] items-center"
                        >
                          <span className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
                            <span className="w-4 font-bold text-zinc-900 dark:text-white">
                              {idx + 1}.
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {row.code}
                            </span>
                            <span>{row.label}</span>
                          </span>
                          <span className="text-right font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">
                            {row.rate}%
                          </span>
                          <span className="text-right font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">
                            {row.clicks}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Devices Bar (Screenshot 8 & 9) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">
                        Devices
                      </h3>
                      {!isPro && (
                        <p className="text-[12px] italic text-zinc-500">
                          *Sample data
                        </p>
                      )}
                    </div>
                    {!isPro && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-zinc-950">
                        Pro <Lock className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-zinc-200/70 bg-white p-5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="flex h-8 w-full gap-1.5 overflow-hidden rounded-full">
                      {deviceStats.mobile > 0 && (
                        <div
                          className="h-full rounded-l-full bg-[#9768d1]"
                          style={{ width: `${deviceStats.mobile}%` }}
                        />
                      )}
                      {deviceStats.desktop > 0 && (
                        <div
                          className="h-full bg-[#b784f7]"
                          style={{ width: `${deviceStats.desktop}%` }}
                        />
                      )}
                      {deviceStats.tablet > 0 && (
                        <div
                          className="h-full rounded-r-full bg-[#e3ccff]"
                          style={{ width: `${Math.max(2, deviceStats.tablet)}%` }}
                        />
                      )}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-5 text-[12px] font-semibold">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#9768d1]" />
                        <span className="text-zinc-500">Mobile</span>
                        <span>{deviceStats.mobile}%</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#b784f7]" />
                        <span className="text-zinc-500">Desktop</span>
                        <span>{deviceStats.desktop}%</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#e3ccff]" />
                        <span className="text-zinc-500">Tablet</span>
                        <span>{deviceStats.tablet}%</span>
                      </span>
                    </div>
                  </div>
                </section>

                {/* Subscribers & Messages (Screenshot 9) */}
                <section className="space-y-3 pb-8">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">
                        Subscribers
                      </h3>
                      {!isPro && (
                        <p className="text-[12px] italic text-zinc-500">
                          *Sample data
                        </p>
                      )}
                    </div>
                    {!isPro && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-zinc-950">
                        Pro <Lock className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-zinc-200/70 bg-white p-5 text-[13px] dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">
                        Last message received
                      </span>
                      <span className="font-bold">
                        {isPro
                          ? insights?.subscribers.lastMessageAt
                            ? new Date(
                                insights.subscribers.lastMessageAt
                              ).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"
                          : "15 Jan 2025"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Subscribers</span>
                      <span className="font-bold tabular-nums">
                        {isPro
                          ? (insights?.subscribers.totalSubscribers ?? 0)
                          : "1 250"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Messages received</span>
                      <span className="font-bold tabular-nums">
                        {isPro
                          ? (insights?.subscribers.messagesReceived ?? 0)
                          : 340}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Conversion CTR</span>
                      <span className="font-bold tabular-nums">
                        {isPro
                          ? `${insights?.subscribers.conversionCtr ?? 0}%`
                          : "27%"}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Link Rule Modal */}
      <MessageMeRuleModal
        isOpen={showRuleModal}
        onClose={() => setShowRuleModal(false)}
        defaultTitle={title || "Message me"}
        isPro={isPro}
        onSaveRule={handleSaveRule}
      />

      {/* Manual preview of the 5-day promo modal from "..." menu */}
      <MessageMePromoModal
        forceOpen={showPromoPreview}
        onForceClose={() => setShowPromoPreview(false)}
      />
    </div>
  );
}
