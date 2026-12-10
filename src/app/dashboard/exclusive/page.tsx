"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import {
  Lock,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  Images,
  Users,
  Link2,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/context/dashboard-context";
import {
  PublicExclusiveGallery,
  type ExclusivePhotoItem,
} from "@/components/profile/public-exclusive-gallery";

async function compressPhotoToWebP(file: File): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const lower = file.name.toLowerCase();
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
        let dataUrl = canvas.toDataURL("image/webp", 0.84);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.86);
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

export default function ExclusivePhotosStudioPage() {
  const { L } = useI18n();
  const { profile, updateProfile } = useDashboard();

  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(Boolean(profile?.exclusiveGalleryEnabled));
  const [title, setTitle] = useState(
    profile?.exclusiveGalleryTitle || "unlock exclusive photos"
  );
  const [subtitle, setSubtitle] = useState(
    profile?.exclusiveGallerySubtitle ||
      "Enter your details to be notified about new content on this BioSpace."
  );
  const [photos, setPhotos] = useState<ExclusivePhotoItem[]>([]);
  const [subscribersCount, setSubscribersCount] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/exclusive-photos", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) {
        setEnabled(Boolean(data.settings.enabled));
        setTitle(data.settings.title || "unlock exclusive photos");
        setSubtitle(
          data.settings.subtitle ||
            "Enter your details to be notified about new content on this BioSpace."
        );
      }
      if (Array.isArray(data.photos)) {
        setPhotos(data.photos);
      }
      if (typeof data.subscribersCount === "number") {
        setSubscribersCount(data.subscribersCount);
      }
    } catch {
      toast.error("Exclusive rasmlarni yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const syncContext = (next: {
    enabled?: boolean;
    title?: string;
    subtitle?: string;
    count?: number;
  }) => {
    updateProfile({
      ...(next.enabled !== undefined ? { exclusiveGalleryEnabled: next.enabled } : {}),
      ...(next.title !== undefined ? { exclusiveGalleryTitle: next.title } : {}),
      ...(next.subtitle !== undefined ? { exclusiveGallerySubtitle: next.subtitle } : {}),
      ...(next.count !== undefined ? { exclusivePhotosCount: next.count } : {}),
    });
  };

  const handleSaveSettings = async (overrides?: {
    enabled?: boolean;
    title?: string;
    subtitle?: string;
  }) => {
    const nextEnabled = overrides?.enabled !== undefined ? overrides.enabled : enabled;
    const nextTitle = overrides?.title !== undefined ? overrides.title : title;
    const nextSubtitle = overrides?.subtitle !== undefined ? overrides.subtitle : subtitle;

    setIsSaving(true);
    try {
      const res = await fetch("/api/exclusive-photos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: nextEnabled,
          title: nextTitle,
          subtitle: nextSubtitle,
        }),
      });
      if (!res.ok) throw new Error("Saqlab bo'lmadi");
      syncContext({ enabled: nextEnabled, title: nextTitle, subtitle: nextSubtitle });
      toast.success("Sozlamalar saqlandi!");
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const added: ExclusivePhotoItem[] = [];
      let autoEnabled = false;

      for (const file of files.slice(0, 15)) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name}: faqat rasm fayllari qabul qilinadi`);
          continue;
        }

        let uploadedUrl: string | null = await compressPhotoToWebP(file);
        if (!uploadedUrl) {
          const formData = new FormData();
          formData.append("file", file);
          const upRes = await fetch("/api/upload", { method: "POST", body: formData });
          const upJson = await upRes.json();
          if (!upRes.ok) throw new Error(upJson.error || "Rasm yuklanmadi");
          uploadedUrl = upJson.url || upJson.publicUrl;
        }

        const createRes = await fetch("/api/exclusive-photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: uploadedUrl }),
        });
        const createJson = await createRes.json();
        if (!createRes.ok) throw new Error(createJson.error || "Saqlashda xatolik");

        if (createJson.photo) added.push(createJson.photo);
        if (createJson.autoEnabled) autoEnabled = true;
      }

      if (added.length > 0) {
        const nextPhotos = [...photos, ...added];
        setPhotos(nextPhotos);
        if (autoEnabled) setEnabled(true);
        syncContext({
          count: nextPhotos.length,
          ...(autoEnabled ? { enabled: true } : {}),
        });
        toast.success(`${added.length} ta exclusive rasm yuklandi!`);
      }
    } catch (err: any) {
      toast.error(err.message || "Yuklashda xatolik");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleAddByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return;

    setIsUploading(true);
    try {
      const res = await fetch("/api/exclusive-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: clean,
          caption: captionInput.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Rasm qo'shib bo'lmadi");

      const nextPhotos = [...photos, json.photo];
      setPhotos(nextPhotos);
      setUrlInput("");
      setCaptionInput("");
      if (json.autoEnabled) setEnabled(true);
      syncContext({
        count: nextPhotos.length,
        ...(json.autoEnabled ? { enabled: true } : {}),
      });
      toast.success("Rasm qo'shildi!");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    } finally {
      setIsUploading(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setPhotos(next);

    try {
      await fetch("/api/exclusive-photos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: next.map((p) => p.id) }),
      });
    } catch {
      toast.error("Tartiblash saqlanmadi");
    }
  };

  const handleDelete = async (photoId: string) => {
    try {
      const res = await fetch(`/api/exclusive-photos/${photoId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("O'chirib bo'lmadi");
      const next = photos.filter((p) => p.id !== photoId);
      setPhotos(next);
      syncContext({ count: next.length });
      toast.info("Rasm o'chirildi");
    } catch (err: any) {
      toast.error(err.message || "Xatolik");
    }
  };

  const username = profile?.username || "creator";

  return (
    <div>
      <DashboardHeader
        title={L("Eksklyuziv rasmlar (Email qulf)", "Эксклюзивные фото (Доступ по Email)", "Exclusive Photos (Email Lock)")}
        description={L(
          "Qulflangan exclusive rasmlar qo'ying: tashrif buyuruvchi email kiritsa qulf ochiladi, so'ngra ustiga bosib barcha rasmlarni ko'radi.",
          "Добавьте закрытую фотогалерею: посетитель вводит email, чтобы открыть замок и просмотреть все фото.",
          "Publish email-locked exclusive photos: visitors enter their email to unlock and browse the full gallery."
        )}
        action={
          <Button
            size="sm"
            onClick={() => void handleSaveSettings()}
            isLoading={isSaving}
            className="gap-1.5 text-xs font-black"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{L("Saqlash", "Сохранить", "Save")}</span>
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Controls & Photo Manager */}
          <div className="space-y-6 lg:col-span-7">
            {/* Master Switch & Settings */}
            <Card className="space-y-5 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#254f1a] text-[#d2e823]">
                    <Lock className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-heading text-sm font-black text-foreground">
                        Exclusive Foto Qulfi
                      </h2>
                      <Badge variant={enabled ? "pro" : "secondary"} className="text-[10px]">
                        {photos.length} rasm
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-text-secondary">
                      Email kiritilgach qulf ochiladi va ustiga bosilsa barcha rasmlar ko&apos;rinadi.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(val) => {
                    setEnabled(val);
                    void handleSaveSettings({ enabled: val });
                  }}
                  aria-label="Toggle exclusive photos"
                />
              </div>

              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="excl-title"
                    className="mb-1.5 block text-xs font-extrabold text-foreground"
                  >
                    Tugma sarlavhasi
                  </label>
                  <Input
                    id="excl-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="unlock exclusive tour photos"
                  />
                </div>
                <div>
                  <label
                    htmlFor="excl-subtitle"
                    className="mb-1.5 block text-xs font-extrabold text-foreground"
                  >
                    Email oynasidagi izoh matni
                  </label>
                  <Input
                    id="excl-subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Enter your details to be notified about new content on this BioSpace."
                  />
                </div>
              </div>
            </Card>

            {/* Upload Photos Card */}
            <Card className="space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-heading text-sm font-black text-foreground">
                  <Images className="h-4 w-4 text-[#254f1a] dark:text-[#d2e823]" />
                  <span>Exclusive rasmlarni yuklash</span>
                </h3>
                <span className="text-[11px] font-bold text-text-secondary">
                  {photos.length} / 30
                </span>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/15 bg-[#f3f3f1]/60 p-6 text-center transition-colors hover:border-[#254f1a] dark:border-white/15 dark:bg-white/[0.03] dark:hover:border-[#d2e823]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#254f1a] text-[#d2e823] shadow-sm">
                  {isUploading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </span>
                <p className="mt-3 text-xs font-extrabold text-foreground">
                  {isUploading ? "Yuklanmoqda..." : "Rasmlarni tanlang (bir nechta tanlash mumkin)"}
                </p>
                <p className="mt-1 text-[11px] font-medium text-text-secondary">
                  JPG, PNG, WEBP — avtomatik tez yuklanadigan WebP formatga siqiladi
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isUploading}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <form onSubmit={handleAddByUrl} className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Yoki rasm havolasini kiriting (https://...)"
                  leftIcon={<Link2 className="h-4 w-4" />}
                />
                <Button type="submit" variant="secondary" disabled={isUploading} className="shrink-0">
                  <Plus className="h-4 w-4" />
                  <span>Qo&apos;shish</span>
                </Button>
              </form>
            </Card>

            {/* Uploaded Photos Grid */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-sm font-black text-foreground">
                  Yuklangan rasmlar ({photos.length})
                </h3>
              </div>

              {loading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-text-secondary" />
                </div>
              ) : photos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center">
                  <p className="text-xs font-bold text-foreground">Hali rasmlar qo&apos;shilmagan</p>
                  <p className="mt-1 text-[11px] text-text-secondary">
                    Yuqoridan 1 yoki bir nechta rasm yuklang — avtomatik qulflangan galereya faollashadi.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="group relative overflow-hidden rounded-2xl border border-black/[0.08] bg-zinc-950 dark:border-white/10"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.caption || `Exclusive ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2 py-0.5 font-mono text-[10px] font-black text-white">
                        #{idx + 1}
                      </span>

                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2 pt-6">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleMove(idx, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 disabled:opacity-30"
                            title="Oldinga"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === photos.length - 1}
                            onClick={() => void handleMove(idx, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 disabled:opacity-30"
                            title="Keyinga"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDelete(photo.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/90 text-white hover:bg-rose-500"
                          title="O'chirish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT COLUMN: Collected Leads + Live Interactive Demo */}
          <div className="space-y-6 lg:col-span-5">
            {/* Collected Subscribers Stat */}
            <Card className="bg-[#502274] p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e9c0e9] text-[#502274]">
                  <Users className="h-5 w-5" />
                </span>
                <Link
                  href="/dashboard/audience"
                  className="inline-flex items-center gap-1 rounded-full bg-[#d2e823] px-3.5 py-1.5 text-[11px] font-black text-[#1e2330]"
                >
                  <span>Audience</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <p className="mt-4 text-[11px] font-black uppercase tracking-[0.14em] text-[#e9c0e9]">
                Exclusive orqali yig&apos;ilgan emaillar
              </p>
              <p className="mt-1 font-heading text-4xl font-black text-white tabular-nums">
                {subscribersCount}
              </p>
              <p className="mt-1.5 text-xs font-medium text-white/80">
                Email kiritgan barcha obunachilar avtomatik Audience bo&apos;limiga tushadi.
              </p>
            </Card>

            {/* Interactive Live Test Card */}
            <Card className="space-y-4 bg-[#09090b] p-6 text-white">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em] text-white/55">
                <span>Jonli Sinov (Test qiling)</span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-white/85">
                  Interactive
                </span>
              </div>

              <p className="text-xs font-medium leading-relaxed text-white/70">
                Pastdagi tugmani bosing → email kiriting → qulf ochiladi (srazu galereyaga o&apos;tmaydi) → yana bir marta bossangiz barcha rasmlar ko&apos;rinadi:
              </p>

              <div className="rounded-2xl border border-white/10 bg-black p-4">
                {photos.length > 0 ? (
                  <PublicExclusiveGallery
                    profileId={profile?.id || "preview"}
                    username={username}
                    config={{
                      enabled: true,
                      title,
                      subtitle,
                      count: photos.length,
                      previewPhotos: photos,
                    }}
                    buttonStyle={{
                      backgroundColor: "#000000",
                      color: "#ffffff",
                      border: "1px solid rgba(255,255,255,0.18)",
                    }}
                    buttonRadius="16px"
                    inPreview={true}
                  />
                ) : (
                  <div className="relative flex min-h-[52px] items-center justify-center rounded-2xl border border-white/15 bg-black px-10 text-center text-white/60">
                    <span className="truncate text-sm font-semibold">{title}</span>
                    <Lock className="absolute right-4 h-4 w-4" />
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
