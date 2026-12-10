"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { useI18n } from "@/components/i18n-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/context/dashboard-context";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { buildUrlWithUtm } from "@/lib/short-links";
import QRCode from "qrcode";
import {
  Activity,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MousePointerClick,
  Plus,
  QrCode,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

type StudioTab = "short-links" | "pixels" | "seo";

interface ShortLinkRecord {
  id: string;
  slug: string;
  title: string | null;
  targetUrl: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  clicksCount: number;
  isEnabled: boolean;
  lastClickAt: string | null;
  createdAt: string;
}

const UTM_PRESETS = [
  { label: "Instagram Bio", source: "instagram", medium: "social" },
  { label: "TikTok Bio", source: "tiktok", medium: "social" },
  { label: "Telegram", source: "telegram", medium: "social" },
  { label: "YouTube Desc", source: "youtube", medium: "video" },
  { label: "Newsletter", source: "newsletter", medium: "email" },
];

async function compressOgImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const w = 1200;
        const h = 630;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");

        const scale = Math.max(w / img.width, h / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
        const dataUrl = canvas.toDataURL("image/webp", 0.82);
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

export default function ShortLinksAndSeoPage() {
  const { L } = useI18n();
  const { profile } = useDashboard();
  const [activeTab, setActiveTab] = useState<StudioTab>("short-links");

  // Short Links & UTM state
  const [shortLinks, setShortLinks] = useState<ShortLinkRecord[]>([]);
  const [isLoadingLinks, setIsLoadingLinks] = useState(true);
  const [targetUrl, setTargetUrl] = useState("");
  const [title, setTitle] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrPreview, setQrPreview] = useState<{ slug: string; url: string; dataUrl: string } | null>(null);

  // Pixels & SEO state
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoImageUrl, setSeoImageUrl] = useState<string | null>(null);
  const [seoNoIndex, setSeoNoIndex] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const seoImgInputRef = useRef<HTMLInputElement>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://biospace.site";

  const loadAll = useCallback(async () => {
    setIsLoadingLinks(true);
    try {
      const [linksRes, seoRes] = await Promise.all([
        fetch("/api/short-links", { cache: "no-store" }),
        fetch("/api/seo-pixels", { cache: "no-store" }),
      ]);
      if (linksRes.ok) {
        const json = await linksRes.json();
        setShortLinks(Array.isArray(json.shortLinks) ? json.shortLinks : []);
      }
      if (seoRes.ok) {
        const json = await seoRes.json();
        const s = json.settings;
        if (s) {
          setMetaPixelId(s.metaPixelId || "");
          setTiktokPixelId(s.tiktokPixelId || "");
          setGoogleAnalyticsId(s.googleAnalyticsId || "");
          setSeoTitle(s.seoTitle || "");
          setSeoDescription(s.seoDescription || "");
          setSeoImageUrl(s.seoImageUrl || null);
          setSeoNoIndex(Boolean(s.seoNoIndex));
        }
      }
    } finally {
      setIsLoadingLinks(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateShortLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) {
      toast.error("Please enter a destination URL");
      return;
    }
    setIsCreating(true);
    try {
      const res = await fetch("/api/short-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          targetUrl: targetUrl.trim(),
          slug: customSlug.trim() || undefined,
          utmSource: utmSource.trim() || undefined,
          utmMedium: utmMedium.trim() || undefined,
          utmCampaign: utmCampaign.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not create short link");

      setShortLinks((prev) => [json.shortLink, ...prev]);
      setTargetUrl("");
      setTitle("");
      setCustomSlug("");
      setUtmSource("");
      setUtmMedium("");
      setUtmCampaign("");
      toast.success(`Short link created: /s/${json.shortLink.slug}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create short link");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyShort = (item: ShortLinkRecord) => {
    const fullUrl = `${origin}/s/${item.slug}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(fullUrl);
      setCopiedId(item.id);
      toast.success("Short link copied!");
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleOpenQr = async (item: ShortLinkRecord) => {
    const fullUrl = `${origin}/s/${item.slug}`;
    try {
      const dataUrl = await QRCode.toDataURL(fullUrl, {
        width: 320,
        margin: 2,
        color: { dark: "#111827", light: "#ffffff" },
      });
      setQrPreview({ slug: item.slug, url: fullUrl, dataUrl });
    } catch {
      toast.error("Could not generate QR code");
    }
  };

  const handleToggleShortLink = async (item: ShortLinkRecord) => {
    const next = !item.isEnabled;
    setShortLinks((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, isEnabled: next } : s))
    );
    await fetch(`/api/short-links/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: next }),
    }).catch(() => {});
  };

  const handleDeleteShortLink = async (id: string) => {
    setShortLinks((prev) => prev.filter((s) => s.id !== id));
    await fetch(`/api/short-links/${id}`, { method: "DELETE" }).catch(() => {});
    toast.success("Short link deleted");
  };

  const handleSavePixelsAndSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/seo-pixels", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metaPixelId: metaPixelId.trim() || null,
          tiktokPixelId: tiktokPixelId.trim() || null,
          googleAnalyticsId: googleAnalyticsId.trim() || null,
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          seoImageUrl,
          seoNoIndex,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save settings");
      toast.success("Pixels & SEO settings saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save settings");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleOgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    const toastId = toast.loading("Optimizing OG image (1200×630)...");
    try {
      const compressed = await compressOgImage(file);
      setSeoImageUrl(compressed);
      toast.success("OG image ready — click Save changes", { id: toastId });
    } catch {
      toast.error("Failed to process image", { id: toastId });
    } finally {
      if (seoImgInputRef.current) seoImgInputRef.current.value = "";
    }
  };

  const previewFinalUtmUrl = targetUrl.trim()
    ? buildUrlWithUtm(targetUrl, { utmSource, utmMedium, utmCampaign })
    : "";

  const totalShortClicks = shortLinks.reduce((sum, s) => sum + s.clicksCount, 0);
  const displaySeoTitle =
    seoTitle.trim() ||
    `${profile?.displayName || `@${profile?.username || "creator"}`} | BioSpace`;
  const displaySeoDesc =
    seoDescription.trim() ||
    profile?.bio?.trim() ||
    `Discover official links, store, and updates from @${profile?.username || "creator"} on BioSpace.`;

  return (
    <div>
      <DashboardHeader
        title={L("Qisqa havolalar, Piksellar va SEO", "Короткие ссылки, Пиксели и SEO", "Short Links, Pixels & SEO")}
        description={L(
          "UTM tegli /s/ qisqa havolalar yarating, reklama piksellarini ulang va Google / ijtimoiy tarmoq ko'rinishini sozlang.",
          "Создавайте короткие ссылки /s/ с UTM-метками, подключайте рекламные пиксели и настраивайте SEO-превью.",
          "Create trackable /s/ short links with UTM tags, connect ad pixels, and customize your Google & social search preview."
        )}
      />

      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Top Segmented Tabs */}
        <div className="grid grid-cols-3 rounded-full border border-border/80 bg-surface/60 p-1">
          {(
            [
              { id: "short-links", label: L("Qisqa havola va UTM", "Короткие ссылки", "Short Links & UTM"), icon: Link2 },
              { id: "pixels", label: L("Piksellar", "Пиксели", "Tracking Pixels"), icon: Activity },
              { id: "seo", label: L("SEO sozlamalari", "SEO настройки", "Custom SEO"), icon: Search },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ===================================================== */}
        {/* TAB 1: SHORT LINKS & UTM BUILDER                      */}
        {/* ===================================================== */}
        {activeTab === "short-links" && (
          <div className="space-y-6">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                  Short Links
                </p>
                <p className="mt-1 font-heading text-2xl font-black tabular-nums">
                  {shortLinks.length}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                  Total Clicks
                </p>
                <p className="mt-1 font-heading text-2xl font-black tabular-nums">
                  {totalShortClicks}
                </p>
              </Card>
              <Card className="col-span-2 p-4 sm:col-span-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                  Short Domain
                </p>
                <p className="mt-1 truncate font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  /s/your-slug
                </p>
              </Card>
            </div>

            {/* Create Short Link + UTM Builder Form */}
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border/70 px-5 py-4">
                <h2 className="font-heading text-sm font-black tracking-tight">
                  Create Short Link &amp; UTM Builder
                </h2>
                <p className="text-[11px] text-text-secondary">
                  Shorten any URL into a branded `/s/...` redirect with automatic UTM campaign tags.
                </p>
              </div>

              <form onSubmit={handleCreateShortLink} className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="sl-target">Destination URL</Label>
                    <Input
                      id="sl-target"
                      type="text"
                      required
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=... or your shop/landing URL"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sl-title">Label (optional)</Label>
                    <Input
                      id="sl-title"
                      type="text"
                      value={title}
                      maxLength={100}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Summer Drop Promo"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sl-slug">Custom slug (optional)</Label>
                    <div className="flex items-center rounded-xl border border-border/90 bg-background/60 px-3">
                      <span className="shrink-0 font-mono text-xs text-text-secondary">
                        /s/
                      </span>
                      <input
                        id="sl-slug"
                        type="text"
                        value={customSlug}
                        maxLength={40}
                        onChange={(e) => setCustomSlug(e.target.value)}
                        placeholder="auto-generated"
                        className="h-10 w-full bg-transparent pl-1 font-mono text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* UTM Presets */}
                <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                      UTM Parameters (optional)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {UTM_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setUtmSource(preset.source);
                            setUtmMedium(preset.medium);
                          }}
                          className="rounded-full border border-border/80 bg-background px-2.5 py-0.5 text-[10px] font-bold text-text-secondary transition-colors hover:border-emerald-500 hover:text-foreground"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <Input
                      value={utmSource}
                      onChange={(e) => setUtmSource(e.target.value)}
                      placeholder="utm_source (instagram)"
                      className="h-9 text-xs"
                    />
                    <Input
                      value={utmMedium}
                      onChange={(e) => setUtmMedium(e.target.value)}
                      placeholder="utm_medium (social)"
                      className="h-9 text-xs"
                    />
                    <Input
                      value={utmCampaign}
                      onChange={(e) => setUtmCampaign(e.target.value)}
                      placeholder="utm_campaign (launch_2026)"
                      className="h-9 text-xs"
                    />
                  </div>

                  {previewFinalUtmUrl && (
                    <p className="truncate rounded-lg bg-background/80 px-2.5 py-1.5 font-mono text-[10px] text-text-secondary">
                      Destination: {previewFinalUtmUrl}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  isLoading={isCreating}
                  className="gap-1.5 rounded-full px-6 text-xs font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Short Link</span>
                </Button>
              </form>
            </Card>

            {/* Short Links List */}
            <div className="space-y-3">
              {isLoadingLinks ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-text-secondary" />
                </div>
              ) : shortLinks.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-sm font-bold">No short links yet</p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Create your first trackable `/s/` link above for Instagram Stories, Telegram channels, or QR codes.
                  </p>
                </Card>
              ) : (
                shortLinks.map((item) => {
                  const fullShort = `${origin}/s/${item.slug}`;
                  return (
                    <Card
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-400">
                            /s/{item.slug}
                          </span>
                          {item.title && (
                            <span className="truncate text-xs font-bold text-foreground">
                              · {item.title}
                            </span>
                          )}
                          {item.utmSource && (
                            <Badge variant="outline" className="text-[9px]">
                              UTM: {item.utmSource}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 truncate font-mono text-[11px] text-text-secondary">
                          → {item.targetUrl}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold text-text-secondary">
                          <span className="inline-flex items-center gap-1">
                            <MousePointerClick className="h-3 w-3" />
                            {item.clicksCount} clicks
                          </span>
                          {item.lastClickAt && (
                            <span>
                              Last click: {new Date(item.lastClickAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyShort(item)}
                          className="h-8 gap-1 rounded-full px-3 text-[11px] font-bold"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedId === item.id ? "Copied" : "Copy"}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenQr(item)}
                          title="QR Code"
                          className="h-8 w-8 rounded-full"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </Button>
                        <a
                          href={fullShort}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-8 w-8 items-center justify-center rounded-full text-text-secondary hover:bg-surface hover:text-foreground"
                          title="Test redirect"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <Switch
                          checked={item.isEnabled}
                          onCheckedChange={() => handleToggleShortLink(item)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteShortLink(item.id)}
                          className="h-8 w-8 rounded-full text-text-secondary hover:text-red-500"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ===================================================== */}
        {/* TAB 2: TRACKING PIXELS (Meta, TikTok, GA4)            */}
        {/* ===================================================== */}
        {activeTab === "pixels" && (
          <form onSubmit={handleSavePixelsAndSeo} className="space-y-5">
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border/70 px-5 py-4">
                <h2 className="font-heading text-sm font-black tracking-tight">
                  Retargeting &amp; Analytics Pixels
                </h2>
                <p className="text-[11px] text-text-secondary">
                  Automatically fire PageView events when visitors open your public BioSpace page.
                </p>
              </div>

              <div className="space-y-5 p-5">
                {/* Meta Pixel */}
                <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <PlatformIcon platform="facebook" size={26} className="h-[26px] w-[26px] rounded-full" />
                      <div>
                        <p className="text-xs font-extrabold">Meta (Facebook &amp; Instagram) Pixel</p>
                        <p className="text-[11px] text-text-secondary">
                          Retarget visitors with Meta Ads (numeric ID, e.g. 123456789012345)
                        </p>
                      </div>
                    </div>
                    <Badge variant={metaPixelId.trim() ? "verified" : "outline"} className="text-[9px]">
                      {metaPixelId.trim() ? "CONFIGURED" : "OFF"}
                    </Badge>
                  </div>
                  <Input
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value)}
                    placeholder="123456789012345"
                    className="font-mono text-xs"
                  />
                </div>

                {/* TikTok Pixel */}
                <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <PlatformIcon platform="tiktok" size={26} className="h-[26px] w-[26px] rounded-full" />
                      <div>
                        <p className="text-xs font-extrabold">TikTok Pixel</p>
                        <p className="text-[11px] text-text-secondary">
                          Measure TikTok ad conversions (alphanumeric ID, e.g. C9ABCDEF123456)
                        </p>
                      </div>
                    </div>
                    <Badge variant={tiktokPixelId.trim() ? "verified" : "outline"} className="text-[9px]">
                      {tiktokPixelId.trim() ? "CONFIGURED" : "OFF"}
                    </Badge>
                  </div>
                  <Input
                    value={tiktokPixelId}
                    onChange={(e) => setTiktokPixelId(e.target.value)}
                    placeholder="C9ABCDEF123456"
                    className="font-mono text-xs uppercase"
                  />
                </div>

                {/* Google Analytics GA4 */}
                <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300">
                        <Globe className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">Google Analytics 4 (GA4)</p>
                        <p className="text-[11px] text-text-secondary">
                          Send real-time traffic directly to your GA4 property (e.g. G-XXXXXXXXXX)
                        </p>
                      </div>
                    </div>
                    <Badge variant={googleAnalyticsId.trim() ? "verified" : "outline"} className="text-[9px]">
                      {googleAnalyticsId.trim() ? "CONFIGURED" : "OFF"}
                    </Badge>
                  </div>
                  <Input
                    value={googleAnalyticsId}
                    onChange={(e) => setGoogleAnalyticsId(e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="font-mono text-xs uppercase"
                  />
                </div>

                <Button
                  type="submit"
                  isLoading={isSavingSettings}
                  className="gap-1.5 rounded-full px-6 text-xs font-bold"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Tracking Pixels</span>
                </Button>
              </div>
            </Card>
          </form>
        )}

        {/* ===================================================== */}
        {/* TAB 3: CUSTOM SEO & SOCIAL SHARE PREVIEW              */}
        {/* ===================================================== */}
        {activeTab === "seo" && (
          <form onSubmit={handleSavePixelsAndSeo} className="space-y-6">
            {/* Live Google & Social Preview */}
            <Card className="p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Live Search &amp; Social Share Preview
              </span>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Google Search Snippet */}
                <div className="rounded-2xl border border-border/80 bg-background p-4">
                  <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    biospace.site/{profile?.username || "creator"}
                  </p>
                  <p className="mt-1 line-clamp-1 text-base font-bold text-blue-600 dark:text-sky-400">
                    {displaySeoTitle}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-secondary">
                    {displaySeoDesc}
                  </p>
                </div>

                {/* Telegram / X OG Share Card */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-background">
                  <div className="aspect-[1.91/1] w-full overflow-hidden bg-surface/60">
                    {seoImageUrl || profile?.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={seoImageUrl || profile?.avatarUrl || ""}
                        alt="OG Preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#254f1a] text-sm font-black text-[#d2e823]">
                        BioSpace OG Card
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-xs font-extrabold">{displaySeoTitle}</p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-text-secondary">
                      {displaySeoDesc}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="seo-title">Meta Title</Label>
                  <span className="text-[10px] font-semibold text-text-secondary">
                    {seoTitle.length} / 70
                  </span>
                </div>
                <Input
                  id="seo-title"
                  value={seoTitle}
                  maxLength={70}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder={`${profile?.displayName || `@${profile?.username || "creator"}`} | Official BioSpace`}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="seo-desc">Meta Description</Label>
                  <span className="text-[10px] font-semibold text-text-secondary">
                    {seoDescription.length} / 180
                  </span>
                </div>
                <Textarea
                  id="seo-desc"
                  rows={3}
                  value={seoDescription}
                  maxLength={180}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Describe your profile for Google Search, Telegram, and Instagram previews..."
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-surface/30 p-4">
                <div>
                  <p className="text-xs font-extrabold">Custom Social Share Image (OG Image)</p>
                  <p className="text-[11px] text-text-secondary">
                    Recommended 1200 × 630 px. Shown when your link is shared in Telegram, WhatsApp, or X.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={seoImgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleOgUpload}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => seoImgInputRef.current?.click()}
                    className="gap-1.5 rounded-full text-xs font-bold"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{seoImageUrl ? "Change image" : "Upload image"}</span>
                  </Button>
                  {seoImageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSeoImageUrl(null)}
                      className="rounded-full text-xs text-red-500"
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-surface/30 p-4">
                <div>
                  <p className="text-xs font-extrabold">Hide from search engines (noindex)</p>
                  <p className="text-[11px] text-text-secondary">
                    Ask Google and Bing not to index your BioSpace page in public search results.
                  </p>
                </div>
                <Switch checked={seoNoIndex} onCheckedChange={setSeoNoIndex} />
              </div>

              <Button
                type="submit"
                isLoading={isSavingSettings}
                className="gap-1.5 rounded-full px-6 text-xs font-bold"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save SEO Settings</span>
              </Button>
            </Card>
          </form>
        )}
      </div>

      {/* QR Code Preview Modal */}
      {qrPreview && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setQrPreview(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xs rounded-[28px] bg-white p-6 text-center text-zinc-950 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setQrPreview(null)}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-heading text-base font-black">/s/{qrPreview.slug}</h3>
            <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
              {qrPreview.url}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrPreview.dataUrl}
              alt={`QR for /s/${qrPreview.slug}`}
              className="mx-auto mt-4 h-56 w-56 rounded-2xl border border-zinc-200"
            />
            <a
              href={qrPreview.dataUrl}
              download={`biospace-${qrPreview.slug}-qr.png`}
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white hover:bg-zinc-800"
            >
              Download PNG
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
