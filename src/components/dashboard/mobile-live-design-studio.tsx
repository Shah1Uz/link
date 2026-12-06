"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Save,
  X,
  Layout,
  Loader2,
  Check,
  Palette,
  Sliders,
  Music,
  Play,
  Asterisk,
  Undo2,
  Redo2,
  Lock,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { useDashboard } from "@/context/dashboard-context";
import { toast } from "sonner";
import { cn, isPremiumTier, getHeroFadeConfig, isVideoMediaUrl, getLinkAnimationClass } from "@/lib/utils";
import { BannerMedia } from "@/components/shared/banner-media";
import { DynamicFontLoader } from "@/components/shared/dynamic-font-loader";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { ProfileSticker } from "@/components/profile/profile-sticker";
import { getStoryRingBackground } from "@/components/profile/story-viewer-modal";
import { renderStickerById } from "@/components/shared/sticker-art";
import { getFontFamilyCss } from "@/lib/fonts-catalog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { HeaderLayoutCard } from "@/components/dashboard/header-layout-card";
import { WallpaperStudio, CURATED_WALLPAPERS } from "@/components/dashboard/wallpaper-studio";
import { TypographyStudio } from "@/components/dashboard/typography-studio";
import { StickersStudio } from "@/components/dashboard/stickers-studio";
import { SpotifyMusicCard } from "@/components/dashboard/spotify-music-card";

const SPRING_SNAP = { type: "spring" as const, stiffness: 440, damping: 38, mass: 0.9 };

const QUICK_SWATCHES = [
  "#000000",
  "#ffffff",
  "#a3e635",
  "#10b981",
  "#38bdf8",
  "#8b5cf6",
  "#f43f5e",
  "#f59e0b",
];

