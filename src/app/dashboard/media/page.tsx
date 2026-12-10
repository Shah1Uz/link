"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useDashboard, broadcastRealtimeUpdate } from "@/context/dashboard-context";
import { PublicMediaGallery } from "@/components/profile/public-media-gallery";
import {
  DEFAULT_MEDIA_SETTINGS,
  MEDIA_ASPECT_OPTIONS,
  MEDIA_INTERVAL_OPTIONS,
  MEDIA_LAYOUT_OPTIONS,
  MEDIA_RADIUS_OPTIONS,
  detectMediaType,
  type MediaGalleryAspectId,
  type MediaGalleryItem,
  type MediaGalleryLayoutId,
  type MediaGallerySettings,
  type MediaItemType,
} from "@/lib/media-gallery";
import { cn } from "@/lib/utils";

const DEMO_PREVIEW_ITEMS: MediaGalleryItem[] = [
  {
    id: "demo-1",
    type: "image",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&auto=format&fit=crop&q=80",
    caption: "Sizning rasm va videolaringiz shu ko'rinishda chiqadi",
    isEnabled: true,
    position: 0,
  },
  {
    id: "demo-2",
    type: "image",
    url: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=600&auto=format&fit=crop&q=80",
    caption: "Burchaklari yumshoq border-radius bilan",
    isEnabled: true,
    position: 1,
  },
  {
    id: "demo-3",
    type: "image",
    url: "https://images.unsplash.com/photo-1614850523296-d8c1af93d400?w=600&auto=format&fit=crop&q=80",
    caption: "Bosing va to'liq ekranda ko'ring",
    isEnabled: true,
    position: 2,
  },
];

async function compressImageForGallery(file: File): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const lower = file.name.toLowerCase();
  // Keep animated GIFs and vector SVGs untouched
  if (file.type === "image/gif" || file.type === "image/svg+xml" || /\.(gif|svg)$/.test(lower)) {
    return null;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const maxDim = 1440;
        let { naturalWidth: w, naturalHeight: h } = img;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);

        let dataUrl = canvas.toDataURL("image/webp", 0.82);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.84);
        }
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

async function captureVideoPoster(file: File): Promise<string | null> {
  if (typeof window === "undefined") return null;
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const finish = (val: string | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), 3500);
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.15, (video.duration || 1) * 0.05);
      } catch {
        window.clearTimeout(timer);
        finish(null);
      }
    };

    video.onseeked = () => {
      try {
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 640;
        const maxDim = 720;
        const ratio = Math.min(1, maxDim / Math.max(vw, vh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(vw * ratio));
        canvas.height = Math.max(1, Math.round(vh * ratio));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          let poster = canvas.toDataURL("image/webp", 0.76);
          if (!poster.startsWith("data:image/webp")) {
            poster = canvas.toDataURL("image/jpeg", 0.78);
          }
          window.clearTimeout(timer);
          finish(poster);
          return;
        }
      } catch {}
      window.clearTimeout(timer);
      finish(null);
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };
    video.src = objectUrl;
  });
}

