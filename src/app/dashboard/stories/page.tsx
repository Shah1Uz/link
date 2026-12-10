"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { useI18n } from "@/components/i18n-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useDashboard } from "@/context/dashboard-context";
import { cn } from "@/lib/utils";
import {
  StoryViewerModal,
  getStoryRingBackground,
  formatRelativeStoryTime,
  type StorySlideItem,
} from "@/components/profile/story-viewer-modal";
import {
  Sparkles,
  Video,
  Image as ImageIcon,
  Type,
  Upload,
  Eye,
  Heart,
  Trash2,
  Clock,
  Lock,
  ExternalLink,
  Play,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
} from "lucide-react";

const STORY_GRADIENT_PRESETS = [
  {
    id: "insta-sunset",
    name: "Instagram Sunset",
    css: "linear-gradient(135deg, #f58529 0%, #dd2a7b 50%, #8134af 100%)",
  },
  {
    id: "emerald-aurora",
    name: "Emerald Aurora",
    css: "linear-gradient(135deg, #064e3b 0%, #059669 50%, #06b6d4 100%)",
  },
  {
    id: "midnight-violet",
    name: "Midnight Violet",
    css: "linear-gradient(135deg, #1e1b4b 0%, #6d28d9 55%, #ec4899 100%)",
  },
  {
    id: "obsidian-gold",
    name: "Obsidian Gold",
    css: "linear-gradient(135deg, #09090b 0%, #27272a 55%, #b45309 100%)",
  },
  {
    id: "cyber-ocean",
    name: "Cyber Ocean",
    css: "linear-gradient(135deg, #0f172a 0%, #0284c7 55%, #22d3ee 100%)",
  },
];

function formatRemaining24h(expiresAtIso: string): string {
  const remainingMs = new Date(expiresAtIso).getTime() - Date.now();
  if (remainingMs <= 0) return "Muddati tugagan";
  const mins = Math.floor(remainingMs / 60000);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) return `${hours} soat ${remMins} daq qoldi`;
  return `${Math.max(1, remMins)} daq qoldi`;
}

