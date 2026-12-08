"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { useDashboard, type SocialAccountItem } from "@/context/dashboard-context";
import { toast } from "sonner";

const SOCIAL_ICON_PLATFORMS = [
  { id: "instagram", label: "Instagram", placeholder: "@username or https://instagram.com/..." },
  { id: "telegram", label: "Telegram", placeholder: "@username or https://t.me/..." },
  { id: "tiktok", label: "TikTok", placeholder: "@username or https://tiktok.com/@..." },
  { id: "youtube", label: "YouTube", placeholder: "https://youtube.com/@..." },
  { id: "facebook", label: "Facebook", placeholder: "https://facebook.com/..." },
  { id: "whatsapp", label: "WhatsApp", placeholder: "+998901234567 or https://wa.me/..." },
  { id: "whatsapp_business", label: "WhatsApp Business", placeholder: "https://wa.me/..." },
  { id: "messenger", label: "Messenger", placeholder: "https://m.me/..." },
  { id: "twitter", label: "X / Twitter", placeholder: "@username or https://x.com/..." },
  { id: "threads", label: "Threads", placeholder: "https://threads.net/@..." },
  { id: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/..." },
  { id: "snapchat", label: "Snapchat", placeholder: "https://snapchat.com/add/..." },
  { id: "pinterest", label: "Pinterest", placeholder: "https://pinterest.com/..." },
  { id: "spotify", label: "Spotify", placeholder: "https://open.spotify.com/artist/..." },
  { id: "applemusic", label: "Apple Music", placeholder: "https://music.apple.com/..." },
  { id: "discord", label: "Discord", placeholder: "https://discord.gg/..." },
  { id: "twitch", label: "Twitch", placeholder: "https://twitch.tv/..." },
  { id: "github", label: "GitHub", placeholder: "https://github.com/..." },
  { id: "email", label: "Email", placeholder: "you@example.com" },
  { id: "phone", label: "Phone", placeholder: "+998901234567" },
] as const;

export function SocialIconsManager() {
  const { profile, socialAccounts, setSocialAccounts, updateProfile } = useDashboard();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>("instagram");
  const [urlInput, setUrlInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const enabled = profile?.socialIconsEnabled !== false;
  const position: "top" | "bottom" =
    profile?.socialIconsPosition === "bottom" ? "bottom" : "top";

  const activePlatformMeta =
    SOCIAL_ICON_PLATFORMS.find((p) => p.id === selectedPlatform) ||
    SOCIAL_ICON_PLATFORMS[0];

  const handleSettingsChange = async (patch: {
    enabled?: boolean;
    position?: "top" | "bottom";
  }) => {
    updateProfile({
      ...(patch.enabled !== undefined ? { socialIconsEnabled: patch.enabled } : {}),
      ...(patch.position !== undefined ? { socialIconsPosition: patch.position } : {}),
    });
    try {
      await fetch("/api/social-icons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    } catch {}
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) {
      toast.error("Please enter your profile link or handle");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/social-icons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: selectedPlatform,
          url: raw,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not add social icon");

      const created: SocialAccountItem = json.socialAccount;
      setSocialAccounts((prev) => [...prev, created]);
      setUrlInput("");
      setIsAddOpen(false);
      toast.success(`${activePlatformMeta.label} icon added!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to add social icon");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSocialAccounts((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/social-icons/${id}`, { method: "DELETE" }).catch(() => {});
    toast.success("Social icon removed");
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= socialAccounts.length) return;
    const next = [...socialAccounts];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setSocialAccounts(next);

    await fetch("/api/social-icons", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((s) => s.id) }),
    }).catch(() => {});
  };

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
        <div>
          <h3 className="font-heading text-sm font-black tracking-[-0.02em] text-foreground">
            Social Icons Row
          </h3>
          <p className="text-[11px] text-text-secondary">
            Show original brand icons cleanly at the top or bottom of your BioSpace.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-full border border-border/80 bg-surface/60 p-0.5 text-[11px] font-bold">
            {(["top", "bottom"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => handleSettingsChange({ position: pos })}
                className={`rounded-full px-3 py-1 capitalize transition-all ${
                  position === pos
                    ? "bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]"
                    : "text-text-secondary hover:text-foreground"
                }`}
              >
                {pos}
              </button>
            ))}
          </div>

          <Switch
            checked={enabled}
            onCheckedChange={(val) => handleSettingsChange({ enabled: val })}
          />
        </div>
      </div>

      <div className="p-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {socialAccounts.map((acc, idx) => (
            <div
              key={acc.id}
              className="group flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/50 py-1 pl-1.5 pr-2 transition-colors hover:border-border"
            >
              <PlatformIcon
                platform={acc.platform}
                size={26}
                className="h-[26px] w-[26px] rounded-full shadow-2xs"
              />
              <span className="max-w-[90px] truncate text-[11px] font-bold text-foreground capitalize">
                {acc.platform.replace("_", " ")}
              </span>

              {socialAccounts.length > 1 && (
                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move left"
                    className="p-0.5 text-text-secondary hover:text-foreground disabled:opacity-25"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === socialAccounts.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move right"
                    className="p-0.5 text-text-secondary hover:text-foreground disabled:opacity-25"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleDelete(acc.id)}
                aria-label="Remove social icon"
                className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-red-500/15 hover:text-red-500"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsAddOpen((prev) => !prev)}
            className="h-9 gap-1.5 rounded-full px-3.5 text-xs font-bold"
          >
            {isAddOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{isAddOpen ? "Cancel" : "Add social icon"}</span>
          </Button>
        </div>

        {/* Inline Social Platform Picker & Input */}
        {isAddOpen && (
          <form
            onSubmit={handleAdd}
            className="mt-4 space-y-3 rounded-2xl border border-border/80 bg-surface/40 p-4 animate-in fade-in slide-in-from-top-1 duration-150"
          >
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
              {SOCIAL_ICON_PLATFORMS.map((plat) => {
                const isSelected = selectedPlatform === plat.id;
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => setSelectedPlatform(plat.id)}
                    title={plat.label}
                    className={`flex h-10 items-center justify-center rounded-xl border transition-all hover:scale-105 ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/25"
                        : "border-border/70 bg-background hover:border-border"
                    }`}
                  >
                    <PlatformIcon
                      platform={plat.id}
                      size={24}
                      className="h-6 w-6 rounded-full"
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <PlatformIcon
                    platform={selectedPlatform}
                    size={20}
                    className="h-5 w-5 rounded-full"
                  />
                </span>
                <Input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={activePlatformMeta.placeholder}
                  className="h-10 rounded-xl pl-10 text-xs"
                />
              </div>
              <Button
                type="submit"
                disabled={isSubmitting || !urlInput.trim()}
                className="h-10 shrink-0 gap-1.5 rounded-xl px-5 text-xs font-bold"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Add {activePlatformMeta.label}</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