function normalizeHexColor(value: string, fallback = "#10b981"): string {
  const clean = (value || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const [, r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function StudioColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-semibold text-foreground">{label}</Label>
        <span className="font-mono text-[10px] uppercase tabular-nums text-text-secondary">
          {value}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 shadow-xs">
          <input
            type="color"
            value={normalizeHexColor(value)}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`${label} color picker`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <span className="h-full w-full" style={{ backgroundColor: value || "#10b981" }} />
        </div>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          className="h-11 font-mono text-xs uppercase"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {QUICK_SWATCHES.map((color) => {
          const isSelected = (value || "").toLowerCase() === color.toLowerCase();
          return (
            <button
              key={color}
              type="button"
              onClick={() => onChange(color)}
              title={color}
              aria-label={`Select ${color}`}
              className={cn(
                "h-8 w-8 shrink-0 rounded-full border transition-transform active:scale-95",
                isSelected
                  ? "scale-105 ring-2 ring-emerald-500 ring-offset-2 ring-offset-background"
                  : "border-border/80 hover:scale-105"
              )}
              style={{ backgroundColor: color }}
            />
          );
        })}
      </div>
    </div>
  );
}

const MOBILE_THEMES = [
  {
    id: "acid-lime",
    name: "Acid Lime & Onyx",
    desc: "Neon lime accent on deep obsidian black",
    bgType: "gradient",
    bgGradient: "radial-gradient(ellipse at top, #142900 0%, #050800 70%)",
    bgColor: "#050800",
    buttonColor: "#a3e635",
    buttonTextColor: "#050800",
    buttonBorderColor: "#bef264",
    buttonStyle: "pill",
    textColor: "#f7fee7",
    accentColor: "#a3e635",
    fontHeading: "Outfit",
  },
  {
    id: "cyber-violet",
    name: "Cyber Violet",
    desc: "Cosmic purple glow with violet neon",
    bgType: "gradient",
    bgGradient: "radial-gradient(ellipse at top, #3b0764 0%, #0b0b14 70%)",
    bgColor: "#0b0b14",
    buttonColor: "rgba(255, 255, 255, 0.08)",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "rgba(168, 85, 247, 0.4)",
    buttonStyle: "glass",
    textColor: "#f3e8ff",
    accentColor: "#a855f7",
    fontHeading: "Syne",
  },
  {
    id: "emerald-horizon",
    name: "Emerald Horizon",
    desc: "Classic dark creator aesthetic with emerald highlights",
    bgType: "gradient",
    bgGradient: "linear-gradient(135deg, #0d1117 0%, #161b22 50%, #064e3b 100%)",
    bgColor: "#0d1117",
    buttonColor: "#10b981",
    buttonTextColor: "#042f2e",
    buttonBorderColor: "#34d399",
    buttonStyle: "rounded",
    textColor: "#ffffff",
    accentColor: "#10b981",
    fontHeading: "Plus Jakarta Sans",
  },
  {
    id: "sunset-ember",
    name: "Sunset Ember",
    desc: "Warm twilight violet into fiery sunset orange",
    bgType: "gradient",
    bgGradient: "linear-gradient(135deg, #2e1065 0%, #7c2d12 60%, #c2410c 100%)",
    bgColor: "#2e1065",
    buttonColor: "#ea580c",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "#fb923c",
    buttonStyle: "rounded",
    textColor: "#ffedd5",
    accentColor: "#f97316",
    fontHeading: "Bebas Neue",
  },
  {
    id: "obsidian",
    name: "Obsidian Stealth",
    desc: "Ultra clean monochrome matte black",
    bgType: "color",
    bgGradient: "",
    bgColor: "#000000",
    buttonColor: "#18181b",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "rgba(255,255,255,0.18)",
    buttonStyle: "rounded",
    textColor: "#ffffff",
    accentColor: "#ffffff",
    fontHeading: "Inter",
  },
  {
    id: "electric-azure",
    name: "Electric Azure",
    desc: "Deep tech navy with glowing sky-cyan details",
    bgType: "gradient",
    bgGradient: "linear-gradient(180deg, #0f172a 0%, #020617 100%)",
    bgColor: "#020617",
    buttonColor: "#0284c7",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "#38bdf8",
    buttonStyle: "rounded",
    textColor: "#f0f9ff",
    accentColor: "#38bdf8",
    fontHeading: "Audiowide",
  },
  {
    id: "minimal-light",
    name: "Minimalist Light",
    desc: "Clean editorial high-contrast modern light mode",
    bgType: "color",
    bgGradient: "",
    bgColor: "#f8fafc",
    buttonColor: "#0f172a",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "#334155",
    buttonStyle: "pill",
    textColor: "#0f172a",
    accentColor: "#0284c7",
    fontHeading: "Outfit",
  },
  {
    id: "rose-velvet",
    name: "Rose Velvet",
    desc: "Deep cherry red with vibrant rose accents",
    bgType: "gradient",
    bgGradient: "radial-gradient(ellipse at top, #4c0519 0%, #0f0206 70%)",
    bgColor: "#0f0206",
    buttonColor: "#e11d48",
    buttonTextColor: "#ffffff",
    buttonBorderColor: "#fb7185",
    buttonStyle: "rounded",
    textColor: "#ffe4e6",
    accentColor: "#f43f5e",
    fontHeading: "Playfair Display",
  },
];

const BUTTON_STYLES = [
  { id: "rounded", label: "Rounded", radius: "16px" },
  { id: "pill", label: "Pill Full", radius: "9999px" },
  { id: "square", label: "Square Edge", radius: "4px" },
  { id: "shadow", label: "Drop Shadow", radius: "14px" },
  { id: "outlined", label: "Outlined Minimal", radius: "12px" },
  { id: "glass", label: "Frosted Glass", radius: "16px" },
  { id: "neon", label: "Neon Glow", radius: "9999px" },
];

type ToolTab =
  | "theme"
  | "header"
  | "wallpaper"
  | "buttons"
  | "text"
  | "colors"
  | "stickers"
  | "footer"
  | null;

interface MobileLiveDesignStudioProps {
  onBackToEditor?: () => void;
  onOpenSection?: (section: string) => void;
}

export function MobileLiveDesignStudio(_props: MobileLiveDesignStudioProps = {}) {
  const { profile, updateProfile, theme, updateTheme, links, subscriptionTier } = useDashboard();
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();

  const [activeTool, setActiveTool] = useState<ToolTab>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Full theme states (synced with desktop AppearanceEditorPage)
  const [backgroundColor, setBackgroundColor] = useState(theme?.backgroundColor || "#0d1117");
  const [backgroundType, setBackgroundType] = useState<
    "gradient" | "color" | "custom_gradient" | "video" | "image" | "pattern" | "blur"
  >((theme?.backgroundType as any) || "color");
  const [backgroundGradient, setBackgroundGradient] = useState(theme?.backgroundGradient || "");
  const [backgroundImage, setBackgroundImage] = useState<string | null>(theme?.backgroundImage || null);
  const [backgroundVideo, setBackgroundVideo] = useState<string | null>(theme?.backgroundVideo || null);
  const [wallpaperEffect, setWallpaperEffect] = useState<string>(theme?.wallpaperEffect || "blur");
  const [wallpaperTint, setWallpaperTint] = useState<number>(
    theme?.wallpaperTint !== undefined && theme?.wallpaperTint !== null ? Number(theme.wallpaperTint) : 20
  );
  const [wallpaperNoise, setWallpaperNoise] = useState<boolean>(Boolean(theme?.wallpaperNoise));
  const [gradientStyle, setGradientStyle] = useState<string>(theme?.gradientStyle || "custom");
  const [gradientColor, setGradientColor] = useState<string>(theme?.gradientColor || "#778a00");
  const [gradientDirection, setGradientDirection] = useState<string>(theme?.gradientDirection || "radial");

  const [buttonStyle, setButtonStyle] = useState<string>(theme?.buttonStyle || "rounded");
  const [buttonColor, setButtonColor] = useState<string>(theme?.buttonColor || "#10b981");
  const [buttonTextColor, setButtonTextColor] = useState<string>(theme?.buttonTextColor || "#ffffff");
  const [buttonBorderColor, setButtonBorderColor] = useState<string>(theme?.buttonBorderColor || "#34d399");
  const [buttonRadius, setButtonRadius] = useState<string>(theme?.buttonRadius || "16px");
  const [fontHeading, setFontHeading] = useState<string>(theme?.fontHeading || "Inter");
  const [textColor, setTextColor] = useState<string>(theme?.textColor || "#ffffff");
  const [accentColor, setAccentColor] = useState<string>(theme?.accentColor || "#10b981");
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(theme?.animationsEnabled ?? true);
  const [showBranding, setShowBranding] = useState<boolean>(theme?.showBranding ?? false);

  // Stickers state
  const [stickersEnabled, setStickersEnabled] = useState<boolean>(Boolean(theme?.stickersEnabled));
  const [stickerId, setStickerId] = useState<string>(theme?.stickerId || "big_sale");
  const [stickerUrl, setStickerUrl] = useState<string | null>(theme?.stickerUrl || null);
  const [stickerPosition, setStickerPosition] = useState<string>(theme?.stickerPosition || "top-right");
  const [stickerAnimation, setStickerAnimation] = useState<string>(theme?.stickerAnimation || "float");
  const [stickerSize, setStickerSize] = useState<string>(theme?.stickerSize || "medium");
  const [stickerRotation, setStickerRotation] = useState<string>(theme?.stickerRotation || "-6deg");
  const [stickerLink, setStickerLink] = useState<string | null>(theme?.stickerLink || null);
  const [stickerPosX, setStickerPosX] = useState<number>(
    theme?.stickerPosX !== undefined && theme?.stickerPosX !== null ? Number(theme.stickerPosX) : 85
  );
  const [stickerPosY, setStickerPosY] = useState<number>(
    theme?.stickerPosY !== undefined && theme?.stickerPosY !== null ? Number(theme.stickerPosY) : 12
  );

  // Music state
  const [spotifyMusicEnabled, setSpotifyMusicEnabled] = useState<boolean>(Boolean(theme?.spotifyMusicEnabled));
  const [spotifyTrackUrl, setSpotifyTrackUrl] = useState<string | null>(theme?.spotifyTrackUrl || null);
  const [spotifyTrackTitle, setSpotifyTrackTitle] = useState<string | null>(theme?.spotifyTrackTitle || null);
  const [spotifyTrackArtist, setSpotifyTrackArtist] = useState<string | null>(theme?.spotifyTrackArtist || null);
  const [spotifyTrackImage, setSpotifyTrackImage] = useState<string | null>(theme?.spotifyTrackImage || null);
  const [spotifyTrackPreview, setSpotifyTrackPreview] = useState<string | null>(theme?.spotifyTrackPreview || null);
  const [spotifyMusicLayout, setSpotifyMusicLayout] = useState<"floating" | "card">(
    theme?.spotifyMusicLayout === "card" ? "card" : "floating"
  );

  // Undo history for mobile
  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync context -> local state when changed via sub-components or backend
  useEffect(() => {
    if (theme) {
      if (theme.backgroundColor) setBackgroundColor(theme.backgroundColor);
      if (theme.backgroundType) setBackgroundType(theme.backgroundType as any);
      if (theme.backgroundGradient !== undefined) setBackgroundGradient(theme.backgroundGradient || "");
      if (theme.backgroundImage !== undefined) setBackgroundImage(theme.backgroundImage);
      if (theme.backgroundVideo !== undefined) setBackgroundVideo(theme.backgroundVideo);
      if (theme.wallpaperEffect) setWallpaperEffect(theme.wallpaperEffect);
      if (theme.wallpaperTint !== undefined && theme.wallpaperTint !== null) {
        setWallpaperTint(Number(theme.wallpaperTint));
      }
      if (theme.wallpaperNoise !== undefined) setWallpaperNoise(Boolean(theme.wallpaperNoise));
      if (theme.gradientStyle) setGradientStyle(theme.gradientStyle);
      if (theme.gradientColor) setGradientColor(theme.gradientColor);
      if (theme.gradientDirection) setGradientDirection(theme.gradientDirection);
      if (theme.buttonStyle) setButtonStyle(theme.buttonStyle);
      if (theme.buttonColor) setButtonColor(theme.buttonColor);
      if (theme.buttonTextColor) setButtonTextColor(theme.buttonTextColor);
      if (theme.buttonBorderColor !== undefined) setButtonBorderColor(theme.buttonBorderColor || "");
      if (theme.buttonRadius) setButtonRadius(theme.buttonRadius);
      if (theme.fontHeading) setFontHeading(theme.fontHeading);
      if (theme.textColor) setTextColor(theme.textColor);
      if (theme.accentColor) setAccentColor(theme.accentColor);
      if (theme.animationsEnabled !== undefined) setAnimationsEnabled(Boolean(theme.animationsEnabled));
      if (theme.showBranding !== undefined) setShowBranding(Boolean(theme.showBranding));
      if (theme.stickersEnabled !== undefined) setStickersEnabled(Boolean(theme.stickersEnabled));
      if (theme.stickerId) setStickerId(theme.stickerId);
      if (theme.stickerUrl !== undefined) setStickerUrl(theme.stickerUrl);
      if (theme.stickerPosition) setStickerPosition(theme.stickerPosition);
      if (theme.stickerAnimation) setStickerAnimation(theme.stickerAnimation);
      if (theme.stickerSize) setStickerSize(theme.stickerSize);
      if (theme.stickerRotation) setStickerRotation(theme.stickerRotation);
      if (theme.stickerLink !== undefined) setStickerLink(theme.stickerLink);
      if (theme.stickerPosX !== undefined && theme.stickerPosX !== null) setStickerPosX(Number(theme.stickerPosX));
      if (theme.stickerPosY !== undefined && theme.stickerPosY !== null) setStickerPosY(Number(theme.stickerPosY));
      if (theme.spotifyMusicEnabled !== undefined) setSpotifyMusicEnabled(Boolean(theme.spotifyMusicEnabled));
      if (theme.spotifyTrackUrl !== undefined) setSpotifyTrackUrl(theme.spotifyTrackUrl);
      if (theme.spotifyTrackTitle !== undefined) setSpotifyTrackTitle(theme.spotifyTrackTitle);
      if (theme.spotifyTrackArtist !== undefined) setSpotifyTrackArtist(theme.spotifyTrackArtist);
      if (theme.spotifyTrackImage !== undefined) setSpotifyTrackImage(theme.spotifyTrackImage);
      if (theme.spotifyTrackPreview !== undefined) setSpotifyTrackPreview(theme.spotifyTrackPreview);
      if (theme.spotifyMusicLayout) setSpotifyMusicLayout(theme.spotifyMusicLayout === "card" ? "card" : "floating");

      if (history.length === 0) {
        setHistory([{ ...theme }]);
        setHistoryIndex(0);
      }
    }
  }, [theme]);

  useEffect(() => {
    if (!activeTool) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveTool(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTool]);

  const buildPayload = (overrideData: Record<string, any> = {}) => ({
    backgroundColor: overrideData.backgroundColor ?? backgroundColor,
    backgroundType: overrideData.backgroundType ?? backgroundType,
    backgroundGradient: overrideData.backgroundGradient ?? backgroundGradient,
    backgroundImage: overrideData.backgroundImage !== undefined ? overrideData.backgroundImage : backgroundImage,
    backgroundVideo: overrideData.backgroundVideo !== undefined ? overrideData.backgroundVideo : backgroundVideo,
    wallpaperEffect: overrideData.wallpaperEffect ?? wallpaperEffect,
    wallpaperTint: overrideData.wallpaperTint ?? wallpaperTint,
    wallpaperNoise: overrideData.wallpaperNoise ?? wallpaperNoise,
    gradientStyle: overrideData.gradientStyle ?? gradientStyle,
    gradientColor: overrideData.gradientColor ?? gradientColor,
    gradientDirection: overrideData.gradientDirection ?? gradientDirection,
    buttonStyle: overrideData.buttonStyle ?? buttonStyle,
    buttonColor: overrideData.buttonColor ?? buttonColor,
    buttonTextColor: overrideData.buttonTextColor ?? buttonTextColor,
    buttonBorderColor: overrideData.buttonBorderColor ?? buttonBorderColor,
    buttonRadius: overrideData.buttonRadius ?? buttonRadius,
    fontHeading: overrideData.fontHeading ?? fontHeading,
    textColor: overrideData.textColor ?? textColor,
    accentColor: overrideData.accentColor ?? accentColor,
    animationsEnabled: overrideData.animationsEnabled ?? animationsEnabled,
    showBranding: overrideData.showBranding ?? showBranding,
    stickersEnabled: overrideData.stickersEnabled ?? stickersEnabled,
    stickerId: overrideData.stickerId ?? stickerId,
    stickerUrl: overrideData.stickerUrl !== undefined ? overrideData.stickerUrl : stickerUrl,
    stickerPosition: overrideData.stickerPosition ?? stickerPosition,
    stickerAnimation: overrideData.stickerAnimation ?? stickerAnimation,
    stickerSize: overrideData.stickerSize ?? stickerSize,
    stickerRotation: overrideData.stickerRotation ?? stickerRotation,
    stickerLink: overrideData.stickerLink !== undefined ? overrideData.stickerLink : stickerLink,
    stickerPosX: overrideData.stickerPosX ?? stickerPosX,
    stickerPosY: overrideData.stickerPosY ?? stickerPosY,
    spotifyMusicEnabled: overrideData.spotifyMusicEnabled ?? spotifyMusicEnabled,
    spotifyTrackUrl: overrideData.spotifyTrackUrl !== undefined ? overrideData.spotifyTrackUrl : spotifyTrackUrl,
    spotifyTrackTitle: overrideData.spotifyTrackTitle !== undefined ? overrideData.spotifyTrackTitle : spotifyTrackTitle,
    spotifyTrackArtist: overrideData.spotifyTrackArtist !== undefined ? overrideData.spotifyTrackArtist : spotifyTrackArtist,
    spotifyTrackImage: overrideData.spotifyTrackImage !== undefined ? overrideData.spotifyTrackImage : spotifyTrackImage,
    spotifyTrackPreview: overrideData.spotifyTrackPreview !== undefined ? overrideData.spotifyTrackPreview : spotifyTrackPreview,
    spotifyMusicLayout: overrideData.spotifyMusicLayout ?? spotifyMusicLayout,
    heroBlur: theme?.heroBlur,
    heroFade: theme?.heroFade,
    heroDarken: theme?.heroDarken,
  });

  const triggerAutoSave = (overrideData: Record<string, any> = {}, delay = 300) => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        await fetch("/api/theme", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload(overrideData)),
        });
      } catch {}
    }, delay);
  };

  const pushSnapshot = (snap: Record<string, any>) => {
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), snap]);
    setHistoryIndex((prev) => prev + 1);
  };

  const applyThemeUpdate = (patch: Record<string, any>, delay = 0, recordHistory = false) => {
    updateTheme(patch);
    triggerAutoSave(patch, delay);
    if (recordHistory) {
      pushSnapshot(buildPayload(patch));
    }
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const prevSnap = history[historyIndex - 1];
    setHistoryIndex(historyIndex - 1);
    updateTheme(prevSnap);
    triggerAutoSave(prevSnap, 0);
    toast.info("Avvalgi holat tiklandi");
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextSnap = history[historyIndex + 1];
    setHistoryIndex(historyIndex + 1);
    updateTheme(nextSnap);
    triggerAutoSave(nextSnap, 0);
    toast.info("Keyingi holat tiklandi");
  };

  const applyPreset = (preset: (typeof MOBILE_THEMES)[0]) => {
    setBackgroundType(preset.bgType as any);
    setBackgroundGradient(preset.bgGradient);
    setBackgroundColor(preset.bgColor);
    setBackgroundImage(null);
    setBackgroundVideo(null);
    setButtonColor(preset.buttonColor);
    setButtonTextColor(preset.buttonTextColor);
    setButtonBorderColor(preset.buttonBorderColor);
    setButtonStyle(preset.buttonStyle);
    setTextColor(preset.textColor);
    setAccentColor(preset.accentColor);
    if (preset.fontHeading) setFontHeading(preset.fontHeading);

    const patch = {
      backgroundColor: preset.bgColor,
      backgroundType: preset.bgType,
      backgroundGradient: preset.bgGradient,
      backgroundImage: null,
      backgroundVideo: null,
      buttonColor: preset.buttonColor,
      buttonTextColor: preset.buttonTextColor,
      buttonBorderColor: preset.buttonBorderColor,
      buttonStyle: preset.buttonStyle,
      textColor: preset.textColor,
      accentColor: preset.accentColor,
      fontHeading: preset.fontHeading,
    };
    applyThemeUpdate(patch, 0, true);
    toast.success(`"${preset.name}" mavzusi qo'llandi`);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = buildPayload();
      const resTheme = await fetch("/api/theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!resTheme.ok) {
        const errJson = await resTheme.json().catch(() => ({}));
        throw new Error(errJson.error || "Dizaynni saqlashda xatolik");
      }

      updateTheme(payload);
      toast.success("Barcha o'zgarishlar saqlandi!");
      setActiveTool(null);
    } catch (err: any) {
      toast.error(err.message || "Saqlashda xatolik yuz berdi");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSheetDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 70 || info.velocity.y > 400) {
      setActiveTool(null);
    }
  };

  const username = profile?.username || "creator";
  const displayName = profile?.displayName || `@${username}`;
  const avatarUrl = profile?.avatarUrl || null;
  const bannerUrl = profile?.bannerUrl || null;
  const layout = profile?.layout || "classic";
  const hasActiveStories = Boolean(profile?.hasActiveStories || (profile?.activeStoriesCount ?? 0) > 0);
  const allStoriesViewed = Boolean(profile?.allStoriesViewed);
  const storyRingBg = getStoryRingBackground(allStoriesViewed);
  const enabledLinks = links.filter((l) => l.isEnabled);
  const canHideBranding = isPremiumTier(subscriptionTier) && showBranding;

  const activeVideoUrl = backgroundType === "video" && backgroundVideo ? backgroundVideo : null;
  const backgroundStyle: React.CSSProperties = activeVideoUrl
    ? { backgroundColor: "transparent", color: textColor }
    : {
        background:
          backgroundType === "gradient" && backgroundGradient
            ? backgroundGradient
            : backgroundColor || "#0d1117",
        color: textColor,
      };

  const getButtonClass = () => {
    switch (buttonStyle) {
      case "pill":
        return "rounded-full";
      case "square":
        return "rounded-none";
      case "shadow":
        return "rounded-2xl shadow-[4px_4px_0_0_rgba(0,0,0,0.85)] border-2 border-black";
      case "outlined":
        return "rounded-2xl border-2 bg-transparent";
      case "glass":
        return "rounded-2xl backdrop-blur-md shadow-lg";
      case "neon":
        return "rounded-full shadow-[0_0_15px_rgba(16,185,129,0.5)]";
      default:
        return "rounded-2xl";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-950 font-sans">
      <DynamicFontLoader font={fontHeading} />

      {/* TOP STICKY BAR: Back to Dashboard, Undo/Redo, Live link, Save (>= 44pt targets) */}
      <header className="relative z-30 flex min-h-[56px] shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/70 px-3 pt-[max(0.25rem,env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href="/dashboard"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-transform hover:bg-white/20 active:scale-[0.97]"
            title="Dashboardga qaytish"
            aria-label="Dashboardga qaytish"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="truncate font-heading text-sm font-extrabold tracking-tight text-white">
            @{username}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className="flex h-11 w-10 items-center justify-center rounded-xl text-white/80 transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30"
            title="Ortga (Undo)"
            aria-label="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className="flex h-11 w-10 items-center justify-center rounded-xl text-white/80 transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30"
            title="Oldinga (Redo)"
            aria-label="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <a
            href={`/${username}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-transform hover:bg-white/20 active:scale-[0.97]"
            title="Jonli profilni ochish"
            aria-label="Jonli profilni ochish"
          >
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 shadow-md transition-transform hover:bg-emerald-400 active:scale-[0.97] disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Saqlash</span>
          </button>
        </div>
      </header>

      {/* ALWAYS-VISIBLE LIVE DESIGN PREVIEW */}
      <main
        style={backgroundStyle}
        className="relative flex-1 overflow-y-auto overflow-x-hidden px-4 pb-32 pt-5 scrollbar-none transition-colors duration-300"
      >
        {/* Background Video with Effects, Tint & Noise */}
        {activeVideoUrl && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <video
              autoPlay
              loop
              muted
              playsInline
              key={activeVideoUrl}
              className={cn(
                "h-full w-full scale-105 object-cover transition-all duration-300",
                wallpaperEffect === "mono" && "grayscale contrast-125",
                wallpaperEffect === "blur" && "scale-110 blur-md",
                wallpaperEffect === "halftone" && "contrast-150 brightness-95"
              )}
              src={activeVideoUrl}
            />
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={{ backgroundColor: `rgba(0, 0, 0, ${(Number(wallpaperTint ?? 30) / 100) * 0.75})` }}
            />
            {wallpaperNoise && (
              <div
                className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                }}
              />
            )}
          </div>
        )}

        {/* Background Image with Effects, Tint & Noise */}
        {backgroundType === "image" && (
          <div
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            style={
              layout === "hero"
                ? {
                    maskImage:
                      "linear-gradient(to bottom, transparent 0%, transparent 155px, rgba(0, 0, 0, 0.4) 200px, black 240px, black 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, transparent 0%, transparent 155px, rgba(0, 0, 0, 0.4) 200px, black 240px, black 100%)",
                  }
                : undefined
            }
          >
            <img
              src={backgroundImage || CURATED_WALLPAPERS[0].url}
              alt=""
              className={cn(
                "h-full w-full object-cover transition-all duration-300",
                wallpaperEffect === "mono" && "grayscale contrast-125",
                wallpaperEffect === "blur" && "scale-110 blur-md",
                wallpaperEffect === "halftone" && "contrast-150 brightness-95"
              )}
            />
            {wallpaperEffect === "halftone" && (
              <div
                className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply"
                style={{
                  backgroundImage: "radial-gradient(circle at center, black 1.5px, transparent 1.6px)",
                  backgroundSize: "6px 6px",
                }}
              />
            )}
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={{ backgroundColor: `rgba(0, 0, 0, ${(Number(wallpaperTint ?? 20) / 100) * 0.75})` }}
            />
            {wallpaperNoise && (
              <div
                className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                }}
              />
            )}
          </div>
        )}

        {/* Blur Mesh Background */}
        {backgroundType === "blur" && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute -inset-10 scale-125 bg-gradient-to-tr from-lime-800 via-amber-700 to-emerald-900 opacity-90 blur-2xl" />
            <div
              className="absolute inset-0"
              style={{ backgroundColor: `rgba(0, 0, 0, ${(Number(wallpaperTint ?? 20) / 100) * 0.6})` }}
            />
            {wallpaperNoise && (
              <div
                className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                }}
              />
            )}
          </div>
        )}

        {/* Pattern Background */}
        {backgroundType === "pattern" && (
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundColor: backgroundColor || "#5d7c0b",
              backgroundImage: "radial-gradient(rgba(255,255,255,0.25) 1.5px, transparent 0)",
              backgroundSize: "12px 12px",
            }}
          />
        )}

        {/* Subtle Grain Noise on Color/Gradient/Pattern */}
        {wallpaperNoise && backgroundType !== "image" && backgroundType !== "blur" && !activeVideoUrl && (
          <div
            className="pointer-events-none absolute inset-0 z-0 opacity-25 mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />
        )}

        {/* Live Sticker Decoration */}
        {stickersEnabled && (
          <ProfileSticker
            theme={{
              stickersEnabled,
              stickerId,
              stickerUrl,
              stickerPosition,
              stickerAnimation,
              stickerSize,
              stickerRotation,
              stickerLink,
              stickerPosX,
              stickerPosY,
            }}
            inPreview
          />
        )}

        {/* HERO LAYOUT with accurate Hero Fade & Darken */}
        {layout === "hero" &&
          (() => {
            const fadeCfg = getHeroFadeConfig(theme?.heroFade);
            const topDark = fadeCfg.topDarken(theme?.heroDarken || "balanced");
            const safeBannerImg =
              bannerUrl && !isVideoMediaUrl(bannerUrl) ? bannerUrl : null;
            const heroSrc =
              avatarUrl ||
              safeBannerImg ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1000&auto=format&fit=crop&q=85";

            return (
              <>
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-64 w-full"
                  style={{ backgroundColor: backgroundColor || "#000000" }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-64 w-full overflow-hidden"
                  style={{
                    maskImage: fadeCfg.maskGradient,
                    WebkitMaskImage: fadeCfg.maskGradient,
                  }}
                >
                  <img src={heroSrc} alt={displayName} className="h-full w-full object-cover object-top" />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to bottom, rgba(0, 0, 0, ${topDark}) 0%, transparent 65%)`,
                    }}
                  />
                </div>
              </>
            );
          })()}

        <div
          className={cn(
            "relative z-10 mx-auto flex max-w-sm flex-col items-center text-center",
            layout === "hero" ? "pt-36" : "pt-2"
          )}
        >
          {layout === "banner" && (
            <div className="relative mb-4 w-full">
              <div className="h-28 w-full overflow-hidden rounded-2xl border border-white/20 bg-zinc-900 shadow-md">
                <BannerMedia
                  src={bannerUrl}
                  alt="Profile Banner"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative z-10 -mt-12 flex justify-center">
                <div
                  className="h-20 w-20 overflow-hidden rounded-full bg-zinc-900 shadow-xl"
                  style={
                    hasActiveStories
                      ? {
                          padding: "3px",
                          backgroundImage: storyRingBg,
                        }
                      : {
                          borderWidth: "4px",
                          borderStyle: "solid",
                          borderColor: accentColor || "#10b981",
                        }
                  }
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full text-xl font-bold text-white">
                      {username.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {layout === "cutout" && (
            <div className="relative mb-3 flex h-28 w-28 items-end justify-center overflow-hidden">
              <div
                className="absolute inset-0 rounded-full opacity-60 blur-xl"
                style={{
                  background: hasActiveStories ? storyRingBg : accentColor,
                }}
              />
              <img
                src={
                  avatarUrl ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80"
                }
                alt=""
                className="relative z-10 h-full w-auto object-contain [mask-image:linear-gradient(to_bottom,black_80%,transparent_100%)]"
              />
            </div>
          )}

          {layout === "shape" && (
            <div
              className="relative mb-3 flex h-24 w-24 items-center justify-center p-1 shadow-2xl transition-all duration-300"
              style={{
                borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%",
                ...(hasActiveStories
                  ? { backgroundImage: storyRingBg }
                  : { backgroundColor: accentColor }),
              }}
            >
              <div
                className="h-full w-full overflow-hidden"
                style={{ borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%" }}
              >
                <img
                  src={
                    avatarUrl ||
                    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                  }
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          {layout === "classic" && (
            <div
              className="relative mb-3 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-2xl"
              style={
                hasActiveStories
                  ? {
                      padding: "3px",
                      backgroundImage: storyRingBg,
                    }
                  : {
                      borderWidth: "2px",
                      borderStyle: "solid",
                      borderColor: accentColor || "#10b981",
                    }
              }
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-black/50 text-2xl font-black text-white">
                  {username.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5">
            <h2
              style={{ fontFamily: getFontFamilyCss(fontHeading), color: textColor }}
              className="text-xl font-extrabold tracking-tight drop-shadow-md"
            >
              {displayName}
            </h2>
            {(profile?.vipBadge || (profile?.verified && isPremiumTier(subscriptionTier))) && (
              <VerifiedBadge variant={profile?.vipBadge ? "vip" : "blue"} size="sm" />
            )}
          </div>
          <p className="text-xs font-semibold opacity-80">@{username}</p>
          {profile?.bio && (
            <p className="mt-1.5 line-clamp-2 max-w-[260px] text-xs leading-relaxed opacity-85">
              {profile.bio}
            </p>
          )}

          {/* Embedded Music Card (when card layout active) */}
          {spotifyMusicEnabled &&
            spotifyMusicLayout === "card" &&
            (spotifyTrackTitle || spotifyTrackUrl || spotifyTrackPreview) && (
              <div className="mt-4 flex w-full items-center gap-2.5 rounded-2xl border border-white/15 bg-zinc-950/80 p-2.5 text-left text-white shadow-lg backdrop-blur-md">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-600/30">
                  {spotifyTrackImage ? (
                    <img
                      src={spotifyTrackImage}
                      alt={spotifyTrackTitle || "Music"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Music className="h-4 w-4 text-emerald-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold leading-tight text-white">
                    {spotifyTrackTitle || "Profil Musiqasi"}
                  </p>
                  <p className="truncate text-[9.5px] text-zinc-400">
                    {spotifyTrackArtist || "Spotify / Audio"}
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
              </div>
            )}

          {/* Links Stack with accurate styles, radius, border */}
          <div className="mt-5 w-full space-y-2.5">
            {(enabledLinks.length > 0
              ? enabledLinks
              : [
                  { id: "sample-1", title: "Mening Telegram kanalim" },
                  { id: "sample-2", title: "YouTube / Portfolio" },
                ]
            ).map((link) => (
              <div
                key={link.id}
                style={{
                  backgroundColor: buttonStyle === "outlined" ? "transparent" : buttonColor,
                  color: buttonTextColor,
                  borderColor: buttonBorderColor || buttonColor,
                  borderRadius:
                    buttonStyle === "pill" || buttonStyle === "neon"
                      ? "9999px"
                      : buttonStyle === "square"
                        ? "4px"
                        : buttonRadius,
                }}
                className={cn(
                  "relative flex w-full items-center justify-center gap-1.5 border p-3.5 text-center text-sm font-bold shadow-sm transition-all",
                  getButtonClass(),
                  animationsEnabled ? getLinkAnimationClass((link as { animation?: string | null }).animation) : ""
                )}
              >
                <span className="truncate">{link.title}</span>
                {Boolean((link as { lockType?: string | null }).lockType && (link as { lockType?: string | null }).lockType !== "none") && (
                  <Lock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                )}
              </div>
            ))}
          </div>

          {/* Floating Music Pill indicator (when floating layout active) */}
          {spotifyMusicEnabled &&
            spotifyMusicLayout !== "card" &&
            (spotifyTrackTitle || spotifyTrackUrl || spotifyTrackPreview) && (
              <div className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-zinc-950/85 px-3 py-1.5 text-left text-white shadow-lg backdrop-blur-md">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                  <Play className="ml-0.5 h-3 w-3 fill-current" />
                </span>
                <span className="truncate text-[11px] font-bold">
                  {spotifyTrackTitle || "Profil Musiqasi"}
                </span>
              </div>
            )}

          {!canHideBranding && (
            <div className="mt-6 flex flex-col items-center">
              <span className="rounded-full bg-white px-5 py-2 text-xs font-bold text-zinc-950 shadow-xl">
                Get your own BioSpace
              </span>
              <p className="mt-2 text-[10px] opacity-60">
                Cookie Preferences • Report • Privacy
              </p>
            </div>
          )}
        </div>
      </main>

      {/* ALL-IN-ONE SPRING BOTTOM SHEET (Contains 100% of every Studio's controls!) */}
      <AnimatePresence>
        {activeTool !== null && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setActiveTool(null)}
              className="fixed inset-0 z-30 bg-black/35"
              aria-hidden="true"
            />
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
              animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
              transition={reduceMotion ? { duration: 0.15 } : SPRING_SNAP}
              drag={reduceMotion ? false : "y"}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 360 }}
              dragElastic={{ top: 0.04, bottom: 0.3 }}
              onDragEnd={handleSheetDragEnd}
              role="dialog"
              aria-modal="true"
              className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[64dvh] flex-col overflow-hidden rounded-t-[28px] border-t border-border/80 bg-background/95 text-foreground shadow-[0_-15px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
            >
              {/* Drag Bar + Header (Drag ONLY initiates from here so sliders & Drag&Drop never conflict!) */}
              <div
                onPointerDown={(e) => {
                  if (!reduceMotion) dragControls.start(e);
                }}
                className="shrink-0 touch-none select-none border-b border-border/70 px-4 pb-2.5 pt-2"
              >
                <div className="mb-2 flex justify-center">
                  <span className="h-1 w-10 rounded-full bg-foreground/20" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <h3 className="truncate font-heading text-sm font-bold text-foreground">
                      {activeTool === "theme"
                        ? "Mavzular (1-Click)"
                        : activeTool === "header"
                          ? "Profil qalpog'i va tartib"
                          : activeTool === "wallpaper"
                            ? "Fon rasmi (Wallpaper)"
                            : activeTool === "buttons"
                              ? "Tugmalar"
                              : activeTool === "text"
                                ? "Matn va Shriftlar"
                                : activeTool === "colors"
                                  ? "Ranglar"
                                  : activeTool === "stickers"
                                    ? "Stikerlar va Audio"
                                    : "Pastki qism (Footer)"}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTool(null)}
                    aria-label="Yopish"
                    className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface/80 hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Sheet Body with Full Studios */}
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3.5 pb-6 scrollbar-thin sm:p-5">
                {/* 1. THEME */}
                {activeTool === "theme" && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {MOBILE_THEMES.map((themeItem) => {
                      const isActive =
                        (themeItem.bgType === "color" && backgroundColor === themeItem.bgColor) ||
                        (themeItem.bgType === "gradient" && backgroundGradient === themeItem.bgGradient);
                      return (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => applyPreset(themeItem)}
                          className={cn(
                            "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-all active:scale-[0.98]",
                            isActive
                              ? "border-2 border-emerald-500 bg-emerald-500/[0.08] ring-1 ring-emerald-400/40"
                              : "border-border/80 bg-surface/40 hover:border-border"
                          )}
                        >
                          <div
                            className="mb-2.5 flex h-12 w-full items-center justify-center rounded-xl border border-white/10 p-2 shadow-inner"
                            style={{
                              background:
                                themeItem.bgType === "gradient" ? themeItem.bgGradient : themeItem.bgColor,
                            }}
                          >
                            <div
                              className="h-5 w-3/4 rounded-full border shadow-sm"
                              style={{
                                backgroundColor: themeItem.buttonColor,
                                borderColor: themeItem.buttonBorderColor,
                              }}
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold text-foreground">
                                {themeItem.name}
                              </span>
                              {isActive && (
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[10px] text-text-secondary">
                              {themeItem.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 2. HEADER & LAYOUT STUDIO (Full Hero/Banner/Classic Video/Title) */}
                {activeTool === "header" && (
                  <HeaderLayoutCard
                    layout={layout}
                    onLayoutChange={async (l) => {
                      updateProfile({ layout: l });
                      try {
                        await fetch("/api/profile", {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ layout: l }),
                        });
                      } catch {}
                    }}
                    avatarUrl={avatarUrl}
                    onAvatarChange={(url) => updateProfile({ avatarUrl: url })}
                    bannerUrl={bannerUrl}
                    onBannerChange={(url) => updateProfile({ bannerUrl: url })}
                    title={displayName}
                    onTitleChange={(val) => updateProfile({ displayName: val })}
                  />
                )}

                {/* 3. FULL WALLPAPER STUDIO */}
                {activeTool === "wallpaper" && (
                  <WallpaperStudio
                    backgroundType={
                      backgroundType === "video"
                        ? "video"
                        : backgroundType === "color"
                          ? "color"
                          : backgroundType === "image"
                            ? "image"
                            : backgroundType === "pattern"
                              ? "pattern"
                              : backgroundType === "blur"
                                ? "blur"
                                : "gradient"
                    }
                    onBackgroundTypeChange={(type) => {
                      setBackgroundType(type);
                      applyThemeUpdate({ backgroundType: type }, 0, true);
                    }}
                    backgroundImage={backgroundImage}
                    onBackgroundImageChange={(url) => {
                      setBackgroundImage(url);
                      setBackgroundType("image");
                      applyThemeUpdate({ backgroundImage: url, backgroundType: "image" }, 0, true);
                    }}
                    backgroundColor={backgroundColor}
                    onBackgroundColorChange={(color) => {
                      setBackgroundColor(color);
                      applyThemeUpdate({ backgroundColor: color }, 200, false);
                    }}
                    backgroundGradient={backgroundGradient}
                    onBackgroundGradientChange={(grad) => {
                      setBackgroundGradient(grad);
                      applyThemeUpdate({ backgroundGradient: grad }, 0, true);
                    }}
                    backgroundVideo={backgroundVideo}
                    onBackgroundVideoChange={(videoUrl) => {
                      setBackgroundVideo(videoUrl);
                      const nextType = videoUrl ? "video" : "color";
                      setBackgroundType(nextType);
                      applyThemeUpdate({ backgroundVideo: videoUrl, backgroundType: nextType }, 0, true);
                    }}
                    wallpaperEffect={wallpaperEffect}
                    onWallpaperEffectChange={(eff) => {
                      setWallpaperEffect(eff);
                      applyThemeUpdate({ wallpaperEffect: eff }, 0, true);
                    }}
                    wallpaperTint={wallpaperTint}
                    onWallpaperTintChange={(tint) => {
                      setWallpaperTint(tint);
                      applyThemeUpdate({ wallpaperTint: tint }, 150, false);
                    }}
                    wallpaperNoise={wallpaperNoise}
                    onWallpaperNoiseChange={(noise) => {
                      setWallpaperNoise(noise);
                      applyThemeUpdate({ wallpaperNoise: noise }, 0, true);
                    }}
                    gradientStyle={gradientStyle}
                    onGradientStyleChange={(style) => {
                      setGradientStyle(style);
                      applyThemeUpdate({ gradientStyle: style }, 0, true);
                    }}
                    gradientColor={gradientColor}
                    onGradientColorChange={(color) => {
                      setGradientColor(color);
                      applyThemeUpdate({ gradientColor: color }, 150, false);
                    }}
                    gradientDirection={gradientDirection}
                    onGradientDirectionChange={(dir) => {
                      setGradientDirection(dir);
                      applyThemeUpdate({ gradientDirection: dir }, 0, true);
                    }}
                  />
                )}

                {/* 4. FULL BUTTONS STUDIO */}
                {activeTool === "buttons" && (
                  <Card className="overflow-hidden p-4 sm:p-5 space-y-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Sliders className="h-4 w-4 text-emerald-500" />
                        <Label className="text-xs font-bold text-foreground">Tugma shakli va geometriyasi</Label>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {BUTTON_STYLES.map((b) => {
                          const isSelected = buttonStyle === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setButtonStyle(b.id);
                                setButtonRadius(b.radius);
                                applyThemeUpdate({ buttonStyle: b.id, buttonRadius: b.radius }, 0, true);
                              }}
                              className={cn(
                                "rounded-xl border p-3 text-center transition-all active:scale-[0.98]",
                                isSelected
                                  ? "border-emerald-500 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300"
                                  : "border-border/80 bg-surface/40 text-text-secondary hover:text-foreground"
                              )}
                            >
                              <span
                                className="mx-auto mb-2 block h-6 w-full border border-current opacity-80"
                                style={{ borderRadius: b.radius }}
                              />
                              <span className="text-[11px] font-semibold">{b.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 border-t border-border/70 pt-4 sm:grid-cols-3">
                      <StudioColorField
                        label="Button Fill Color"
                        value={buttonColor}
                        onChange={(value) => {
                          setButtonColor(value);
                          applyThemeUpdate({ buttonColor: value }, 250);
                        }}
                      />
                      <StudioColorField
                        label="Button Text & Icon Color"
                        value={buttonTextColor}
                        onChange={(value) => {
                          setButtonTextColor(value);
                          applyThemeUpdate({ buttonTextColor: value }, 250);
                        }}
                      />
                      <StudioColorField
                        label="Border & Highlight Ring"
                        value={buttonBorderColor}
                        onChange={(value) => {
                          setButtonBorderColor(value);
                          applyThemeUpdate({ buttonBorderColor: value }, 250);
                        }}
                      />
                    </div>
                  </Card>
                )}

                {/* 5. FULL TYPOGRAPHY STUDIO */}
                {activeTool === "text" && (
                  <TypographyStudio
                    currentFont={fontHeading}
                    onFontChange={(f) => {
                      setFontHeading(f);
                      applyThemeUpdate({ fontHeading: f, fontBody: "Inter" }, 0, true);
                      toast.success(`Shrift tanlandi: ${f}`);
                    }}
                    textColor={textColor}
                    onTextColorChange={(val) => {
                      setTextColor(val);
                      applyThemeUpdate({ textColor: val }, 250);
                    }}
                    accentColor={accentColor}
                    onAccentColorChange={(val) => {
                      setAccentColor(val);
                      applyThemeUpdate({ accentColor: val }, 250);
                    }}
                    displayName={displayName}
                    avatarUrl={avatarUrl}
                  />
                )}

                {/* 6. FULL COLORS STUDIO */}
                {activeTool === "colors" && (
                  <Card className="overflow-hidden p-4 sm:p-5 space-y-5">
                    <div className="flex items-center gap-2.5">
                      <Palette className="h-4 w-4 text-emerald-500" />
                      <div>
                        <h4 className="text-sm font-bold text-foreground">Ranglar studiyasi</h4>
                        <p className="text-[11px] text-text-secondary">
                          Fon, tugmalar, matn va urg&apos;u ranglarini alohida sozlang.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <StudioColorField
                        label="Background Color (Base)"
                        value={backgroundColor}
                        onChange={(val) => {
                          setBackgroundColor(val);
                          applyThemeUpdate({ backgroundColor: val }, 250);
                        }}
                      />
                      <StudioColorField
                        label="Button Fill Color"
                        value={buttonColor}
                        onChange={(val) => {
                          setButtonColor(val);
                          applyThemeUpdate({ buttonColor: val }, 250);
                        }}
                      />
                      <StudioColorField
                        label="Text Color"
                        value={textColor}
                        onChange={(val) => {
                          setTextColor(val);
                          applyThemeUpdate({ textColor: val }, 250);
                        }}
                      />
                      <StudioColorField
                        label="Accent / Highlights"
                        value={accentColor}
                        onChange={(val) => {
                          setAccentColor(val);
                          applyThemeUpdate({ accentColor: val }, 250);
                        }}
                      />
                    </div>
                  </Card>
                )}

                {/* 7. FULL STICKERS & SPOTIFY AUDIO STUDIOS */}
                {activeTool === "stickers" && (
                  <div className="space-y-5">
                    <StickersStudio
                      enabled={stickersEnabled}
                      onEnabledChange={(val) => {
                        setStickersEnabled(val);
                        applyThemeUpdate({ stickersEnabled: val }, 0, true);
                      }}
                      stickerId={stickerId}
                      onStickerIdChange={(id) => {
                        setStickerId(id);
                        applyThemeUpdate({ stickerId: id }, 0, true);
                      }}
                      stickerUrl={stickerUrl}
                      onStickerUrlChange={(url) => {
                        setStickerUrl(url);
                        applyThemeUpdate({ stickerUrl: url }, 0, true);
                      }}
                      stickerPosition={stickerPosition}
                      onPositionChange={(pos) => {
                        setStickerPosition(pos);
                        applyThemeUpdate({ stickerPosition: pos }, 0, true);
                      }}
                      stickerAnimation={stickerAnimation}
                      onAnimationChange={(anim) => {
                        setStickerAnimation(anim);
                        applyThemeUpdate({ stickerAnimation: anim }, 0, true);
                      }}
                      stickerSize={stickerSize}
                      onSizeChange={(sz) => {
                        setStickerSize(sz);
                        applyThemeUpdate({ stickerSize: sz }, 0, true);
                      }}
                      stickerRotation={stickerRotation}
                      onRotationChange={(rot) => {
                        setStickerRotation(rot);
                        applyThemeUpdate({ stickerRotation: rot }, 0, true);
                      }}
                      stickerLink={stickerLink}
                      onLinkChange={(link) => {
                        setStickerLink(link);
                        applyThemeUpdate({ stickerLink: link }, 300);
                      }}
                      stickerPosX={stickerPosX}
                      onPosXChange={(x) => {
                        setStickerPosX(x);
                        setStickerPosition("custom");
                        applyThemeUpdate({ stickerPosX: x, stickerPosition: "custom" }, 150);
                      }}
                      stickerPosY={stickerPosY}
                      onPosYChange={(y) => {
                        setStickerPosY(y);
                        setStickerPosition("custom");
                        applyThemeUpdate({ stickerPosY: y, stickerPosition: "custom" }, 150);
                      }}
                      creatorAvatar={avatarUrl}
                      creatorName={displayName}
                    />

                    <SpotifyMusicCard
                      enabled={spotifyMusicEnabled}
                      onEnabledChange={(val) => {
                        setSpotifyMusicEnabled(val);
                        applyThemeUpdate({ spotifyMusicEnabled: val }, 0, true);
                      }}
                      trackUrl={spotifyTrackUrl}
                      trackTitle={spotifyTrackTitle}
                      trackArtist={spotifyTrackArtist}
                      trackImage={spotifyTrackImage}
                      trackPreview={spotifyTrackPreview}
                      layout={spotifyMusicLayout}
                      onLayoutChange={(l) => {
                        setSpotifyMusicLayout(l);
                        applyThemeUpdate({ spotifyMusicLayout: l }, 0, true);
                      }}
                      onTrackChange={(data) => {
                        setSpotifyTrackUrl(data.trackUrl);
                        setSpotifyTrackTitle(data.trackTitle);
                        setSpotifyTrackArtist(data.trackArtist);
                        setSpotifyTrackImage(data.trackImage);
                        setSpotifyTrackPreview(data.trackPreview || null);
                        applyThemeUpdate(
                          {
                            spotifyTrackUrl: data.trackUrl,
                            spotifyTrackTitle: data.trackTitle,
                            spotifyTrackArtist: data.trackArtist,
                            spotifyTrackImage: data.trackImage,
                            spotifyTrackPreview: data.trackPreview || null,
                          },
                          0,
                          true
                        );
                      }}
                    />
                  </div>
                )}

                {/* 8. FULL FOOTER SETTINGS */}
                {activeTool === "footer" && (
                  <Card className="overflow-hidden p-0">
                    <div className="divide-y divide-border/70">
                      <div className="flex items-center justify-between gap-4 p-4">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[13px] font-bold text-foreground">
                            Smooth entrance animations
                          </h4>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
                            Delicate fade and spring animations when visitors load your profile.
                          </p>
                        </div>
                        <Switch
                          checked={animationsEnabled}
                          className="shrink-0"
                          onCheckedChange={(val) => {
                            setAnimationsEnabled(val);
                            applyThemeUpdate({ animationsEnabled: val }, 0, true);
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-4 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-[13px] font-bold text-foreground">
                              BioSpace branding footer
                            </h4>
                            <Badge variant={isPremiumTier(subscriptionTier) ? "pro" : "outline"} className="text-[9px]">
                              {isPremiumTier(subscriptionTier) ? "PRO ACTIVE" : "PRO FEATURE"}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
                            Remove the &ldquo;Join on BioSpace&rdquo; footer tag on your public page.
                          </p>
                        </div>
                        <Switch
                          checked={showBranding}
                          className="shrink-0"
                          disabled={!isPremiumTier(subscriptionTier)}
                          onCheckedChange={(val) => {
                            setShowBranding(val);
                            applyThemeUpdate({ showBranding: val }, 0, true);
                          }}
                        />
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* DOCKED SAFE-AREA SCROLLABLE BOTTOM TOOLBAR: ALL 8 DESIGN TOOLS RIGHT IN PLACE */}
      <nav
        aria-label="Mobile Design Toolbar"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-zinc-950/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
      >
        <div className="flex w-full items-center gap-1 overflow-x-auto px-2 scrollbar-none">
          {[
            {
              id: "theme" as const,
              label: "Mavzu",
              icon: (
                <div
                  style={{
                    background: backgroundType === "gradient" ? backgroundGradient : backgroundColor,
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20"
                >
                  <span className="text-[9px] font-black text-white">Aa</span>
                </div>
              ),
            },
            {
              id: "header" as const,
              label: "Qalpoq",
              icon: (
                <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-zinc-800">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Layout className="h-3.5 w-3.5 text-white" />
                  )}
                </div>
              ),
            },
            {
              id: "wallpaper" as const,
              label: "Fon",
              icon: (
                <div
                  style={{
                    background: backgroundType === "gradient" ? backgroundGradient : backgroundColor,
                  }}
                  className="h-7 w-7 rounded-lg border border-white/20"
                />
              ),
            },
            {
              id: "buttons" as const,
              label: "Tugma",
              icon: (
                <div className="flex h-7 w-7 items-center justify-center">
                  <div
                    style={{ backgroundColor: buttonColor }}
                    className={cn(
                      "h-4 w-7 border border-white/20",
                      buttonStyle === "pill" ? "rounded-full" : "rounded"
                    )}
                  />
                </div>
              ),
            },
            {
              id: "text" as const,
              label: "Shrift",
              icon: (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-zinc-900">
                  <span className="font-heading text-xs font-bold text-white">Aa</span>
                </div>
              ),
            },
            {
              id: "colors" as const,
              label: "Rang",
              icon: (
                <div className="flex h-7 w-7 overflow-hidden rounded-full border border-white/20">
                  <div style={{ backgroundColor: accentColor }} className="h-full w-1/2" />
                  <div style={{ backgroundColor }} className="h-full w-1/2" />
                </div>
              ),
            },
            {
              id: "stickers" as const,
              label: "Stiker/Audio",
              icon: (
                <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-zinc-900">
                  {renderStickerById(stickerId || "big_sale", stickerUrl, 20)}
                </div>
              ),
            },
            {
              id: "footer" as const,
              label: "Footer",
              icon: (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-zinc-900">
                  <Asterisk className="h-4 w-4 text-white" />
                </div>
              ),
            },
          ].map((tool) => {
            const isSelected = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(isSelected ? null : tool.id)}
                className={cn(
                  "flex min-h-[48px] min-w-[64px] flex-1 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 transition-all active:scale-95",
                  isSelected ? "bg-emerald-500/20 text-emerald-400" : "text-zinc-400 hover:text-white"
                )}
              >
                {tool.icon}
                <span className="text-[10px] font-bold leading-none">{tool.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