export default function DashboardStoriesPage() {
  const { L } = useI18n();
  const { profile, updateProfile } = useDashboard();
  const [activeStories, setActiveStories] = useState<StorySlideItem[]>([]);
  const [expiredStories, setExpiredStories] = useState<StorySlideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Composer state
  const [mediaType, setMediaType] = useState<"VIDEO" | "IMAGE" | "TEXT">("VIDEO");
  const [mediaUrl, setMediaUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [bgGradient, setBgGradient] = useState(STORY_GRADIENT_PRESETS[0].css);
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [durationSec, setDurationSec] = useState(6);
  const [isUploading, setIsUploading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Viewer modal state
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);
  const [expandedViewersId, setExpandedViewersId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadStories = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stories", { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback({
          type: "error",
          text: data.error || "Story'larni yuklab bo'lmadi",
        });
        return;
      }
      const data = await res.json();
      const active: StorySlideItem[] = Array.isArray(data.activeStories) ? data.activeStories : [];
      const expired: StorySlideItem[] = Array.isArray(data.expiredStories) ? data.expiredStories : [];
      setActiveStories(active);
      setExpiredStories(expired);
      updateProfile({
        activeStoriesCount: active.length,
        hasActiveStories: active.length > 0,
        allStoriesViewed: active.length > 0 && active.every((s) => s.viewedByMe),
      });
    } catch {
      setFeedback({ type: "error", text: "Server bilan ulanishda xatolik" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStories();
  }, []);

  const handleFileUpload = async (file: File) => {
    setFeedback(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "story");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Faylni yuklab bo'lmadi");
      }

      setMediaUrl(data.url);
      if (file.type.startsWith("video/")) {
        setMediaType("VIDEO");
      } else if (file.type.startsWith("image/")) {
        setMediaType("IMAGE");
      }
      setFeedback({ type: "success", text: "Media muvaffaqiyatli yuklandi!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Media yuklashda xatolik" });
    } finally {
      setIsUploading(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if ((mediaType === "VIDEO" || mediaType === "IMAGE") && !mediaUrl.trim()) {
      setFeedback({
        type: "error",
        text:
          mediaType === "VIDEO"
            ? "Video fayl yuklang yoki video havola kiriting"
            : "Rasm fayl yuklang yoki rasm havola kiriting",
      });
      return;
    }

    if (mediaType === "TEXT" && !caption.trim()) {
      setFeedback({ type: "error", text: "E'lon matnini kiriting" });
      return;
    }

    setIsPublishing(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType,
          mediaUrl: mediaType === "TEXT" ? null : mediaUrl.trim(),
          caption: caption.trim() || null,
          bgGradient,
          ctaLabel: ctaLabel.trim() || null,
          ctaUrl: ctaUrl.trim() || null,
          durationSec,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Story yaratishda xatolik");
      }

      const nextActive = [data.story, ...activeStories];
      setActiveStories(nextActive);
      updateProfile({
        activeStoriesCount: nextActive.length,
        hasActiveStories: nextActive.length > 0,
        allStoriesViewed: nextActive.length > 0 && nextActive.every((s) => s.viewedByMe),
      });

      setMediaUrl("");
      setCaption("");
      setCtaLabel("");
      setCtaUrl("");
      setFeedback({
        type: "success",
        text: "24 soatlik Story joylandi! Profilingiz avatari atrofida rangli halqa paydo bo'ldi.",
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Story joylanmadi" });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    setDeletingId(storyId);
    try {
      const res = await fetch(`/api/stories/${storyId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "O'chirishda xatolik");
      }
      const nextActive = activeStories.filter((s) => s.id !== storyId);
      const nextExpired = expiredStories.filter((s) => s.id !== storyId);
      setActiveStories(nextActive);
      setExpiredStories(nextExpired);
      updateProfile({
        activeStoriesCount: nextActive.length,
        hasActiveStories: nextActive.length > 0,
        allStoriesViewed: nextActive.length > 0 && nextActive.every((s) => s.viewedByMe),
      });
      setFeedback({ type: "success", text: "Story o'chirildi" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Story o'chirilmadi" });
    } finally {
      setDeletingId(null);
    }
  };

  const username = profile?.username || "creator";
  const displayName = profile?.displayName || `@${username}`;
  const allStoriesViewed =
    activeStories.length > 0 && activeStories.every((s) => s.viewedByMe);

  return (
    <div>
      <DashboardHeader
        title={L("Story (24 soatlik e'lon va video)", "Истории (24ч объявления и видео)", "Stories (24h Updates & Video)")}
        description={L(
          "Avatar atrofida Instagram’dagi kabi rangli halqa bilan tezkor murojaat yoki e'lon joylang.",
          "Публикуйте быстрые видео, фото или объявления с цветным кольцом вокруг аватара, как в Instagram.",
          "Post quick 24-hour video updates, photos, or announcements with an Instagram-style ring around your avatar."
        )}
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Top Live Ring Summary + Strict Access Gate Notice */}
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <Card className="flex flex-wrap items-center justify-between gap-4 border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={activeStories.length === 0}
                onClick={() => {
                  if (activeStories.length > 0) {
                    setViewerInitialIndex(0);
                    setViewerOpen(true);
                  }
                }}
                className={cn(
                  "relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full p-[3px] transition-transform",
                  activeStories.length > 0
                    ? "cursor-pointer hover:scale-105"
                    : "cursor-default bg-zinc-800"
                )}
                style={
                  activeStories.length > 0
                    ? { background: getStoryRingBackground(allStoriesViewed) }
                    : undefined
                }
              >
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-zinc-950 bg-zinc-900">
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-lg font-extrabold text-white">
                      {username.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                {activeStories.length > 0 && (
                  <span
                    className={cn(
                      "absolute -bottom-1 rounded-full border border-zinc-950 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider",
                      allStoriesViewed
                        ? "bg-zinc-800 text-zinc-300"
                        : "bg-gradient-to-r from-pink-500 to-amber-500 text-white"
                    )}
                  >
                    {allStoriesViewed ? "KO'RILDI" : "LIVE"}
                  </span>
                )}
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-white">{displayName}</h2>
                  <Badge variant={activeStories.length > 0 ? "default" : "secondary"}>
                    {activeStories.length > 0
                      ? `${activeStories.length} ta faol Story`
                      : "Faol Story yo'q"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {activeStories.length > 0
                    ? "Profil sahifangizdagi avatar atrofida Instagram uslubidagi rangli halqa yonib turibdi."
                    : "Hozircha faol 24 soatlik Story yo'q. Pastdan yangisini qo'shing!"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeStories.length > 0 && (
                <Button
                  type="button"
                  onClick={() => {
                    setViewerInitialIndex(0);
                    setViewerOpen(true);
                  }}
                  className="bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 font-bold text-white hover:opacity-95"
                >
                  <Play className="mr-2 h-4 w-4" />
                  Story&apos;ni ochish
                </Button>
              )}
              {profile?.username && (
                <Link href={`/${profile.username}`} target="_blank">
                  <Button type="button" variant="outline" size="sm">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    Profil
                  </Button>
                </Link>
              )}
            </div>
          </Card>

          <Card className="flex items-start gap-3 border-emerald-500/25 bg-emerald-500/5 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Faqat to&apos;liq ro&apos;yxatdan o&apos;tganlar ko&apos;radi
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Mehmonlar yoki ro&apos;yxatdan to&apos;liq o&apos;tmagan foydalanuvchilar Story&apos;ni
                ocha olmaydi. Story&apos;ni ko&apos;rgan va ❤️ like bosgan har bir akount shu yerda
                @username bilan ko&apos;rinadi.
              </p>
            </div>
          </Card>
        </div>

        {feedback && (
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold",
              feedback.type === "success"
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/35 bg-rose-500/10 text-rose-300"
            )}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.05fr_1.35fr]">
          {/* Left Column: Composer Studio */}
          <Card className="border-white/10 bg-zinc-900/60 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-pink-400" />
              <h3 className="text-base font-extrabold text-white">Yangi 24h Story joylash</h3>
            </div>

            {/* Type Selector */}
            <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-zinc-950/70 p-1.5">
              {(
                [
                  { id: "VIDEO", label: "Video", icon: Video },
                  { id: "IMAGE", label: "Rasm", icon: ImageIcon },
                  { id: "TEXT", label: "Matnli e'lon", icon: Type },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mediaType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMediaType(tab.id)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-all",
                      active
                        ? "bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handlePublish} className="space-y-4">
              {mediaType !== "TEXT" ? (
                <div className="space-y-3">
                  <Label className="text-xs font-bold text-zinc-300">
                    {mediaType === "VIDEO" ? "Video fayl yuklash" : "Rasm fayl yuklash"}
                  </Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={mediaType === "VIDEO" ? "video/*" : "image/*"}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(file);
                      e.target.value = "";
                    }}
                  />

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="shrink-0"
                    >
                      {isUploading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4" />
                      )}
                      {isUploading
                        ? "Yuklanmoqda..."
                        : mediaType === "VIDEO"
                          ? "Video tanlash"
                          : "Rasm tanlash"}
                    </Button>
                    <Input
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder={
                        mediaType === "VIDEO"
                          ? "yoki video havolasini kiriting (https://...)"
                          : "yoki rasm havolasini kiriting (https://...)"
                      }
                      className="bg-zinc-950/60"
                    />
                  </div>

                  {/* Mini 9:16 Preview */}
                  {mediaUrl.trim() && (
                    <div className="mx-auto aspect-[9/14] w-44 overflow-hidden rounded-2xl border border-white/15 bg-black shadow-lg">
                      {mediaType === "VIDEO" ? (
                        <video
                          src={mediaUrl}
                          controls
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={mediaUrl}
                          alt="Story preview"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Label className="text-xs font-bold text-zinc-300">Fon gradienti</Label>
                  <div className="flex flex-wrap gap-2">
                    {STORY_GRADIENT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBgGradient(preset.css)}
                        title={preset.name}
                        className={cn(
                          "h-9 w-9 rounded-full border-2 transition-transform hover:scale-105",
                          bgGradient === preset.css
                            ? "scale-110 border-white shadow-lg"
                            : "border-white/20"
                        )}
                        style={{ background: preset.css }}
                      />
                    ))}
                  </div>

                  <div
                    className="mx-auto flex aspect-[9/14] w-44 items-center justify-center rounded-2xl border border-white/15 p-4 text-center shadow-xl"
                    style={{ background: bgGradient }}
                  >
                    <p className="line-clamp-6 break-words text-sm font-black leading-snug text-white drop-shadow">
                      {caption.trim() || "Bu yerga muhim e'lon yoki murojaatingiz chiqadi"}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="story-caption" className="text-xs font-bold text-zinc-300">
                  {mediaType === "TEXT" ? "E'lon matni *" : "Izoh / sarlavha (ixtiyoriy)"}
                </Label>
                <textarea
                  id="story-caption"
                  rows={3}
                  maxLength={280}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    mediaType === "TEXT"
                      ? "Masalan: Bugun 20:00 da yopiq darsimiz boshlanadi! Pastdagi havoladan qo'shiling."
                      : "Video yoki rasm ustiga yozuv qo'shing..."
                  }
                  className="w-full rounded-xl border border-white/15 bg-zinc-950/60 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-pink-400 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="story-cta-label" className="text-xs font-bold text-zinc-300">
                    Tugma nomi (ixtiyoriy)
                  </Label>
                  <Input
                    id="story-cta-label"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="Masalan: Batafsil"
                    maxLength={40}
                    className="bg-zinc-950/60"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="story-cta-url" className="text-xs font-bold text-zinc-300">
                    Tugma havolasi (ixtiyoriy)
                  </Label>
                  <Input
                    id="story-cta-url"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://t.me/..."
                    className="bg-zinc-950/60"
                  />
                </div>
              </div>

              {mediaType !== "VIDEO" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-zinc-300">Ko&apos;rsatish davomiyligi</Label>
                  <div className="flex gap-2">
                    {[5, 7, 10, 15].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setDurationSec(sec)}
                        className={cn(
                          "rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors",
                          durationSec === sec
                            ? "border-pink-400/50 bg-pink-500/20 text-pink-200"
                            : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                        )}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={isPublishing || isUploading}
                className="h-11 w-full rounded-xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01]"
              >
                {isPublishing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                {isPublishing ? "Joylanmoqda..." : "24 soatlik Story joylash"}
              </Button>
            </form>
          </Card>

          {/* Right Column: Active Stories & Viewers/Likes Accounts */}
          <div className="space-y-5">
            <Card className="border-white/10 bg-zinc-900/60 p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-base font-extrabold text-white">
                    Faol Story&apos;lar ({activeStories.length})
                  </h3>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12 text-zinc-400">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  <span className="text-xs font-semibold">Yuklanmoqda...</span>
                </div>
              ) : activeStories.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="Faol 24h Story mavjud emas"
                  description="Chapdagi forma orqali video murojaat, rasm yoki rangli e'lon joylasangiz, profilingiz avatarida Instagram halqasi yonadi."
                />
              ) : (
                <div className="space-y-3.5">
                  {activeStories.map((story, idx) => {
                    const viewers = story.viewers || [];
                    const isExpanded = expandedViewersId === story.id;
                    return (
                      <div
                        key={story.id}
                        className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 transition-colors hover:border-white/20"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3.5">
                            {/* Mini Thumbnail Trigger */}
                            <button
                              type="button"
                              onClick={() => {
                                setViewerInitialIndex(idx);
                                setViewerOpen(true);
                              }}
                              className="group relative h-20 w-14 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black"
                              style={
                                story.mediaType === "TEXT"
                                  ? { background: story.bgGradient || undefined }
                                  : undefined
                              }
                            >
                              {story.mediaType === "VIDEO" && story.mediaUrl ? (
                                <video
                                  src={story.mediaUrl}
                                  muted
                                  playsInline
                                  className="h-full w-full object-cover"
                                />
                              ) : story.mediaType === "IMAGE" && story.mediaUrl ? (
                                <img
                                  src={story.mediaUrl}
                                  alt="Story"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center px-1 text-[8px] font-bold leading-tight text-white">
                                  {story.caption?.slice(0, 32)}
                                </span>
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                                <Play className="h-5 w-5 fill-white text-white" />
                              </span>
                            </button>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary" className="text-[10px] font-bold">
                                  {story.mediaType}
                                </Badge>
                                <span className="text-[11px] font-semibold text-emerald-400">
                                  {formatRemaining24h(story.expiresAt)}
                                </span>
                              </div>
                              <p className="line-clamp-2 text-xs font-semibold text-white">
                                {story.caption || "Izohsiz Story"}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedViewersId(isExpanded ? null : story.id)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:bg-white/10"
                                >
                                  <Eye className="h-3.5 w-3.5 text-emerald-400" />
                                  <span>{story.viewsCount} ta ko&apos;rdi</span>
                                </button>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300">
                                  <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                                  <span>{story.likesCount} ta like</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setExpandedViewersId(isExpanded ? null : story.id)
                              }
                            >
                              <Users className="mr-1.5 h-3.5 w-3.5" />
                              Kimlar ko&apos;rdi
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={deletingId === story.id}
                              onClick={() => void handleDeleteStory(story.id)}
                              className="text-rose-400 hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              {deletingId === story.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* Viewers & Likers Account List */}
                        {isExpanded && (
                          <div className="mt-4 border-t border-white/10 pt-3">
                            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                              Ko&apos;rgan va like bosgan akountlar ({viewers.length})
                            </p>
                            {viewers.length === 0 ? (
                              <p className="py-3 text-xs text-zinc-500">
                                Hali hech qanday ro&apos;yxatdan o&apos;tgan akount ko&apos;rmagan.
                              </p>
                            ) : (
                              <div className="grid gap-2 sm:grid-cols-2">
                                {viewers.map((v) => (
                                  <Link
                                    key={v.userId}
                                    href={`/${v.username}`}
                                    target="_blank"
                                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 transition-colors hover:bg-white/[0.08]"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-zinc-800">
                                        {v.avatarUrl ? (
                                          <img
                                            src={v.avatarUrl}
                                            alt={v.username}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                                            {v.username.slice(0, 1).toUpperCase()}
                                          </div>
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-white">
                                          {v.displayName}
                                        </p>
                                        <p className="truncate text-[10px] text-zinc-400">
                                          @{v.username} · {formatRelativeStoryTime(v.viewedAt)}
                                        </p>
                                      </div>
                                    </div>
                                    {v.liked && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                                        <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                                        Like
                                      </span>
                                    )}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Expired Archive Summary */}
            {expiredStories.length > 0 && (
              <Card className="border-white/10 bg-zinc-900/40 p-5">
                <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                  Muddati tugagan Story&apos;lar ({expiredStories.length})
                </h4>
                <div className="space-y-2">
                  {expiredStories.slice(0, 5).map((story) => (
                    <div
                      key={story.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-zinc-950/50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-zinc-300">
                          {story.caption || `${story.mediaType} Story`}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          👁️ {story.viewsCount} ta ko&apos;rdi · ❤️ {story.likesCount} ta like ·{" "}
                          {formatRelativeStoryTime(story.createdAt)} oldin
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDeleteStory(story.id)}
                        className="h-7 px-2 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Owner Story Viewer Modal */}
      <StoryViewerModal
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        creator={{
          username,
          displayName: profile?.displayName,
          avatarUrl: profile?.avatarUrl,
          verified: Boolean(profile?.verified),
          vipBadge: Boolean(profile?.vipBadge),
          badgeEmoji: profile?.badgeEmoji || null,
        }}
        stories={activeStories}
        isOwner={true}
        initialIndex={viewerInitialIndex}
        onStoriesChange={(next) => {
          setActiveStories(next);
          updateProfile({
            activeStoriesCount: next.length,
            hasActiveStories: next.length > 0,
            allStoriesViewed: next.length > 0 && next.every((s) => s.viewedByMe),
          });
        }}
        onDeleteStory={handleDeleteStory}
      />
    </div>
  );
}
