"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Newspaper,
  Palette,
  Plus,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { AdminHeader } from "@/components/layout/admin-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  OfficialPageConfig,
  OfficialSection,
  OfficialSectionItem,
  OfficialSectionType,
} from "@/lib/official-page";

const BG_PRESETS = [
  { label: "Linktree Lime", bg: "#c8e600", text: "#0e1012" },
  { label: "BioSpace Chartreuse", bg: "#d2e823", text: "#111318" },
  { label: "Forest Green", bg: "#254f1a", text: "#ffffff" },
  { label: "Deep Plum", bg: "#502274", text: "#ffffff" },
  { label: "Editorial Paper", bg: "#f3f3f1", text: "#111318" },
  { label: "Obsidian Dark", bg: "#111319", text: "#ffffff" },
];

const USER_CARD_TINTS = [
  "#222222",
  "#2b2738",
  "#1a2f23",
  "#1d2a40",
  "#34222b",
  "#3b2f1a",
];

const SOCIAL_PLATFORMS = [
  "instagram",
  "tiktok",
  "telegram",
  "youtube",
  "twitter",
  "linkedin",
  "discord",
  "facebook",
  "spotify",
  "email",
];

const SECTION_LABELS: Record<OfficialSectionType, string> = {
  NEWS_CAROUSEL: "Yangiliklar karuseli (News)",
  FEATURED_USERS: "Foydalanuvchilar reklamasi (Featured Users)",
  MEDIA_CAROUSEL: "Spotlight / Mixtape karusel",
  BUTTON_LIST: "Tugmalar ro'yxati (Buttons)",
};

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function AdminOfficialPageStudio() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"sections" | "brand" | "shop">("sections");
  const [config, setConfig] = useState<OfficialPageConfig | null>(null);

  // Per-section user lookup state
  const [userSearchMap, setUserSearchMap] = useState<Record<string, string>>({});
  const [lookingUpSection, setLookingUpSection] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/official-page", { cache: "no-store" });
      if (!res.ok) throw new Error("Yuklab bo'lmadi");
      const data = await res.json();
      setConfig(data.config);
    } catch (err: any) {
      toast.error(err.message || "Xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async () => {
    if (!config || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/official-page", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Saqlab bo'lmadi");
      setConfig(data.config);
      toast.success("biospace.site/biospace muvaffaqiyatli saqlandi!");
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik");
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file: File, key: string): Promise<string | null> => {
    setUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        toast.error(data.error || "Rasm yuklab bo'lmadi");
        return null;
      }
      toast.success("Rasm yuklandi!");
      return data.url as string;
    } catch {
      toast.error("Rasm yuklashda xatolik");
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const addSection = (type: OfficialSectionType) => {
    if (!config) return;
    const defaultTitles: Record<OfficialSectionType, string> = {
      NEWS_CAROUSEL: "Yangiliklar",
      FEATURED_USERS: "Featured BioSpacers",
      MEDIA_CAROUSEL: "BioSpace Spotlight ✨",
      BUTTON_LIST: "Rasmiy havolalar",
    };
    const next: OfficialSection = {
      id: uid("sec"),
      type,
      title: defaultTitles[type],
      isEnabled: true,
      items: [],
    };
    setConfig({ ...config, sections: [...config.sections, next] });
    toast.success(`${SECTION_LABELS[type]} qo'shildi`);
  };

  const updateSection = (sectionId: string, patch: Partial<OfficialSection>) => {
    if (!config) return;
    setConfig({
      ...config,
      sections: config.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    });
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    if (!config) return;
    const target = index + dir;
    if (target < 0 || target >= config.sections.length) return;
    const copy = [...config.sections];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setConfig({ ...config, sections: copy });
  };

  const deleteSection = (sectionId: string) => {
    if (!config) return;
    setConfig({
      ...config,
      sections: config.sections.filter((s) => s.id !== sectionId),
    });
  };

  const addManualItem = (sectionId: string, type: OfficialSectionType) => {
    if (!config) return;
    const item: OfficialSectionItem =
      type === "FEATURED_USERS"
        ? {
            id: uid("usr"),
            username: "creator",
            title: "Creator Name",
            subtitle: "Official BioSpace page",
            url: "/creator",
            imageUrl: "",
            cardTopBg: USER_CARD_TINTS[0],
          }
        : type === "NEWS_CAROUSEL"
          ? {
              id: uid("news"),
              title: "Yangi yangilik sarlavhasi",
              subtitle: "BioSpace News",
              url: "https://biospace.site",
              imageUrl: "",
            }
          : type === "MEDIA_CAROUSEL"
            ? {
                id: uid("media"),
                title: "Spotlight nomi",
                subtitle: "Qisqa tavsif",
                url: "/explore",
                imageUrl: "",
                badgeText: "NEW",
              }
            : {
                id: uid("btn"),
                title: "Yangi tugma nomi",
                url: "https://biospace.site",
              };

    setConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id === sectionId ? { ...s, items: [...s.items, item] } : s
      ),
    });
  };

  const addUserByUsername = async (sectionId: string) => {
    if (!config) return;
    const raw = (userSearchMap[sectionId] || "").trim().replace(/^@/, "").toLowerCase();
    if (!raw) {
      toast.error("Username kiriting (masalan: shahzod)");
      return;
    }

    setLookingUpSection(sectionId);
    try {
      const res = await fetch(
        `/api/admin/official-page?lookupUsername=${encodeURIComponent(raw)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.profile) {
        toast.error(data.error || `@${raw} topilmadi`);
        return;
      }

      const p = data.profile;
      const section = config.sections.find((s) => s.id === sectionId);
      const nextTint =
        USER_CARD_TINTS[(section?.items.length || 0) % USER_CARD_TINTS.length];

      const newItem: OfficialSectionItem = {
        id: uid("usr"),
        username: p.username,
        title: p.displayName || p.username,
        subtitle: p.bio || `${p.displayName || p.username} Official BioSpace`,
        url: `/${p.username}`,
        imageUrl: p.avatarUrl || "",
        cardTopBg: nextTint,
      };

      setConfig({
        ...config,
        sections: config.sections.map((s) =>
          s.id === sectionId ? { ...s, items: [...s.items, newItem] } : s
        ),
      });
      setUserSearchMap((prev) => ({ ...prev, [sectionId]: "" }));
      toast.success(`@${p.username} reklama kartasiga qo'shildi! Saqlashni unutmang.`);
    } finally {
      setLookingUpSection(null);
    }
  };

  const updateItem = (
    sectionId: string,
    itemId: string,
    patch: Partial<OfficialSectionItem>
  ) => {
    if (!config) return;
    setConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
            }
          : s
      ),
    });
  };

  const moveItem = (sectionId: string, index: number, dir: -1 | 1) => {
    if (!config) return;
    setConfig({
      ...config,
      sections: config.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const target = index + dir;
        if (target < 0 || target >= s.items.length) return s;
        const copy = [...s.items];
        [copy[index], copy[target]] = [copy[target], copy[index]];
        return { ...s, items: copy };
      }),
    });
  };

  const deleteItem = (sectionId: string, itemId: string) => {
    if (!config) return;
    setConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id === sectionId
          ? { ...s, items: s.items.filter((it) => it.id !== itemId) }
          : s
      ),
    });
  };

  return (
    <div className="min-h-screen w-full pb-20">
      <AdminHeader
        title="Official /biospace Studio"
        description="biospace.site/biospace rasmiy sahifasi: yangiliklar, userlarni reklama qilish (Featured BioSpacers) va dizayn boshqaruvi."
        action={
          <div className="flex items-center gap-2">
            <a
              href="/biospace"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-xs font-bold text-zinc-900 shadow-xs hover:bg-zinc-50 dark:border-white/15 dark:bg-zinc-900 dark:text-white"
            >
              <span>/biospace</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button
              type="button"
              disabled={saving || !config}
              onClick={handleSave}
              className="h-9 gap-1.5 rounded-full bg-[#254f1a] px-5 text-xs font-extrabold text-[#d2e823] hover:bg-[#1f4215] dark:bg-[#d2e823] dark:text-[#1e2330]"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Saqlash</span>
            </Button>
          </div>
        }
      />

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        {loading || !config ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
          </div>
        ) : (
          <>
            {/* Segmented Tab Bar */}
            <div className="inline-flex flex-wrap rounded-full border border-zinc-200/80 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setTab("sections")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer",
                  tab === "sections"
                    ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Bo&apos;limlar &amp; Reklama ({config.sections.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("brand")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer",
                  tab === "brand"
                    ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                )}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Brand &amp; Dizayn</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("shop")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer",
                  tab === "shop"
                    ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                )}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Shop Tab ({config.shopItems.length})</span>
              </button>
            </div>

            {/* TAB 1: SECTIONS & USER REKLAMA */}
            {tab === "sections" && (
              <div className="space-y-5">
                {/* Quick Add Section Bar */}
                <Card className="rounded-3xl p-4">
                  <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                    Yangi bo&apos;lim qo&apos;shish
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSection("NEWS_CAROUSEL")}
                      className="rounded-full text-xs font-bold"
                    >
                      <Newspaper className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                      + Yangiliklar karuseli
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSection("FEATURED_USERS")}
                      className="rounded-full text-xs font-bold"
                    >
                      <Users className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                      + Userlar reklamasi (Featured)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSection("MEDIA_CAROUSEL")}
                      className="rounded-full text-xs font-bold"
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5 text-purple-500" />
                      + Spotlight / Mixtape
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSection("BUTTON_LIST")}
                      className="rounded-full text-xs font-bold"
                    >
                      <Link2 className="mr-1.5 h-3.5 w-3.5 text-sky-500" />
                      + Tugmalar ro&apos;yxati
                    </Button>
                  </div>
                </Card>

                {/* Sections List */}
                {config.sections.map((section, sIdx) => (
                  <Card key={section.id} className="space-y-4 rounded-3xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 pb-3.5 dark:border-white/10">
                      <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300">
                          {SECTION_LABELS[section.type]}
                        </span>
                        <Input
                          value={section.title}
                          onChange={(e) => updateSection(section.id, { title: e.target.value })}
                          placeholder="Bo'lim sarlavhasi (ixtiyoriy)"
                          className="h-8 max-w-xs rounded-xl text-xs font-bold"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Switch
                          checked={section.isEnabled}
                          onCheckedChange={(v) => updateSection(section.id, { isEnabled: v })}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={sIdx === 0}
                          onClick={() => moveSection(sIdx, -1)}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={sIdx === config.sections.length - 1}
                          onClick={() => moveSection(sIdx, 1)}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteSection(section.id)}
                          className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Special 1-Click User Promo Lookup for FEATURED_USERS */}
                    {section.type === "FEATURED_USERS" && (
                      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-50/50 p-3 dark:bg-amber-950/20">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                          <Input
                            value={userSearchMap[section.id] || ""}
                            onChange={(e) =>
                              setUserSearchMap((prev) => ({
                                ...prev,
                                [section.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addUserByUsername(section.id);
                              }
                            }}
                            placeholder="Reklama qilinadigan user @username (masalan: shahzod)"
                            className="h-9 rounded-xl pl-8 text-xs font-semibold"
                          />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          disabled={lookingUpSection === section.id}
                          onClick={() => addUserByUsername(section.id)}
                          className="h-9 gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                        >
                          {lookingUpSection === section.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          <span>Userni qo&apos;shish</span>
                        </Button>
                      </div>
                    )}

                    {/* Items inside this section */}
                    <div className="space-y-3">
                      {section.items.map((item, iIdx) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-white/10 dark:bg-white/[0.02]"
                        >
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                            {/* Image Preview + Upload */}
                            {section.type !== "BUTTON_LIST" && (
                              <div className="flex items-center gap-2.5 sm:col-span-3">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-900 dark:border-white/15">
                                  {item.imageUrl ? (
                                    <img
                                      src={item.imageUrl}
                                      alt={item.title}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <ImageIcon className="h-5 w-5 text-zinc-500" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[10.5px] font-bold hover:bg-zinc-50 dark:border-white/15 dark:bg-zinc-900">
                                    {uploadingKey === item.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Upload className="h-3 w-3" />
                                    )}
                                    <span>Rasm yuklash</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        const url = await uploadImage(file, item.id);
                                        if (url) updateItem(section.id, item.id, { imageUrl: url });
                                      }}
                                    />
                                  </label>
                                  <Input
                                    value={item.imageUrl || ""}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, { imageUrl: e.target.value })
                                    }
                                    placeholder="yoki rasm URL"
                                    className="h-7 rounded-lg text-[10.5px]"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Fields */}
                            <div
                              className={cn(
                                "grid grid-cols-1 gap-2 sm:grid-cols-2",
                                section.type === "BUTTON_LIST" ? "sm:col-span-10" : "sm:col-span-7"
                              )}
                            >
                              <Input
                                value={item.title}
                                onChange={(e) =>
                                  updateItem(section.id, item.id, { title: e.target.value })
                                }
                                placeholder="Sarlavha / Ism"
                                className="h-8 rounded-lg text-xs font-bold"
                              />
                              <Input
                                value={item.url}
                                onChange={(e) =>
                                  updateItem(section.id, item.id, { url: e.target.value })
                                }
                                placeholder="Havola (/username yoki https://...)"
                                className="h-8 rounded-lg font-mono text-xs"
                              />

                              {section.type === "FEATURED_USERS" && (
                                <>
                                  <Input
                                    value={item.username || ""}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, {
                                        username: e.target.value.replace(/^@/, ""),
                                      })
                                    }
                                    placeholder="@username"
                                    className="h-8 rounded-lg font-mono text-xs"
                                  />
                                  <Input
                                    value={item.subtitle || ""}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, { subtitle: e.target.value })
                                    }
                                    placeholder="Pastki reklama matni"
                                    className="h-8 rounded-lg text-xs"
                                  />
                                  <div className="flex items-center gap-1.5 sm:col-span-2">
                                    <span className="text-[10.5px] font-bold text-text-secondary">
                                      Karta ustki rangi:
                                    </span>
                                    {USER_CARD_TINTS.map((tint) => (
                                      <button
                                        key={tint}
                                        type="button"
                                        onClick={() =>
                                          updateItem(section.id, item.id, { cardTopBg: tint })
                                        }
                                        style={{ backgroundColor: tint }}
                                        className={cn(
                                          "h-5 w-5 rounded-full border-2 cursor-pointer",
                                          item.cardTopBg === tint
                                            ? "border-amber-400 scale-110"
                                            : "border-white/30"
                                        )}
                                      />
                                    ))}
                                  </div>
                                </>
                              )}

                              {section.type === "MEDIA_CAROUSEL" && (
                                <>
                                  <Input
                                    value={item.subtitle || ""}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, { subtitle: e.target.value })
                                    }
                                    placeholder="Qisqa tavsif"
                                    className="h-8 rounded-lg text-xs"
                                  />
                                  <Input
                                    value={item.badgeText || ""}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, { badgeText: e.target.value })
                                    }
                                    placeholder="Badge (NEW, TOP)"
                                    className="h-8 rounded-lg text-xs"
                                  />
                                </>
                              )}
                            </div>

                            {/* Item Controls */}
                            <div className="flex items-center justify-end gap-1 sm:col-span-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={iIdx === 0}
                                onClick={() => moveItem(section.id, iIdx, -1)}
                                className="h-8 w-8 p-0"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={iIdx === section.items.length - 1}
                                onClick={() => moveItem(section.id, iIdx, 1)}
                                className="h-8 w-8 p-0"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteItem(section.id, item.id)}
                                className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addManualItem(section.id, section.type)}
                        className="rounded-full text-xs font-bold"
                      >
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        <span>Karta qo&apos;shish</span>
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* TAB 2: BRAND, COLORS & SOCIALS */}
            {tab === "brand" && (
              <div className="space-y-5">
                <Card className="space-y-4 rounded-3xl p-6">
                  <h3 className="font-heading text-base font-black">Sahifa sarlavhasi va rangi</h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label className="mb-1.5 block text-xs font-bold">Sarlavha</Label>
                      <Input
                        value={config.title}
                        onChange={(e) => setConfig({ ...config, title: e.target.value })}
                        className="rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <Label className="mb-1.5 block text-xs font-bold">Taglavha (Subtitle)</Label>
                      <Input
                        value={config.subtitle}
                        onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                        className="rounded-xl"
                      />
                    </div>
                  </div>

                  {/* Theme Presets */}
                  <div>
                    <Label className="mb-2 block text-xs font-bold">Tayyor fon ranglari</Label>
                    <div className="flex flex-wrap gap-2">
                      {BG_PRESETS.map((preset) => (
                        <button
                          key={preset.bg}
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              bgColor: preset.bg,
                              textColor: preset.text,
                            })
                          }
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer",
                            config.bgColor.toLowerCase() === preset.bg.toLowerCase()
                              ? "border-black ring-2 ring-emerald-500 dark:border-white"
                              : "border-zinc-200 dark:border-white/15"
                          )}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/20"
                            style={{ backgroundColor: preset.bg }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <Label className="mb-1.5 block text-xs font-bold">Fon rangi (Hex)</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={config.bgColor}
                          onChange={(e) => setConfig({ ...config, bgColor: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded-lg border"
                        />
                        <Input
                          value={config.bgColor}
                          onChange={(e) => setConfig({ ...config, bgColor: e.target.value })}
                          className="rounded-xl font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="mb-1.5 block text-xs font-bold">Matn rangi (Hex)</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={config.textColor}
                          onChange={(e) => setConfig({ ...config, textColor: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded-lg border"
                        />
                        <Input
                          value={config.textColor}
                          onChange={(e) => setConfig({ ...config, textColor: e.target.value })}
                          className="rounded-xl font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="mb-1.5 block text-xs font-bold">Logo (bo&apos;sh = BioSpace belgisi)</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          value={config.logoUrl}
                          onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                          placeholder="https://..."
                          className="rounded-xl text-xs"
                        />
                        <label className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-bold hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-white/5">
                          <Upload className="h-3.5 w-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await uploadImage(file, "hero_logo");
                              if (url) setConfig({ ...config, logoUrl: url });
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Toggles */}
                  <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
                    <div className="flex items-center justify-between rounded-2xl border p-3.5 dark:border-white/10">
                      <span className="text-xs font-bold">Ko&apos;zchalar animatsiyasi 👀</span>
                      <Switch
                        checked={config.showPlayfulEyes}
                        onCheckedChange={(v) => setConfig({ ...config, showPlayfulEyes: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border p-3.5 dark:border-white/10">
                      <span className="text-xs font-bold">BioSpace Verified pill ✓</span>
                      <Switch
                        checked={config.verifiedEnabled}
                        onCheckedChange={(v) => setConfig({ ...config, verifiedEnabled: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border p-3.5 dark:border-white/10">
                      <span className="text-xs font-bold">Home | Shop tablari</span>
                      <Switch
                        checked={config.showShopTab}
                        onCheckedChange={(v) => setConfig({ ...config, showShopTab: v })}
                      />
                    </div>
                  </div>
                </Card>

                {/* Social Icons */}
                <Card className="space-y-3 rounded-3xl p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-base font-black">Ijtimoiy tarmoqlar</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setConfig({
                          ...config,
                          socials: [
                            ...config.socials,
                            { id: uid("soc"), platform: "telegram", url: "https://t.me/biospace" },
                          ],
                        })
                      }
                      className="rounded-full text-xs font-bold"
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Qo&apos;shish
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {config.socials.map((soc) => (
                      <div key={soc.id} className="flex items-center gap-2">
                        <select
                          value={soc.platform}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              socials: config.socials.map((x) =>
                                x.id === soc.id ? { ...x, platform: e.target.value } : x
                              ),
                            })
                          }
                          className="h-9 rounded-xl border bg-background px-3 text-xs font-bold capitalize"
                        >
                          {SOCIAL_PLATFORMS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <Input
                          value={soc.url}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              socials: config.socials.map((x) =>
                                x.id === soc.id ? { ...x, url: e.target.value } : x
                              ),
                            })
                          }
                          className="h-9 flex-1 rounded-xl font-mono text-xs"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setConfig({
                              ...config,
                              socials: config.socials.filter((x) => x.id !== soc.id),
                            })
                          }
                          className="h-9 w-9 p-0 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {/* TAB 3: SHOP TAB ITEMS */}
            {tab === "shop" && (
              <Card className="space-y-4 rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-heading text-base font-black">Shop bo&apos;limi mahsulotlari</h3>
                    <p className="text-xs text-text-secondary">
                      /biospace sahifasidagi &quot;Shop&quot; tabida 2 ustunli Neo-Brutalist kartalar ko&apos;rinadi.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setConfig({
                        ...config,
                        shopItems: [
                          ...config.shopItems,
                          {
                            id: uid("shop"),
                            title: "Yangi taklif",
                            priceLabel: "NEW",
                            url: "/pricing",
                            badge: "HOT",
                            imageUrl: "",
                          },
                        ],
                      })
                    }
                    className="rounded-full text-xs font-bold"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Mahsulot qo&apos;shish
                  </Button>
                </div>

                <div className="space-y-3">
                  {config.shopItems.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 gap-2.5 rounded-2xl border p-3.5 sm:grid-cols-12 dark:border-white/10"
                    >
                      <Input
                        value={item.title}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shopItems: config.shopItems.map((x) =>
                              x.id === item.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Nomi"
                        className="h-8 rounded-lg text-xs font-bold sm:col-span-3"
                      />
                      <Input
                        value={item.priceLabel}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shopItems: config.shopItems.map((x) =>
                              x.id === item.id ? { ...x, priceLabel: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Narx / Yorliq"
                        className="h-8 rounded-lg text-xs sm:col-span-2"
                      />
                      <Input
                        value={item.url}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shopItems: config.shopItems.map((x) =>
                              x.id === item.id ? { ...x, url: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Havola"
                        className="h-8 rounded-lg font-mono text-xs sm:col-span-3"
                      />
                      <Input
                        value={item.imageUrl || ""}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shopItems: config.shopItems.map((x) =>
                              x.id === item.id ? { ...x, imageUrl: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Rasm URL"
                        className="h-8 rounded-lg text-xs sm:col-span-3"
                      />
                      <div className="flex justify-end sm:col-span-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setConfig({
                              ...config,
                              shopItems: config.shopItems.filter((x) => x.id !== item.id),
                            })
                          }
                          className="h-8 w-8 p-0 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
