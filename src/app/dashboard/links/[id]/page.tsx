"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  BarChart2,
  ChevronRight,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  Link2,
  Loader2,
  Lock,
  Megaphone,
  MoreHorizontal,
  MousePointerClick,
  Pencil,
  Share,
  Sparkles,
  Trash2,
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
  getMessageMeAnimationLabel,
  getMessageMePrioritizeLabel,
  type LinkRule,
  type MessageMeAnimation,
  type MessageMeDisplay,
  type MessageMePrioritize,
} from "@/lib/message-me";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { MessageMeRuleModal } from "@/components/dashboard/message-me-rule-modal";
import { toast } from "sonner";

type MainTab = "details" | "powerups" | "insights";
type PowerUpSubView = null | "animate" | "prioritize" | "rules";

const PLATFORM_CHOICES = [
  "website",
  "instagram",
  "telegram",
  "youtube",
  "tiktok",
  "facebook",
  "whatsapp",
  "whatsapp_business",
  "messenger",
  "twitter",
  "threads",
  "linkedin",
  "snapchat",
  "pinterest",
  "spotify",
  "applemusic",
  "discord",
  "twitch",
  "github",
  "email",
  "phone",
] as const;

interface LinkInsightsPayload {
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
    totalSubscribers: number;
    lastClickAt: string | null;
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

async function compressLinkThumb(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.drawImage(img, 0, 0, w, h);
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
  if (id === "none") return <Ban className="h-9 w-9 text-zinc-400" strokeWidth={2.2} />;
  if (id === "wiggle") {
    return (
      <div className="relative flex items-center justify-center">
        <span className="h-9 w-9 -rotate-12 rounded-xl bg-zinc-300" />
        <span className="absolute -left-2 top-1 text-[10px] font-black text-zinc-400">((</span>
        <span className="absolute -right-2 bottom-1 text-[10px] font-black text-zinc-400">))</span>
      </div>
    );
  }
  if (id === "pop") {
    return (
      <div className="relative flex items-center justify-center">
        <span className="h-9 w-9 rounded-xl bg-zinc-300" />
        <span className="absolute -left-2.5 text-[10px] font-black text-zinc-400">≡</span>
        <span className="absolute -right-2.5 text-[10px] font-black text-zinc-400">≡</span>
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
  return (
    <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-zinc-300">
      <span className="h-14 w-2 rotate-12 bg-white/90" />
    </div>
  );
}

export default function SingleLinkStudioPage() {
  const params = useParams<{ id: string }>();
  const linkId = params?.id || "";
  const router = useRouter();
  const { profile, subscriptionTier, setLinks } = useDashboard();
  const isPro = isPremiumTier(subscriptionTier);

  const [activeTab, setActiveTab] = useState<MainTab>("details");
  const [powerUpSubView, setPowerUpSubView] = useState<PowerUpSubView>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [showOptimizeTip, setShowOptimizeTip] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("website");
  const [isEnabled, setIsEnabled] = useState(true);
  const [isPinned, setIsPinned] = useState(false);
  const [layoutStyle, setLayoutStyle] = useState<MessageMeDisplay>("classic");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [animation, setAnimation] = useState<MessageMeAnimation>("none");
  const [prioritizeMode, setPrioritizeMode] = useState<MessageMePrioritize>("none");
  const [rules, setRules] = useState<LinkRule[]>([]);
  const [insights, setInsights] = useState<LinkInsightsPayload | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const loadLink = useCallback(async () => {
    if (!linkId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/links/${linkId}`, { cache: "no-store" });
      if (!res.ok) {
        setNotFoundErr(true);
        return;
      }
      const json = await res.json();
      const l = json.link;
      setTitle(l.title || "");
      setUrl(l.url || "");
      setDescription(l.description || "");
      setIcon(l.icon || "website");
      setIsEnabled(Boolean(l.isEnabled));
      setIsPinned(Boolean(l.isPinned));
      setLayoutStyle(l.layoutStyle === "featured" ? "featured" : "classic");
      setThumbnail(l.thumbnail || null);
      setAnimation((l.animation as MessageMeAnimation) || "none");
      setPrioritizeMode((l.prioritizeMode as MessageMePrioritize) || "none");
      setRules(Array.isArray(l.rules) ? l.rules : []);
      if (json.insights) setInsights(json.insights);
    } finally {
      setIsLoading(false);
    }
  }, [linkId]);

  useEffect(() => {
    loadLink();
  }, [loadLink]);

  const persistPatch = useCallback(
    async (
      payload: Record<string, any>,
      opts?: { silent?: boolean; delay?: number }
    ) => {
      const run = async () => {
        try {
          const res = await fetch(`/api/links/${linkId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            toast.error(json.error || "Could not save changes");
            return false;
          }
          if (json.link) {
            setLinks((prev) =>
              prev.map((item) => {
                if (item.id === linkId) {
                  return { ...item, ...json.link };
                }
                if (payload.animation && payload.animation !== "none") {
                  return { ...item, animation: "none" };
                }
                if (payload.prioritizeMode && payload.prioritizeMode !== "none") {
                  return { ...item, prioritizeMode: "none" };
                }
                return item;
              })
            );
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
    [linkId, setLinks]
  );

  const shortTrackLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/${profile?.username || "creator"}?l=${linkId}`
      : `https://biospace.site/${profile?.username || "creator"}?l=${linkId}`;

  const handleCopyShortLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shortTrackLink);
      toast.success("Short link copied!");
    }
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    const toastId = toast.loading("Uploading thumbnail...");
    try {
      const compressed = await compressLinkThumb(file);
      setThumbnail(compressed);
      const ok = await persistPatch({ thumbnail: compressed }, { silent: true });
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
    const ok = await persistPatch(
      { rulesJson: JSON.stringify(nextRules) },
      { silent: true }
    );
    if (ok) {
      setRules(nextRules);
      toast.success("Link rule added!");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    const nextRules = rules.filter((r) => r.id !== ruleId);
    setRules(nextRules);
    await persistPatch(
      { rulesJson: JSON.stringify(nextRules) },
      { silent: true }
    );
    toast.success("Rule removed");
  };

  const handleDeleteLink = async () => {
    const res = await fetch(`/api/links/${linkId}`, { method: "DELETE" });
    if (res.ok) {
      setLinks((prev) => prev.filter((l) => l.id !== linkId));
      toast.success("Link deleted");
      router.push("/dashboard/links");
    }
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

  if (notFoundErr) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold">Link not found</p>
        <Link
          href="/dashboard/links"
          className="mt-4 inline-flex rounded-full bg-zinc-950 px-5 py-2.5 text-xs font-bold text-white"
        >
          Back to Links
        </Link>
      </div>
    );
  }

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
    insights.devices.mobile + insights.devices.desktop + insights.devices.tablet > 0
      ? insights.devices
      : { mobile: 85, desktop: 14, tablet: 1 };

  return (
    <div className="min-h-screen bg-[#f8f8f6] text-zinc-950 dark:bg-[#0d1018] dark:text-zinc-50">
      <div className="mx-auto w-full max-w-[740px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-900 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <PlatformIcon
                platform={icon}
                size={24}
                className="h-6 w-6 shrink-0 rounded-full"
              />
              <h1 className="truncate font-heading text-xl font-black tracking-[-0.025em] sm:text-[22px]">
                {title || "Link Studio"}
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

          <div className="relative flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShortLink}
              title="Copy short tracking link"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-800 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white"
            >
              <Share className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-label="More options"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200/80 text-zinc-800 transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:text-white"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-12 z-30 w-52 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-zinc-900">
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setShowMoreMenu(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open destination URL</span>
                  </a>
                )}
                {thumbnail && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setThumbnail(null);
                      persistPatch({ thumbnail: null }, { silent: true });
                      toast.success("Thumbnail removed");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove thumbnail</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    handleDeleteLink();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete link</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3-Tab Segmented Control */}
        {!breadcrumbSubLabel && (
          <div className="mt-5 grid grid-cols-3 rounded-full bg-zinc-200/70 p-1 dark:bg-white/[0.08]">
            {(
              [
                { id: "details", label: "Details", icon: Link2 },
                { id: "powerups", label: "Power-ups", icon: Sparkles },
                { id: "insights", label: "Insights", icon: BarChart2 },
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
            <span className="text-xs font-semibold">Loading link studio...</span>
          </div>
        ) : (
          <div className="mt-6">
            {/* TAB 1: DETAILS */}
            {activeTab === "details" && (
              <div className="space-y-7">
                {/* Active & Pin Controls */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div>
                      <p className="text-[13px] font-extrabold">Visible on profile</p>
                      <p className="text-[11px] text-zinc-500">Toggle link visibility</p>
                    </div>
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(val) => {
                        setIsEnabled(val);
                        persistPatch({ isEnabled: val }, { silent: true });
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div>
                      <p className="text-[13px] font-extrabold">Pin to top</p>
                      <p className="text-[11px] text-zinc-500">Keep above other links</p>
                    </div>
                    <Switch
                      checked={isPinned}
                      onCheckedChange={(val) => {
                        setIsPinned(val);
                        persistPatch({ isPinned: val }, { silent: true });
                      }}
                    />
                  </div>
                </div>

                {/* Info */}
                <section className="space-y-3">
                  <h2 className="font-heading text-[18px] font-black tracking-tight">
                    Info
                  </h2>
                  <input
                    type="text"
                    value={title}
                    maxLength={100}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (val.trim()) {
                        persistPatch({ title: val }, { silent: true, delay: 450 });
                      }
                    }}
                    placeholder="Link title"
                    className="h-12 w-full rounded-2xl border border-zinc-200/90 bg-white px-4 text-[15px] font-semibold outline-none focus:border-zinc-900 dark:border-white/15 dark:bg-zinc-900"
                  />
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUrl(val);
                      if (val.trim()) {
                        persistPatch({ url: val }, { silent: true, delay: 600 });
                      }
                    }}
                    placeholder="https://..."
                    className="h-11 w-full rounded-2xl border border-zinc-200/80 bg-white px-4 font-mono text-[13px] outline-none focus:border-zinc-900 dark:border-white/10 dark:bg-zinc-900/80"
                  />
                  <input
                    type="text"
                    value={description}
                    maxLength={200}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDescription(val);
                      persistPatch(
                        { description: val || null },
                        { silent: true, delay: 500 }
                      );
                    }}
                    placeholder="Short subtitle / description (optional)"
                    className="h-11 w-full rounded-2xl border border-zinc-200/80 bg-white/80 px-4 text-[13px] outline-none focus:border-zinc-900 dark:border-white/10 dark:bg-zinc-900/60"
                  />
                </section>

                {/* Brand Icon Picker */}
                <section className="space-y-2.5">
                  <h3 className="text-[13px] font-extrabold">Brand Icon</h3>
                  <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-11">
                    {PLATFORM_CHOICES.map((plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => {
                          setIcon(plat);
                          persistPatch({ icon: plat }, { silent: true });
                        }}
                        title={plat}
                        className={`flex h-10 items-center justify-center rounded-xl border transition-all hover:scale-105 ${
                          icon === plat
                            ? "border-zinc-950 bg-zinc-950/10 ring-2 ring-zinc-950/15 dark:border-white dark:bg-white/15"
                            : "border-zinc-200/80 bg-white dark:border-white/10 dark:bg-zinc-900"
                        }`}
                      >
                        <PlatformIcon
                          platform={plat}
                          size={24}
                          className="h-6 w-6 rounded-full"
                        />
                      </button>
                    ))}
                  </div>
                </section>

                <div className="h-px bg-zinc-200/80 dark:bg-white/10" />

                {/* Display (Classic vs Featured) */}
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
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutStyle("classic");
                        persistPatch({ layoutStyle: "classic" }, { silent: true });
                      }}
                      className={`flex flex-col items-center justify-between rounded-[22px] border-2 bg-white px-4 py-6 transition-all dark:bg-zinc-900 ${
                        layoutStyle === "classic"
                          ? "border-zinc-950 shadow-xs dark:border-white"
                          : "border-zinc-200/80 hover:border-zinc-300 dark:border-white/10"
                      }`}
                    >
                      <div className="flex h-20 w-full items-center justify-center">
                        <div className="flex h-10 w-36 items-center gap-2.5 rounded-xl border-2 border-zinc-300 bg-zinc-50 px-2 dark:border-zinc-700 dark:bg-zinc-800">
                          <PlatformIcon platform={icon} size={22} className="h-5 w-5 rounded-full" />
                          <span className="h-1.5 w-14 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                        </div>
                      </div>
                      <span
                        className={`mt-3 text-[13px] ${
                          layoutStyle === "classic"
                            ? "font-extrabold text-zinc-950 dark:text-white"
                            : "font-semibold text-zinc-500"
                        }`}
                      >
                        Classic
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setLayoutStyle("featured");
                        persistPatch({ layoutStyle: "featured" }, { silent: true });
                      }}
                      className={`flex flex-col items-center justify-between rounded-[22px] border-2 bg-white px-4 py-6 transition-all dark:bg-zinc-900 ${
                        layoutStyle === "featured"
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
                          layoutStyle === "featured"
                            ? "font-extrabold text-zinc-950 dark:text-white"
                            : "font-semibold text-zinc-500"
                        }`}
                      >
                        Featured
                      </span>
                    </button>
                  </div>
                </section>

                {/* Thumbnail */}
                <section className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-zinc-900/80">
                  <div>
                    <h3 className="text-[14px] font-extrabold">Thumbnail</h3>
                    <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      Square or wide images work great for Featured cards (1080 x 1080px).
                    </p>
                  </div>
                  <div className="relative shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleThumbUpload}
                    />
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-white/15 dark:bg-zinc-800">
                      {thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumbnail}
                          alt="Thumbnail"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <PlatformIcon platform={icon} size={32} className="h-8 w-8 rounded-full" />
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
              </div>
            )}