export default function DashboardMediaPage() {
  const { L } = useI18n();
  const { profile, updateProfile, setMediaItems } = useDashboard();

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [addingItem, setAddingItem] = useState(false);

  const [settings, setSettings] = useState<MediaGallerySettings>(DEFAULT_MEDIA_SETTINGS);
  const [items, setItems] = useState<MediaGalleryItem[]>([]);

  // Add media form state
  const [addMode, setAddMode] = useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = useState("");
  const [urlType, setUrlType] = useState<MediaItemType>("image");
  const [captionInput, setCaptionInput] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [dragOver, setDragOver] = useState(false);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<MediaGalleryItem | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editLink, setEditLink] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const syncRealtime = useCallback(
    (nextSettings?: Partial<MediaGallerySettings>, nextItems?: MediaGalleryItem[]) => {
      if (nextSettings) {
        updateProfile(nextSettings as any);
        broadcastRealtimeUpdate({ type: "PROFILE_UPDATED", profile: nextSettings });
      }
      if (nextItems) {
        setMediaItems(nextItems);
        broadcastRealtimeUpdate({ type: "MEDIA_UPDATED", mediaItems: nextItems });
      }
    },
    [updateProfile, setMediaItems]
  );

  const loadMedia = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/media", { cache: "no-store" });
      if (!res.ok) throw new Error("Media yuklanmadi");
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.items)) setItems(data.items);
    } catch {
      toast.error("Media galereyani yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const saveSettings = async (patch: Partial<MediaGallerySettings>, silent = false) => {
    const merged = { ...settings, ...patch };
    setSettings(merged);
    setSavingSettings(true);
    try {
      const res = await fetch("/api/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "settings", ...merged }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Saqlashda xatolik");
      if (data.settings) setSettings(data.settings);
      syncRealtime(data.settings || merged);
      if (!silent) toast.success("Galereya dizayni saqlandi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setSavingSettings(false);
    }
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadingFile(true);
    const captionForSingle = files.length === 1 ? captionInput.trim() || null : null;
    const linkForSingle = files.length === 1 ? linkInput.trim() || null : null;

    try {
      const uploadedItems = await Promise.all(
        files.map(async (file): Promise<MediaGalleryItem | null> => {
          const isVideo =
            file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
          const isImage =
            file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
          if (!isVideo && !isImage) {
            toast.error(
              `${file.name}: faqat rasm (JPG/PNG/WEBP/GIF) yoki video (MP4/WEBM) ruxsat etilgan`
            );
            return null;
          }

          let finalUrl: string | null = null;
          let posterUrl: string | null = null;

          if (isImage) {
            // Fast path: compress photo client-side to ~150KB WebP and save in 1 single request
            const compressed = await compressImageForGallery(file);
            if (compressed && compressed.length < 2_500_000) {
              finalUrl = compressed;
            }
          } else if (isVideo) {
            // Capture crisp lightweight first-frame poster while uploading video
            posterUrl = await captureVideoPoster(file);
          }

          if (!finalUrl) {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("purpose", "media_gallery");

            const uploadRes = await fetch("/api/upload", {
              method: "POST",
              body: formData,
            });
            const uploadJson = await uploadRes.json();
            if (!uploadRes.ok || !uploadJson.url) {
              toast.error(uploadJson.error || `${file.name} yuklanmadi`);
              return null;
            }
            finalUrl = uploadJson.url;
          }

          const createRes = await fetch("/api/media", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: isVideo ? "video" : "image",
              url: finalUrl,
              posterUrl,
              caption: captionForSingle,
              linkUrl: linkForSingle,
            }),
          });
          const createJson = await createRes.json();
          if (!createRes.ok || !createJson.item) {
            toast.error(createJson.error || "Mediani saqlab bo'lmadi");
            return null;
          }

          return createJson.item as MediaGalleryItem;
        })
      );

      const created = uploadedItems.filter((it): it is MediaGalleryItem => Boolean(it));
      if (created.length > 0) {
        const latestItems = [...items, ...created];
        setItems(latestItems);
        if (!settings.mediaGalleryEnabled) {
          setSettings((prev) => ({ ...prev, mediaGalleryEnabled: true }));
        }
        setCaptionInput("");
        setLinkInput("");
        syncRealtime({ mediaGalleryEnabled: true }, latestItems);
        toast.success(
          created.length === 1
            ? "Media tezda optimallashtirilib qo'shildi!"
            : `${created.length} ta media muvaffaqiyatli qo'shildi!`
        );
      }
    } catch (err: any) {
      toast.error(err.message || "Yuklashda xatolik yuz berdi");
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      toast.error("Rasm yoki video havolasini kiriting");
      return;
    }

    setAddingItem(true);
    try {
      const detected = detectMediaType(cleanUrl, urlType);
      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: detected,
          url: cleanUrl,
          caption: captionInput.trim() || null,
          linkUrl: linkInput.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Qo'shishda xatolik");

      const nextItems = [...items, json.item];
      setItems(nextItems);
      setUrlInput("");
      setCaptionInput("");
      setLinkInput("");
      syncRealtime({ mediaGalleryEnabled: true }, nextItems);
      toast.success("Media galereyaga qo'shildi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setAddingItem(false);
    }
  };

  const handleToggleItemVisibility = async (item: MediaGalleryItem) => {
    const nextEnabled = !item.isEnabled;
    const optimistic = items.map((it) =>
      it.id === item.id ? { ...it, isEnabled: nextEnabled } : it
    );
    setItems(optimistic);
    try {
      const res = await fetch("/api/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_item", id: item.id, isEnabled: nextEnabled }),
      });
      if (!res.ok) throw new Error("Saqlanmadi");
      syncRealtime(undefined, optimistic);
    } catch {
      setItems(items);
      toast.error("Holatni o'zgartirib bo'lmadi");
    }
  };

  const handleMoveItem = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setItems(reordered);

    try {
      const res = await fetch("/api/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reorder",
          orderedIds: reordered.map((i) => i.id),
        }),
      });
      if (!res.ok) throw new Error("Tartib saqlanmadi");
      syncRealtime(undefined, reordered);
    } catch {
      setItems(items);
      toast.error("Tartibni saqlab bo'lmadi");
    }
  };

  const handleDeleteItem = async (id: string) => {
    const prev = items;
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    try {
      const res = await fetch(`/api/media?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("O'chirilmadi");
      syncRealtime(undefined, next);
      toast.success("Media o'chirildi");
    } catch {
      setItems(prev);
      toast.error("Mediani o'chirib bo'lmadi");
    }
  };

  const handleSaveItemEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingItem(true);
    try {
      const res = await fetch("/api/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_item",
          id: editingItem.id,
          caption: editCaption,
          linkUrl: editLink,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Yangilanmadi");
      const next = items.map((i) => (i.id === editingItem.id ? json.item : i));
      setItems(next);
      setEditingItem(null);
      syncRealtime(undefined, next);
      toast.success("Media ma'lumotlari yangilandi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setSavingItem(false);
    }
  };

  const radiusNum = parseInt(settings.mediaGalleryRadius, 10) || 24;
  const previewItems = items.filter((i) => i.isEnabled).length > 0 ? items : DEMO_PREVIEW_ITEMS;

  return (
    <div className="space-y-6 pb-20">
      <DashboardHeader
        title={L("Rasm va Videolar (Media Galereya)", "Фото и Видео (Медиа-галерея)", "Photos & Videos (Media Gallery)")}
        description={L(
          "Bio sahifangizga yumshoq border-radius'li chiroyli rasm va video bloklari qo'shing — Bento, Grid, Slayder yoki Katta Feed ko'rinishida.",
          "Добавьте стильные фото и видео на вашу страницу в форматах Bento, Сетка, Слайдер или Лента.",
          "Add sleek photo and video blocks to your bio page in Bento, Grid, Slider, or Large Feed layouts."
        )}
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
          </div>
        ) : (
          <>
            {/* Top Grid: Style Controls + Live Preview */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: Settings & Upload */}
              <div className="space-y-5 lg:col-span-7">
                {/* Master Enable + Section Title */}
                <Card className="space-y-4 border-emerald-500/20 p-5">
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/40 p-3.5">
                    <div>
                      <p className="font-heading text-sm font-bold text-foreground">
                        Bio sahifada Media Galereyani ko&apos;rsatish
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        Yoqilsa, yuklangan rasm va videolaringiz profilingizda chiroyli ko&apos;rinadi.
                      </p>
                    </div>
                    <Switch
                      checked={settings.mediaGalleryEnabled}
                      onCheckedChange={(checked) =>
                        saveSettings({ mediaGalleryEnabled: checked }, true)
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Bo&apos;lim sarlavhasi</label>
                      <Input
                        value={settings.mediaGalleryTitle}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, mediaGalleryTitle: e.target.value }))
                        }
                        placeholder="Masalan: Portfolio, Galereya, Reels..."
                        maxLength={50}
                        className="h-10 rounded-xl text-xs"
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <Button
                        type="button"
                        onClick={() => saveSettings({})}
                        disabled={savingSettings}
                        className="h-10 flex-1 gap-1.5 rounded-xl text-xs font-bold"
                      >
                        {savingSettings ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Dizaynni saqlash</span>
                      </Button>
                      {profile?.username && (
                        <Link
                          href={`/${profile.username}`}
                          target="_blank"
                          className="inline-flex h-10 items-center gap-1 rounded-xl border border-border px-3 text-xs font-bold text-text-secondary hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Layout + Border Radius + Aspect Ratio Customizer */}
                <Card className="space-y-5 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LayoutGrid className="h-4 w-4 text-emerald-500" />
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        UI/UX Ko&apos;rinish & Border-Radius
                      </h3>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      radius: {settings.mediaGalleryRadius}
                    </span>
                  </div>

                  {/* Layout Picker */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {MEDIA_LAYOUT_OPTIONS.map((opt) => {
                      const active = settings.mediaGalleryLayout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            saveSettings({ mediaGalleryLayout: opt.id as MediaGalleryLayoutId }, true)
                          }
                          className={cn(
                            "flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all",
                            active
                              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40"
                              : "border-border/80 bg-surface/40 hover:border-foreground/30"
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-foreground">{opt.label}</span>
                            {opt.isCarousel && (
                              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                                Karusel
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] leading-snug text-text-secondary">
                            {opt.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Carousel-Specific Controls (Autoplay & Speed) */}
                  {(settings.mediaGalleryLayout === "carousel" ||
                    settings.mediaGalleryLayout === "coverflow") && (
                    <div className="space-y-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-extrabold text-foreground">
                            Karusel avto-aylanishi
                          </p>
                          <p className="text-[11px] text-text-secondary">
                            Rasm va videolar belgilangan soniyada o&apos;zi silliq almashib turadi (sichqoncha yoki barmoq tegsa to&apos;xtaydi).
                          </p>
                        </div>
                        <Switch
                          checked={settings.mediaGalleryAutoplay}
                          onCheckedChange={(checked) =>
                            saveSettings({ mediaGalleryAutoplay: checked }, true)
                          }
                        />
                      </div>

                      {settings.mediaGalleryAutoplay && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-emerald-500/15 pt-3">
                          <span className="text-[11px] font-bold text-text-secondary">
                            Slayd tezligi:
                          </span>
                          {MEDIA_INTERVAL_OPTIONS.map((opt) => {
                            const active = settings.mediaGalleryInterval === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  saveSettings({ mediaGalleryInterval: opt.value }, true)
                                }
                                className={cn(
                                  "rounded-full border px-3 py-1 text-[11px] font-bold transition-all",
                                  active
                                    ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                                    : "border-border bg-card text-text-secondary hover:text-foreground"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Border Radius Slider + Presets */}
                  <div className="space-y-2.5 rounded-2xl border border-border/80 bg-surface/35 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">
                        Burchak yumaloqligi (Border Radius)
                      </span>
                      <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                        {radiusNum}px
                      </span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={44}
                      step={2}
                      value={radiusNum}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          mediaGalleryRadius: `${e.target.value}px`,
                        }))
                      }
                      onMouseUp={() => saveSettings({}, true)}
                      onTouchEnd={() => saveSettings({}, true)}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {MEDIA_RADIUS_OPTIONS.map((opt) => {
                        const active = settings.mediaGalleryRadius === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => saveSettings({ mediaGalleryRadius: opt.value }, true)}
                            className={cn(
                              "inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-bold transition-all",
                              active
                                ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-xs"
                                : "border-border bg-card text-text-secondary hover:text-foreground"
                            )}
                            style={{ borderRadius: Math.min(opt.px, 20) }}
                          >
                            <span
                              className="h-3.5 w-3.5 border-2 border-current"
                              style={{ borderRadius: Math.min(opt.px / 3, 9) }}
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Aspect Ratio Picker */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-foreground">Karta nisbati (Aspect Ratio)</span>
                    <div className="grid grid-cols-3 gap-2">
                      {MEDIA_ASPECT_OPTIONS.map((opt) => {
                        const active = settings.mediaGalleryAspect === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              saveSettings({ mediaGalleryAspect: opt.id as MediaGalleryAspectId }, true)
                            }
                            className={cn(
                              "rounded-xl border px-3 py-2 text-xs font-bold transition-all",
                              active
                                ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-border bg-card text-text-secondary hover:text-foreground"
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </Card>

                {/* Add Media Card (Upload or URL) */}
                <Card className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-emerald-500" />
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        Yangi rasm yoki video qo&apos;shish
                      </h3>
                    </div>
                    <div className="inline-flex rounded-xl border border-border bg-surface/60 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setAddMode("upload")}
                        className={cn(
                          "rounded-lg px-3 py-1 transition-colors",
                          addMode === "upload"
                            ? "bg-foreground text-background"
                            : "text-text-secondary hover:text-foreground"
                        )}
                      >
                        Fayl yuklash
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddMode("url")}
                        className={cn(
                          "rounded-lg px-3 py-1 transition-colors",
                          addMode === "url"
                            ? "bg-foreground text-background"
                            : "text-text-secondary hover:text-foreground"
                        )}
                      >
                        Havola (URL)
                      </button>
                    </div>
                  </div>

                  {/* Optional caption & link before uploading */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      value={captionInput}
                      onChange={(e) => setCaptionInput(e.target.value)}
                      placeholder="Izoh / Sarlavha (ixtiyoriy)"
                      maxLength={140}
                      className="h-10 rounded-xl text-xs"
                    />
                    <Input
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value)}
                      placeholder="Bosilganda ochiladigan havola (ixtiyoriy)"
                      className="h-10 rounded-xl text-xs"
                    />
                  </div>

                  {addMode === "upload" ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        if (e.dataTransfer.files?.length) {
                          uploadFiles(e.dataTransfer.files);
                        }
                      }}
                      onClick={() => !uploadingFile && fileInputRef.current?.click()}
                      className={cn(
                        "flex cursor-pointer flex-col items-center justify-center gap-2.5 border-2 border-dashed p-7 text-center transition-all",
                        dragOver
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-border/80 bg-surface/40 hover:border-emerald-500/50 hover:bg-surface/70"
                      )}
                      style={{ borderRadius: settings.mediaGalleryRadius }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,video/mp4,video/webm,video/quicktime"
                        onChange={(e) => {
                          if (e.target.files?.length) uploadFiles(e.target.files);
                        }}
                        className="hidden"
                      />
                      {uploadingFile ? (
                        <>
                          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                          <p className="text-xs font-bold text-foreground">
                            Yuklanmoqda, biroz kuting...
                          </p>
                        </>
                      ) : (
                        <>
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <Upload className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-foreground">
                              Rasm yoki video tanlang (yoki shu yerga tashlang)
                            </p>
                            <p className="mt-0.5 text-[11px] text-text-secondary">
                              JPG, PNG, WEBP, GIF, MP4, WEBM · Bir nechta faylni birga yuklash mumkin
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleAddByUrl} className="space-y-3">
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <Input
                          value={urlInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setUrlInput(val);
                            setUrlType(detectMediaType(val));
                          }}
                          placeholder="https://... (rasm yoki .mp4 video havolasi)"
                          className="h-11 flex-1 rounded-xl text-xs"
                        />
                        <div className="inline-flex h-11 shrink-0 items-center rounded-xl border border-border bg-surface/60 p-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setUrlType("image")}
                            className={cn(
                              "inline-flex h-full items-center gap-1 rounded-lg px-3",
                              urlType === "image"
                                ? "bg-emerald-500 text-zinc-950"
                                : "text-text-secondary"
                            )}
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            <span>Rasm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setUrlType("video")}
                            className={cn(
                              "inline-flex h-full items-center gap-1 rounded-lg px-3",
                              urlType === "video"
                                ? "bg-emerald-500 text-zinc-950"
                                : "text-text-secondary"
                            )}
                          >
                            <Film className="h-3.5 w-3.5" />
                            <span>Video</span>
                          </button>
                        </div>
                      </div>
                      <Button
                        type="submit"
                        disabled={addingItem}
                        className="h-11 w-full gap-2 rounded-xl text-xs font-bold sm:w-auto sm:px-6"
                      >
                        {addingItem ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        <span>Galereyaga qo&apos;shish</span>
                      </Button>
                    </form>
                  )}
                </Card>
              </div>

              {/* Right: Live Bio Preview Card */}
              <div className="lg:col-span-5">
                <Card className="sticky top-20 overflow-hidden border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-5 text-white">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                      <span>
                        Jonli ko&apos;rinish ({settings.mediaGalleryEnabled ? "FAOL" : "YASHIRIN"})
                      </span>
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300">
                      {items.length > 0 ? `${items.length} ta media` : "Demo ko'rinish"}
                    </span>
                  </div>

                  <div className="mx-auto max-w-md">
                    <PublicMediaGallery
                      items={previewItems}
                      title={settings.mediaGalleryTitle}
                      layout={settings.mediaGalleryLayout}
                      radius={settings.mediaGalleryRadius}
                      aspect={settings.mediaGalleryAspect}
                      autoplay={settings.mediaGalleryAutoplay}
                      intervalSec={settings.mediaGalleryInterval}
                      textColor="#ffffff"
                      surfaceColor="rgba(255,255,255,0.1)"
                      borderColor="rgba(255,255,255,0.16)"
                    />
                  </div>

                  <p className="mt-4 text-center text-[10.5px] text-zinc-400">
                    Har bir rasm/video ustiga bosib to&apos;liq ekranli Lightbox&apos;ni sinab ko&apos;ring
                  </p>
                </Card>
              </div>
            </div>

            {/* Uploaded Media Manager */}
            <Card className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Images className="h-4 w-4 text-emerald-500" />
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    Yuklangan rasm va videolar ({items.length} / 24)
                  </h3>
                </div>
                {items.length > 0 && (
                  <span className="text-[11px] text-text-secondary">
                    Birinchi element Bento rejimida katta hero karta bo&apos;lib ko&apos;rinadi
                  </span>
                )}
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center">
                  <p className="text-sm font-bold text-foreground">Hozircha media yuklanmagan</p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Yuqoridan rasm yoki video yuklang — u darhol bio sahifangizda ko&apos;rinadi.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className={cn(
                        "group flex flex-col overflow-hidden border border-border/80 bg-surface/40 transition-all",
                        !item.isEnabled && "opacity-60"
                      )}
                      style={{ borderRadius: `min(${settings.mediaGalleryRadius}, 24px)` }}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                        {item.type === "video" ? (
                          <video
                            src={item.url}
                            muted
                            loop
                            autoPlay
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={item.url}
                            alt={item.caption || "Media"}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          <span className="rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-md">
                            #{idx + 1} · {item.type === "video" ? "VIDEO" : "RASM"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                        <div className="space-y-1">
                          <p className="line-clamp-2 text-xs font-bold text-foreground">
                            {item.caption || "Izohsiz media"}
                          </p>
                          {item.linkUrl && (
                            <p className="flex items-center gap-1 truncate text-[11px] text-emerald-600 dark:text-emerald-400">
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">{item.linkUrl}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1.5 border-t border-border/60 pt-2.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveItem(idx, -1)}
                              aria-label="Yuqoriga"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-foreground disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === items.length - 1}
                              onClick={() => handleMoveItem(idx, 1)}
                              aria-label="Pastga"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-foreground disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setEditCaption(item.caption || "");
                                setEditLink(item.linkUrl || "");
                              }}
                              aria-label="Tahrirlash"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleItemVisibility(item)}
                              aria-label={item.isEnabled ? "Yashirish" : "Ko'rsatish"}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-foreground"
                            >
                              {item.isEnabled ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              aria-label="O'chirish"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>

      {/* Edit Item Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingItem(null)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveItemEdit}
            className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-card p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-extrabold text-foreground">
                Media tahrirlash
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-text-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Izoh / Sarlavha</label>
                <Input
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  maxLength={140}
                  placeholder="Rasm yoki video haqida qisqacha..."
                  className="h-10 rounded-xl text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Bosilganda havola (ixtiyoriy)
                </label>
                <Input
                  value={editLink}
                  onChange={(e) => setEditLink(e.target.value)}
                  placeholder="https://..."
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingItem(null)}
                className="rounded-xl text-xs"
              >
                Bekor qilish
              </Button>
              <Button type="submit" disabled={savingItem} className="gap-1.5 rounded-xl text-xs">
                {savingItem ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Saqlash</span>
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