            {/* TAB 2: POWER-UPS */}
            {activeTab === "powerups" && !powerUpSubView && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-[22px] border border-zinc-200/80 bg-white divide-y divide-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:divide-white/10">
                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("animate")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <Sparkles className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="text-[14px] font-bold">Animate</p>
                        <p className="text-[12px] text-zinc-500">
                          Apply a motion effect to this link
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <span>{getMessageMeAnimationLabel(animation)}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("prioritize")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <Megaphone className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="text-[14px] font-bold">Prioritize</p>
                        <p className="text-[12px] text-zinc-500">
                          Maximize traffic to this link
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <span>{getMessageMePrioritizeLabel(prioritizeMode)}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPowerUpSubView("rules")}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3.5">
                      <GitBranch className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="text-[14px] font-bold">Rules</p>
                        <p className="text-[12px] text-zinc-500">
                          Hide or personalize this link for different visitors
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300">
                      {rules.length > 0 && <span>{rules.length} active</span>}
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* POWER-UPS > ANIMATE */}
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
                          persistPatch({ animation: opt.id }, { silent: true });
                          toast.success(`Animation: ${opt.label}`);
                        }}
                        className={`relative flex flex-col items-center justify-between rounded-[20px] border-2 bg-white px-2 pb-3 pt-5 transition-all hover:scale-[1.02] dark:bg-zinc-900 ${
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

            {/* POWER-UPS > PRIORITIZE */}
            {activeTab === "powerups" && powerUpSubView === "prioritize" && (
              <div className="space-y-4">
                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Draw attention or even redirect traffic to your important
                  link. Only one link can be prioritized at a time.
                </p>
                <div className="space-y-3">
                  {MESSAGE_ME_PRIORITIZE_OPTIONS.map((opt) => {
                    const isSelected = prioritizeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPrioritizeMode(opt.id);
                          persistPatch({ prioritizeMode: opt.id }, { silent: true });
                        }}
                        className={`w-full rounded-[20px] border-2 bg-white p-4 text-left transition-all dark:bg-zinc-900 ${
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
                              <span className="text-[14px] font-bold">{opt.label}</span>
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
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* POWER-UPS > RULES */}
            {activeTab === "powerups" && powerUpSubView === "rules" && (
              <div className="space-y-5">
                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Change the visibility or details based on who is visiting your
                  page.
                </p>

                <button
                  type="button"
                  onClick={() => setShowRuleModal(true)}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-zinc-950 text-[14px] font-bold text-white shadow-sm transition-all hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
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
                        <p className="text-[13px] font-bold">{formatRuleSummary(rule)}</p>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          aria-label="Delete rule"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: INSIGHTS */}
            {activeTab === "insights" && (
              <div className="space-y-8 pb-8">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-full bg-[#f8f0fc] px-4 py-3 dark:bg-purple-500/15">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <MousePointerClick className="h-4 w-4" />
                      <span>
                        This link has {totalLifetimeClicks} click
                        {totalLifetimeClicks === 1 ? "" : "s"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOptimizeTip((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[13px] font-bold text-purple-600 dark:text-purple-300"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>How can I optimize it?</span>
                    </button>
                  </div>

                  {showOptimizeTip && (
                    <div className="rounded-2xl border border-purple-200/80 bg-white p-4 text-[12px] leading-relaxed text-zinc-600 dark:border-purple-500/25 dark:bg-zinc-900 dark:text-zinc-300">
                      <p className="font-bold text-zinc-950 dark:text-white">
                        Tips to boost clicks on this link:
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        <li>Switch Display to <strong>Featured</strong> and upload a bold thumbnail.</li>
                        <li>Enable a subtle <strong>Animate</strong> effect like <em>Shimmer</em> or <em>Electricity</em>.</li>
                        <li>Use <strong>Rules</strong> to show a tailored title to Instagram vs TikTok visitors.</li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Clicks Table */}
                <section className="space-y-4">
                  <h2 className="font-heading text-[16px] font-extrabold">Clicks</h2>
                  <div className="rounded-2xl border border-zinc-200/70 bg-white p-5 dark:border-white/10 dark:bg-zinc-900/80">
                    <div className="grid grid-cols-[1fr_80px_90px] pb-3 text-[12px] font-semibold text-zinc-500">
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
                        <span className={`text-right font-bold tabular-nums ${!isPro ? "select-none blur-[5px]" : ""}`}>
                          {isPro ? (insights?.clicks.total.last7Days ?? 0) : 34}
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
                        <span className={`text-right font-bold tabular-nums ${!isPro ? "select-none blur-[5px]" : ""}`}>
                          {isPro ? (insights?.clicks.onProfile.last7Days ?? 0) : 22}
                        </span>
                      </div>
                      <div className="grid grid-cols-[1fr_80px_90px] items-center">
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="h-2.5 w-2.5 rounded-full bg-purple-300" />
                          <span>Via BioSpace short link</span>
                          <button
                            type="button"
                            onClick={handleCopyShortLink}
                            className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </span>
                        <span className="text-right font-bold tabular-nums">
                          {insights?.clicks.shortLink.lifetime ?? 0}
                        </span>
                        <span className={`text-right font-bold tabular-nums ${!isPro ? "select-none blur-[5px]" : ""}`}>
                          {isPro ? (insights?.clicks.shortLink.last7Days ?? 0) : 12}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!isPro && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-200/80 bg-gradient-to-r from-white via-purple-50/60 to-purple-100/80 p-4 dark:border-purple-500/20 dark:from-zinc-900 dark:to-purple-950/40">
                      <p className="max-w-sm text-[13px] font-medium text-zinc-700 dark:text-zinc-200">
                        <strong className="font-extrabold text-zinc-950 dark:text-white">
                          Turn insights into more clicks
                        </strong>{" "}
                        — understand your audience
                      </p>
                      <Link
                        href="/dashboard/upgrade"
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-950 px-5 text-[13px] font-bold text-white dark:bg-white dark:text-zinc-950"
                      >
                        <Zap className="h-3.5 w-3.5 fill-current" />
                        <span>Upgrade</span>
                      </Link>
                    </div>
                  )}
                </section>

                {/* Activity Chart */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">BioSpace activity</h3>
                      {!isPro && <p className="text-[12px] italic text-zinc-500">*Sample data</p>}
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
                        const heightPct = Math.max(6, Math.round((total / maxChartVal) * 100));
                        const shortPct = total > 0 ? Math.round((bar.shortLink / total) * 100) : 35;
                        return (
                          <div key={bar.label} className="flex h-full flex-col items-center justify-end gap-2">
                            <div
                              className="flex w-7 flex-col justify-end overflow-hidden rounded-t-md bg-purple-600/85"
                              style={{ height: `${heightPct}%` }}
                            >
                              <div className="w-full bg-purple-200/90" style={{ height: `${shortPct}%` }} />
                            </div>
                            <span className="text-[10px] font-medium text-zinc-500">{bar.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Top Referrers */}
                <section className="space-y-3">
                  <h3 className="font-heading text-[16px] font-extrabold">Top traffic sources</h3>
                  {insights && insights.topReferrers.length > 0 ? (
                    <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 divide-y divide-zinc-100 dark:border-white/10 dark:bg-zinc-900/80">
                      {insights.topReferrers.map((r) => (
                        <div key={r.source} className="flex items-center justify-between py-2.5 text-[13px]">
                          <span className="font-semibold">{r.source}</span>
                          <span className="font-bold tabular-nums">{r.clicks}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200/70 bg-white py-10 text-center dark:border-white/10 dark:bg-zinc-900/80">
                      <Globe className="h-12 w-12 text-zinc-300" strokeWidth={1.3} />
                      <p className="mt-3 text-[14px] font-bold">No referral data</p>
                      <p className="mt-1 text-[12px] text-zinc-500">This link has no traffic source data yet.</p>
                    </div>
                  )}
                </section>

                {/* Top Locations */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">Top locations</h3>
                      {!isPro && <p className="text-[12px] italic text-zinc-500">*Sample data</p>}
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
                        <div key={row.code} className="grid grid-cols-[1fr_80px_70px] items-center">
                          <span className="flex items-center gap-2 font-medium">
                            <span className="w-4 font-bold">{idx + 1}.</span>
                            <span className="font-mono text-[11px] text-zinc-400">{row.code}</span>
                            <span>{row.label}</span>
                          </span>
                          <span className="text-right font-semibold tabular-nums">{row.rate}%</span>
                          <span className="text-right font-semibold tabular-nums">{row.clicks}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Devices */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-[16px] font-extrabold">Devices</h3>
                      {!isPro && <p className="text-[12px] italic text-zinc-500">*Sample data</p>}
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
                        <div className="h-full rounded-l-full bg-[#9768d1]" style={{ width: `${deviceStats.mobile}%` }} />
                      )}
                      {deviceStats.desktop > 0 && (
                        <div className="h-full bg-[#b784f7]" style={{ width: `${deviceStats.desktop}%` }} />
                      )}
                      {deviceStats.tablet > 0 && (
                        <div className="h-full rounded-r-full bg-[#e3ccff]" style={{ width: `${Math.max(2, deviceStats.tablet)}%` }} />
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
              </div>
            )}
          </div>
        )}
      </div>

      <MessageMeRuleModal
        isOpen={showRuleModal}
        onClose={() => setShowRuleModal(false)}
        defaultTitle={title || "My link"}
        isPro={isPro}
        onSaveRule={handleSaveRule}
      />
    </div>
  );
}
