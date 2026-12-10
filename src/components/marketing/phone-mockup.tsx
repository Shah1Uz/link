"use client";

import React, { useState } from "react";
import {
  Signal,
  Wifi,
  BatteryMedium,
  Music,
  Lock,
  Send,
} from "lucide-react";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { VinylDisc } from "@/components/shared/vinyl-disc";
import { parseMusicTracks, parseSpotifyPlaylists } from "@/lib/music-playlist";
import {
  formatRelativeActive,
  getMessageMeAnimationClass,
} from "@/lib/message-me";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { YouTubeEmbed } from "@/components/shared/youtube-embed";
import { InstagramEmbed } from "@/components/shared/instagram-embed";
import { TikTokEmbed } from "@/components/shared/tiktok-embed";
import { groupLinksWithYouTubeCarousels, formatUrlForHref, getHeroFadeConfig, isVideoMediaUrl, getLinkAnimationClass } from "@/lib/utils";
import { BannerMedia } from "@/components/shared/banner-media";
import { ProfileSticker } from "@/components/profile/profile-sticker";
import { PublicMediaGallery } from "@/components/profile/public-media-gallery";
import type { MediaGalleryItem } from "@/lib/media-gallery";
import { getStoryRingBackground } from "@/components/profile/story-viewer-modal";
import { getFontFamilyCss } from "@/lib/fonts-catalog";
import { DynamicFontLoader } from "@/components/shared/dynamic-font-loader";

interface PhoneMockupProps {
  displayName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string | null;
  layout?: string;
  verified?: boolean;
  vipBadge?: boolean;
  badgeEmoji?: string | null;
  hasActiveStories?: boolean;
  allStoriesViewed?: boolean;
  theme?: {
    backgroundColor?: string;
    backgroundType?: string;
    backgroundGradient?: string;
    backgroundImage?: string | null;
    backgroundVideo?: string | null;
    buttonStyle?: string;
    buttonColor?: string;
    buttonTextColor?: string;
    buttonBorderColor?: string;
    buttonRadius?: string;
    textColor?: string;
    accentColor?: string;
    fontHeading?: string;
    animationsEnabled?: boolean;
    showBranding?: boolean;
    heroBlur?: string;
    heroFade?: string;
    heroDarken?: string;
    stickersEnabled?: boolean;
    stickerId?: string | null;
    stickerUrl?: string | null;
    stickerPosition?: string | null;
    stickerAnimation?: string | null;
    stickerSize?: string | null;
    stickerRotation?: string | null;
    stickerLink?: string | null;
    stickerPosX?: number | null;
    stickerPosY?: number | null;
    wallpaperEffect?: string | null;
    wallpaperTint?: number | null;
    wallpaperNoise?: boolean | null;
    gradientStyle?: string | null;
    gradientColor?: string | null;
    gradientDirection?: string | null;
    spotifyMusicEnabled?: boolean;
    spotifyTrackTitle?: string | null;
    spotifyTrackArtist?: string | null;
    spotifyTrackImage?: string | null;
    spotifyTrackUrl?: string | null;
    spotifyTrackPreview?: string | null;
    spotifyAlbumTitle?: string | null;
    spotifyPlaylistJson?: string | null;
    spotifyMusicLayout?: string | null;
  };
  links?: Array<{
    id: string;
    title: string;
    url: string;
    icon?: string | null;
    thumbnail?: string | null;
    displayMode?: string | null;
    layoutStyle?: string | null;
    animation?: string | null;
    lockType?: string | null;
    isLocked?: boolean;
    isPinned?: boolean;
    clicksCount?: number;
  }>;
  mediaItems?: MediaGalleryItem[];
  socialAccounts?: Array<{
    id: string;
    platform: string;
    profileUrl: string;
  }>;
  socialIconsEnabled?: boolean;
  socialIconsPosition?: "top" | "bottom";
  mediaGallery?: {
    enabled?: boolean;
    title?: string | null;
    layout?: string | null;
    radius?: string | null;
    aspect?: string | null;
    autoplay?: boolean | null;
    intervalSec?: number | null;
  };
  exclusiveGallery?: {
    enabled?: boolean;
    title?: string | null;
    count?: number;
  };
  messageMe?: {
    enabled?: boolean;
    title?: string | null;
    subtitle?: string | null;
    display?: "classic" | "featured";
    thumbnail?: string | null;
    animation?: string | null;
    lastActiveAt?: string | null;
  };
  interactive?: boolean;
}

export function PhoneMockup({
  displayName = "@shahuztech",
  username = "shahuztech",
  bio = "Tech entrepreneur, YouTuber & full-stack architect building modern web products. 🚀",
  avatarUrl,
  bannerUrl,
  layout = "classic",
  verified = true,
  vipBadge = false,
  badgeEmoji = null,
  hasActiveStories = false,
  allStoriesViewed = false,
  theme = {
    backgroundColor: "#000000",
    backgroundType: "gradient",
    backgroundGradient: "linear-gradient(180deg, #000000 0%, #031402 32%, #163a05 65%, #3d7e05 100%)",
    buttonStyle: "filled",
    buttonColor: "#10b981",
    buttonTextColor: "#042f2e",
    buttonBorderColor: "#34d399",
    buttonRadius: "16px",
    textColor: "#ffffff",
    accentColor: "#a3e635",
  },
  links = [
    {
      id: "1",
      title: "YouTube Channel (150k+ Subs)",
      url: "https://youtube.com",
      icon: "youtube",
      isPinned: true,
    },
    {
      id: "2",
      title: "GitHub Portfolio & Open Source",
      url: "https://github.com",
      icon: "github",
      isPinned: false,
    },
    {
      id: "3",
      title: "BioSpace — Next-Gen Link-in-Bio",
      url: "https://biospace.site",
      icon: "website",
      isPinned: true,
    },
    {
      id: "4",
      title: "X / Twitter Tech Threads",
      url: "https://x.com",
      icon: "twitter",
      isPinned: false,
    },
    {
      id: "5",
      title: "Telegram VIP Community",
      url: "https://t.me",
      icon: "telegram",
      isPinned: false,
    },
  ],
  mediaItems = [],
  socialAccounts = [],
  socialIconsEnabled = true,
  socialIconsPosition = "top",
  mediaGallery,
  exclusiveGallery,
  messageMe,
  interactive = true,
}: PhoneMockupProps) {
  const [clickedLink, setClickedLink] = useState<string | null>(null);

  const activeVideoUrl =
    theme.backgroundType === "video" && Boolean(theme.backgroundVideo)
      ? theme.backgroundVideo
      : null;
  const classicVideoUrl = activeVideoUrl;

  const backgroundStyle = activeVideoUrl
    ? { backgroundColor: "transparent" }
    : theme.backgroundType === "gradient" && theme.backgroundGradient
      ? { background: theme.backgroundGradient }
      : theme.backgroundColor
        ? { backgroundColor: theme.backgroundColor }
        : { backgroundColor: "#0d1117" };

  return (
    <div className="relative mx-auto w-[300px] select-none sm:w-[340px]">
      {/* Ambient aurora halo behind the device */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-6 -top-6 z-0 rounded-[3rem] bg-gradient-to-tr from-emerald-500/25 via-teal-500/[0.08] to-cyan-500/25 blur-3xl"
      />

      {/* Side hardware buttons */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[13px] top-28 z-20 h-10 w-[3px] rounded-full bg-zinc-700 shadow-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[13px] top-[10.5rem] z-20 h-14 w-[3px] rounded-full bg-zinc-700 shadow-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[13px] top-[9.5rem] z-20 h-20 w-[3px] rounded-full bg-zinc-700 shadow-sm"
      />

      {/* Outer Phone Shell — premium bezel frame */}
      <div className="phone-mockup relative rounded-[3.1rem] bg-zinc-950 p-[7px] ring-1 ring-zinc-700/60">
        {/* Screen Area - Smooth Scrollable */}
        <div className="relative overflow-hidden rounded-[2.65rem] bg-zinc-950 ring-1 ring-white/[0.06]">
          {/* Wallpaper / Classic Layout Background Video with High-Contrast Shield */}
          {activeVideoUrl && (
            <div className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden rounded-[2.65rem]">
              <video
                autoPlay
                loop
                muted
                playsInline
                className={`h-full w-full object-cover object-center scale-105 transition-all duration-300 ${theme.wallpaperEffect === "mono"
                  ? "grayscale contrast-125"
                  : theme.wallpaperEffect === "blur"
                    ? "blur-md scale-110"
                    : theme.wallpaperEffect === "halftone"
                      ? "contrast-150 brightness-95"
                      : ""
                  }`}
                src={activeVideoUrl}
              />
              <div
                className="absolute inset-0 transition-colors duration-200"
                style={{
                  backgroundColor: `rgba(0, 0, 0, ${(Number(theme.wallpaperTint ?? 30) / 100) * 0.75})`,
                }}
              />
              {theme.wallpaperNoise && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                  }}
                />
              )}
            </div>
          )}

          {/* Status bar */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-3 text-[10px] font-semibold tracking-tight opacity-90"
            style={{ color: theme.textColor || "#ffffff" }}
          >
            <span>9:41</span>
            <div className="flex items-center gap-1">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <BatteryMedium className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Dynamic Island / Speaker Notch */}
          <div className="absolute left-1/2 top-2.5 z-30 flex h-6 w-24 -translate-x-1/2 items-center justify-center rounded-full bg-black shadow-[0_2px_10px_rgba(0,0,0,0.65)] ring-1 ring-white/[0.06]">
            <div className="mr-2 h-2.5 w-2.5 rounded-full bg-zinc-900/90" />
            <div className="h-2 w-2 rounded-full bg-blue-950/80 ring-1 ring-blue-500/20" />
          </div>

          <div
            className="relative z-10 flex h-[660px] max-h-[660px] flex-col overflow-y-auto overflow-x-hidden px-4 pb-7 pt-11 text-center transition-all duration-300 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:px-5"
            style={{
              ...backgroundStyle,
              color: theme.textColor || "#ffffff",
              fontFamily: "var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
          >
            {/* Dynamic Font Loader for the active Heading font */}
            <DynamicFontLoader font={theme.fontHeading} />

            {/* Full-Screen Edge-to-Edge Hero Cover with smooth color gradient fade into theme background */}
            {layout === "hero" && (() => {
              const fadeCfg = getHeroFadeConfig(theme.heroFade);
              const darkenMode = theme.heroDarken || "balanced";
              const topDark = fadeCfg.topDarken(darkenMode);
              const safeBannerImg =
                bannerUrl && !isVideoMediaUrl(bannerUrl) ? bannerUrl : null;
              const heroSrc =
                avatarUrl ||
                safeBannerImg ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80";

              return (
                <>
                  {/* Solid backing under hero cover so background wallpaper NEVER shines through */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-72 w-full rounded-t-[2.65rem]"
                    style={{ backgroundColor: theme.backgroundColor || "#000000" }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-72 w-full overflow-hidden rounded-t-[2.65rem]"
                    style={{
                      maskImage: fadeCfg.maskGradient,
                      WebkitMaskImage: fadeCfg.maskGradient,
                    }}
                  >
                    <img
                      src={heroSrc}
                      alt={displayName}
                      className="h-full w-full object-cover object-top"
                    />

                    {/* Smooth top darken for status bar / icons */}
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
            {/* Wallpaper: Image Background with Effect, Tint & Noise */}
            {theme?.backgroundType === "image" && (
              <div
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                style={
                  layout === "hero"
                    ? {
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, transparent 165px, rgba(0, 0, 0, 0.4) 215px, black 255px, black 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, transparent 165px, rgba(0, 0, 0, 0.4) 215px, black 255px, black 100%)",
                    }
                    : undefined
                }
              >
                <img
                  src={
                    theme.backgroundImage ||
                    "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&auto=format&fit=crop&q=80"
                  }
                  alt="Wallpaper"
                  className={`h-full w-full object-cover transition-all duration-300 ${theme.wallpaperEffect === "mono"
                    ? "grayscale contrast-125"
                    : theme.wallpaperEffect === "blur"
                      ? "blur-md scale-110"
                      : theme.wallpaperEffect === "halftone"
                        ? "contrast-150 brightness-95"
                        : ""
                    }`}
                />
                {theme.wallpaperEffect === "halftone" && (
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
                  style={{
                    backgroundColor: `rgba(0, 0, 0, ${(Number(theme.wallpaperTint ?? 20) / 100) * 0.75})`,
                  }}
                />
                {theme.wallpaperNoise && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Wallpaper: Blur Mesh Background */}
            {theme?.backgroundType === "blur" && (
              <div
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                style={
                  layout === "hero"
                    ? {
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, transparent 165px, rgba(0, 0, 0, 0.4) 215px, black 255px, black 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, transparent 165px, rgba(0, 0, 0, 0.4) 215px, black 255px, black 100%)",
                    }
                    : undefined
                }
              >
                <div className="absolute -inset-10 bg-gradient-to-tr from-lime-800 via-amber-700 to-emerald-900 blur-2xl opacity-90 scale-125" />
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundColor: `rgba(0, 0, 0, ${(Number(theme.wallpaperTint ?? 20) / 100) * 0.6})`,
                  }}
                />
                {theme.wallpaperNoise && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Wallpaper: Pattern Background */}
            {theme?.backgroundType === "pattern" && (
              <div
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  backgroundColor: theme.backgroundColor || "#5d7c0b",
                  backgroundImage: "radial-gradient(rgba(255,255,255,0.25) 1.5px, transparent 0)",
                  backgroundSize: "12px 12px",
                }}
              />
            )}

            {/* Wallpaper: Subtle Grain Noise for Gradient, Color & Pattern */}
            {theme?.wallpaperNoise &&
              theme?.backgroundType !== "image" &&
              theme?.backgroundType !== "blur" && (
                <div
                  className="pointer-events-none absolute inset-0 z-0 opacity-25 mix-blend-overlay"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                  }}
                />
              )}

            {/* Live Sticker Decoration in Mockup */}
            {theme?.stickersEnabled && (
              <ProfileSticker theme={theme} inPreview={true} />
            )}

            {/* Top Header Spacer */}
            <div className="h-3" />

            {/* Profile Header by Selected Layout */}
            <div className="flex flex-col items-center">
              {layout === "hero" ? (
                /* HERO LAYOUT: Expansive Full-Screen edge-to-edge cover with smooth gradient fade */
                <div className="mb-2 flex w-full flex-col items-center pt-36 sm:pt-40">
                  {hasActiveStories && (
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 p-0.5 pr-2.5 text-white backdrop-blur-md">
                      <span
                        className="h-6 w-6 rounded-full p-[1.5px]"
                        style={{ backgroundImage: getStoryRingBackground(allStoriesViewed) }}
                      >
                        <img
                          src={
                            avatarUrl ||
                            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                          }
                          alt={displayName}
                          className="h-full w-full rounded-full border border-black object-cover"
                        />
                      </span>
                      <span className="text-[9px] font-black uppercase tracking-wider">
                        {allStoriesViewed ? "Ko'rildi" : "Story"}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-1.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                    <h2
                      className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] select-none"
                      style={{
                        fontFamily: getFontFamilyCss(theme.fontHeading),
                        color: theme.textColor || "#ffffff",
                      }}
                    >
                      {displayName}
                    </h2>
                    {(badgeEmoji || vipBadge || verified) && (
                      <VerifiedBadge variant={vipBadge ? "vip" : "blue"} emoji={badgeEmoji} size="md" />
                    )}
                  </div>
                  <p
                    className="text-xs font-semibold opacity-90 drop-shadow-[0_1px_5px_rgba(0,0,0,0.85)]"
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    @{username}
                  </p>
                </div>
              ) : layout === "banner" ? (
                /* BANNER LAYOUT */
                <div className="relative mb-4 flex w-full flex-col items-center">
                  <div className="relative h-20 w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-r from-purple-500/30 via-pink-500/20 to-emerald-500/30 shadow-xs">
                    <BannerMedia
                      src={bannerUrl}
                      fallbackSrc="https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600&auto=format&fit=crop&q=80"
                      alt="Banner"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div
                    className="relative z-10 -mt-8 rounded-full shadow-lg transition-transform duration-300 group-hover:scale-105"
                    style={
                      hasActiveStories
                        ? {
                          padding: "2.5px",
                          backgroundImage: getStoryRingBackground(allStoriesViewed),
                        }
                        : {
                          padding: "2px",
                          borderWidth: "2px",
                          borderStyle: "solid",
                          borderColor: theme.accentColor || "#10b981",
                          backgroundColor: theme.backgroundColor || "#0d1117",
                        }
                    }
                  >
                    <div
                      className="rounded-full"
                      style={
                        hasActiveStories
                          ? { padding: "2px", backgroundColor: theme.backgroundColor || "#0d1117" }
                          : undefined
                      }
                    >
                      <img
                        src={
                          avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                        }
                        alt={displayName}
                        className="h-16 w-16 rounded-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <h2
                      className="text-xl font-bold tracking-tight select-none"
                      style={{
                        fontFamily: getFontFamilyCss(theme.fontHeading),
                        color: theme.textColor || "#ffffff",
                      }}
                    >
                      {displayName}
                    </h2>
                    {(badgeEmoji || vipBadge || verified) && (
                      <VerifiedBadge variant={vipBadge ? "vip" : "blue"} emoji={badgeEmoji} size="sm" />
                    )}
                  </div>
                  <p
                    className="text-xs font-medium opacity-75"
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    @{username}
                  </p>
                </div>
              ) : layout === "cutout" ? (
                /* CUTOUT LAYOUT */
                <div className="group relative mb-2.5 flex flex-col items-center justify-center">
                  <div className="flex h-28 w-28 items-end justify-center overflow-hidden">
                    <img
                      src={
                        avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                      }
                      alt={displayName}
                      className="h-full w-auto object-contain filter drop-shadow-[0_10px_15px_rgba(0,0,0,0.5)] [mask-image:linear-gradient(to_bottom,black_85%,transparent_100%)] transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  {hasActiveStories && (
                    <span
                      className="-mt-2 mb-1 rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-white shadow"
                      style={{ backgroundImage: getStoryRingBackground(allStoriesViewed) }}
                    >
                      {allStoriesViewed ? "KO'RILDI" : "STORY"}
                    </span>
                  )}
                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    <h2
                      className="text-xl font-bold tracking-tight select-none"
                      style={{
                        fontFamily: getFontFamilyCss(theme.fontHeading),
                        color: theme.textColor || "#ffffff",
                      }}
                    >
                      {displayName}
                    </h2>
                    {(badgeEmoji || vipBadge || verified) && (
                      <VerifiedBadge variant={vipBadge ? "vip" : "blue"} emoji={badgeEmoji} size="sm" />
                    )}
                  </div>
                  <p
                    className="text-xs font-medium opacity-75"
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    @{username}
                  </p>
                </div>
              ) : layout === "shape" ? (
                /* SHAPE LAYOUT */
                <div className="group relative mb-3 flex flex-col items-center justify-center">
                  <div
                    className="flex h-20 w-20 items-center justify-center p-1 shadow-lg transition-all duration-500 group-hover:scale-105"
                    style={{
                      borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%",
                      ...(hasActiveStories
                        ? { backgroundImage: getStoryRingBackground(allStoriesViewed) }
                        : { backgroundColor: theme.accentColor || "#a855f7" }),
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
                        alt={displayName}
                        className="h-full w-full scale-110 object-cover"
                      />
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <h2
                      className="text-xl font-bold tracking-tight select-none"
                      style={{
                        fontFamily: getFontFamilyCss(theme.fontHeading),
                        color: theme.textColor || "#ffffff",
                      }}
                    >
                      {displayName}
                    </h2>
                    {(badgeEmoji || vipBadge || verified) && (
                      <VerifiedBadge variant={vipBadge ? "vip" : "blue"} emoji={badgeEmoji} size="sm" />
                    )}
                  </div>
                  <p
                    className="text-xs font-medium opacity-75"
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    @{username}
                  </p>
                </div>
              ) : (
                /* CLASSIC LAYOUT */
                <div className="relative mb-3 flex flex-col items-center">
                  <div
                    className="relative mb-2 h-20 w-20 rounded-full transition-transform duration-300 group-hover:scale-105"
                    style={
                      hasActiveStories
                        ? {
                          padding: "2.5px",
                          backgroundImage: getStoryRingBackground(allStoriesViewed),
                        }
                        : {
                          padding: "4px",
                          borderWidth: "2px",
                          borderStyle: "solid",
                          borderColor: theme.accentColor || "#10b981",
                        }
                    }
                  >
                    <div
                      className="h-full w-full rounded-full"
                      style={
                        hasActiveStories
                          ? { padding: "2px", backgroundColor: theme.backgroundColor || "#0d1117" }
                          : undefined
                      }
                    >
                      <img
                        src={
                          avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                        }
                        alt={displayName}
                        className="h-full w-full rounded-full object-cover shadow-md"
                      />
                    </div>
                    {hasActiveStories && (
                      <span
                        className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-zinc-950 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white"
                        style={{ backgroundImage: getStoryRingBackground(allStoriesViewed) }}
                      >
                        {allStoriesViewed ? "KO'RILDI" : "STORY"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <h2
                      className={`text-xl font-bold tracking-tight select-none ${classicVideoUrl ? "drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]" : ""
                        }`}
                      style={{
                        fontFamily: getFontFamilyCss(theme.fontHeading),
                        color: theme.textColor || "#ffffff",
                      }}
                    >
                      {displayName}
                    </h2>
                    {(badgeEmoji || vipBadge || verified) && (
                      <VerifiedBadge variant={vipBadge ? "vip" : "blue"} emoji={badgeEmoji} size="md" />
                    )}
                  </div>
                  <p
                    className={`text-xs font-medium opacity-75 ${classicVideoUrl ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]" : ""
                      }`}
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    @{username}
                  </p>
                </div>
              )}

              {/* Bio (rendered for all layouts if present) */}
              {bio && (
                <p
                  className={`mt-2 max-w-[260px] text-xs font-normal leading-relaxed opacity-90 ${classicVideoUrl ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]" : ""
                    }`}
                >
                  {bio}
                </p>
              )}

              {/* Social Icons Row — TOP */}
              {socialIconsEnabled &&
                socialIconsPosition === "top" &&
                socialAccounts.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    {socialAccounts.map((acc) => (
                      <span
                        key={acc.id}
                        className="flex h-7 w-7 items-center justify-center rounded-full shadow-sm"
                      >
                        <PlatformIcon
                          platform={acc.platform}
                          size={26}
                          className="h-[26px] w-[26px] rounded-full"
                        />
                      </span>
                    ))}
                  </div>
                )}
            </div>

            {/* Spotify Playlist Card Preview (Linktree-style white card) */}
            {theme.spotifyMusicEnabled &&
              (() => {
                const playlists = parseSpotifyPlaylists(theme);
                if (playlists.length === 0) return null;
                const firstPl = playlists[0];
                const heading = firstPl.subtitle
                  ? `${firstPl.title} - ${firstPl.subtitle}`
                  : firstPl.title;
                return (
                  <div className="mt-3.5 w-full overflow-hidden rounded-2xl border border-black/10 bg-white p-2 text-left text-zinc-950 shadow-lg">
                    <p className="mb-1.5 truncate px-0.5 text-[9px] font-bold text-zinc-900">
                      {heading}
                    </p>
                    <div className="flex items-center gap-2 rounded-xl bg-[#7b1e24] p-2 text-white">
                      {firstPl.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={firstPl.image}
                          alt={firstPl.title}
                          className="h-9 w-9 shrink-0 rounded-lg object-cover shadow-xs"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/30">
                          <Music className="h-4 w-4 text-white/80" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[9.5px] font-extrabold leading-tight">
                          {firstPl.title}
                        </p>
                        <p className="truncate text-[8px] text-white/75">
                          {firstPl.subtitle || "Spotify Playlist"}
                        </p>
                      </div>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[9px] font-black text-[#7b1e24]">
                        ▶
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[8px] font-bold text-white">
                        <span>Open in Spotify</span>
                      </span>
                      <span className="text-[8px] font-bold text-zinc-400">
                        {playlists.length > 1 ? `+${playlists.length - 1} more` : "Playlist"}
                      </span>
                    </div>
                  </div>
                );
              })()}

            {/* Vinyl Disc / Album Sleeve Preview (Card Mode) */}
            {theme.spotifyMusicEnabled &&
              theme.spotifyMusicLayout === "card" &&
              (() => {
                const tracks = parseMusicTracks(theme);
                if (tracks.length === 0) return null;
                const first = tracks[0];
                const isAlbum = tracks.length > 1;
                return (
                  <div className="mt-4 flex flex-col items-center">
                    {!isAlbum ? (
                      <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-white/15 bg-[#0a0a0c] p-1.5 shadow-xl">
                        <VinylDisc
                          image={first.image}
                          alt={first.title}
                          isPlaying={true}
                          className="h-full w-full"
                          holeSize="sm"
                        />
                      </div>
                    ) : (
                      <div className="relative flex items-center pr-10">
                        <div className="absolute right-0 top-1/2 -translate-y-1/2">
                          <VinylDisc
                            image={first.image}
                            alt={first.title}
                            isPlaying={true}
                            className="h-24 w-24"
                            holeSize="sm"
                          />
                        </div>
                        <div className="relative z-10 h-28 w-28 overflow-hidden rounded-xl border border-white/15 bg-[#0a0a0c] shadow-xl">
                          {first.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={first.image}
                              alt={theme.spotifyAlbumTitle || first.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#09090b]">
                              <Music className="h-6 w-6 text-white/30" />
                            </div>
                          )}
                          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/80 px-2 py-px text-[8px] font-black text-white">
                            {tracks.length} tracks
                          </span>
                        </div>
                      </div>
                    )}
                    <p className="mt-1.5 max-w-[180px] truncate text-[10px] font-bold text-white/90">
                      {isAlbum ? theme.spotifyAlbumTitle || first.title : first.title}
                    </p>
                  </div>
                );
              })()}

            {/* Message me Live Preview */}
            {messageMe?.enabled && (
              messageMe.display === "featured" ? (
                <div
                  className={`mt-4 flex flex-col items-center rounded-[20px] border border-white/20 bg-white/85 px-4 pb-3.5 pt-4 text-center text-zinc-900 shadow-md backdrop-blur-md ${getMessageMeAnimationClass(
                    messageMe.animation
                  )}`}
                >
                  <div className="h-11 w-11 overflow-hidden rounded-full border-2 border-white shadow-sm">
                    {messageMe.thumbnail || avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={messageMe.thumbnail || avatarUrl || ""}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-xs font-black text-white">
                        {displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="-mt-2 flex w-[176px] items-center justify-between rounded-full bg-white py-1 pl-3 pr-1 shadow-sm ring-1 ring-black/5">
                    <span className="truncate text-[10px] font-medium text-zinc-500">
                      {messageMe.title || "Message me"}
                    </span>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white">
                      <Send className="h-2.5 w-2.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-extrabold text-zinc-950">
                    {messageMe.subtitle || "Let's chat!"}
                  </p>
                  <p className="text-[9px] font-medium text-zinc-600">
                    Personal replies · {formatRelativeActive(messageMe.lastActiveAt)}
                  </p>
                </div>
              ) : (
                <div
                  className={`relative mt-4 flex items-center justify-center px-9 py-2.5 text-center shadow-sm ${getMessageMeAnimationClass(
                    messageMe.animation
                  )}`}
                  style={{
                    backgroundColor:
                      theme.buttonStyle === "outlined"
                        ? "transparent"
                        : theme.buttonColor || "#ffffff",
                    color: theme.buttonTextColor || "#111827",
                    borderRadius: theme.buttonRadius || "16px",
                    border:
                      theme.buttonStyle === "outlined"
                        ? `1.5px solid ${theme.buttonBorderColor || theme.buttonColor || "#ffffff"}`
                        : undefined,
                  }}
                >
                  {(messageMe.thumbnail || avatarUrl) && (
                    <span className="absolute left-2 h-6 w-6 overflow-hidden rounded-lg border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={messageMe.thumbnail || avatarUrl || ""}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </span>
                  )}
                  <span className="truncate text-[11px] font-bold">
                    {messageMe.title || "Message me"}
                  </span>
                  <Send className="absolute right-3 h-3 w-3 opacity-80" />
                </div>
              )
            )}

            {/* Exclusive Email-Gated Photos Preview */}
            {exclusiveGallery?.enabled && (exclusiveGallery.count ?? 0) > 0 && (
              <div
                className="relative mt-4 flex items-center justify-center px-8 py-2.5 text-center shadow-sm"
                style={{
                  backgroundColor:
                    theme.buttonStyle === "outlined"
                      ? "transparent"
                      : theme.buttonColor || "#ffffff",
                  color: theme.buttonTextColor || "#0f172a",
                  borderRadius: theme.buttonRadius || "14px",
                  border:
                    theme.buttonStyle === "outlined"
                      ? `1.5px solid ${theme.buttonBorderColor || theme.buttonColor || "#ffffff"}`
                      : undefined,
                }}
              >
                <span className="truncate text-[11px] font-bold">
                  {exclusiveGallery.title || "unlock exclusive photos"}
                </span>
                <Lock className="absolute right-3 h-3 w-3 opacity-85" />
              </div>
            )}

            {/* Links Section */}
            <div className="mt-5 flex flex-1 flex-col gap-2.5">
              {groupLinksWithYouTubeCarousels(links).map((item) => {
                if (item.type === "youtube-carousel") {
                  return (
                    <div key={item.key} className="text-left">
                      <YouTubeEmbed
                        videos={item.videos}
                        borderRadius={theme.buttonRadius || "18px"}
                        themeButtonColor={theme.buttonColor}
                        themeTextColor={theme.buttonTextColor}
                        themeBorderColor={theme.buttonBorderColor}
                        themeButtonStyle={theme.buttonStyle}
                        themeAccentColor={theme.accentColor || "#ef4444"}
                        onPlayClick={(linkId) => {
                          if (!interactive) return;
                          if (linkId) setClickedLink(linkId);
                        }}
                      />
                    </div>
                  );
                }

                if (item.type === "instagram-embed") {
                  return (
                    <div key={item.key} className="text-left">
                      <InstagramEmbed
                        url={item.link.url}
                        title={item.link.title}
                        description={item.link.description}
                        thumbnail={item.link.thumbnail}
                        posts={item.posts}
                        borderRadius={theme.buttonRadius || "18px"}
                        themeButtonColor={theme.buttonColor}
                        themeTextColor={theme.buttonTextColor}
                        themeBorderColor={theme.buttonBorderColor}
                        themeButtonStyle={theme.buttonStyle}
                        themeAccentColor={theme.accentColor || "#e1306c"}
                        onPostClick={() => {
                          if (!interactive) return;
                          if (item.link.id) setClickedLink(item.link.id);
                        }}
                      />
                    </div>
                  );
                }

                if (item.type === "tiktok-embed") {
                  return (
                    <div key={item.key} className="text-left">
                      <TikTokEmbed
                        url={item.link.url}
                        title={item.link.title}
                        description={item.link.description}
                        thumbnail={item.link.thumbnail}
                        borderRadius={theme.buttonRadius || "18px"}
                        themeButtonColor={theme.buttonColor}
                        themeTextColor={theme.buttonTextColor}
                        themeBorderColor={theme.buttonBorderColor}
                        themeButtonStyle={theme.buttonStyle}
                        themeAccentColor={theme.accentColor || "#00f2fe"}
                        onVideoClick={() => {
                          if (!interactive) return;
                          if (item.link.id) setClickedLink(item.link.id);
                        }}
                      />
                    </div>
                  );
                }

                const link = item.link;
                const isClicked = clickedLink === link.id;
                const destinationUrl = interactive ? formatUrlForHref(link.url, link.icon) : undefined;
                const animClass =
                  theme.animationsEnabled !== false ? getLinkAnimationClass(link.animation) : "";

                if (link.layoutStyle === "featured") {
                  return (
                    <div
                      key={link.id}
                      className={`relative overflow-hidden rounded-2xl shadow-md ${animClass}`}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
                        {link.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={link.thumbnail}
                            alt={link.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center"
                            style={{
                              background: `linear-gradient(135deg, ${theme.accentColor || "#254f1a"} 0%, #111827 100%)`,
                            }}
                          >
                            <PlatformIcon
                              platform={link.icon || "website"}
                              size={36}
                              className="h-9 w-9 rounded-full"
                            />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        {link.icon && (
                          <span className="absolute left-2.5 top-2.5 rounded-full">
                            <PlatformIcon
                              platform={link.icon}
                              size={20}
                              className="h-5 w-5 rounded-full"
                            />
                          </span>
                        )}
                        <p className="absolute inset-x-3 bottom-2.5 truncate text-[12px] font-extrabold text-white drop-shadow">
                          {link.title}
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <a
                    key={link.id}
                    href={destinationUrl}
                    target={interactive ? "_blank" : undefined}
                    rel={interactive ? "noopener noreferrer" : undefined}
                    onClick={(e) => {
                      if (!interactive) {
                        e.preventDefault();
                        return;
                      }
                      setClickedLink(link.id);
                      setTimeout(() => setClickedLink(null), 1000);
                    }}
                    className={`relative flex items-center justify-between px-4 py-3.5 text-xs font-semibold shadow-sm transition-all duration-200 no-underline ${animClass} ${interactive ? "cursor-pointer hover:scale-[1.02] active:scale-[0.98]" : "cursor-default"
                      }`}
                    style={{
                      backgroundColor: theme.buttonColor || "#10b981",
                      color: theme.buttonTextColor || "#042f2e",
                      borderRadius: theme.buttonRadius || "16px",
                      border: theme.buttonBorderColor
                        ? `1px solid ${theme.buttonBorderColor}`
                        : "none",
                      fontFamily: "var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5 pr-2">
                      {link.thumbnail ? (
                        <span className="h-6 w-6 shrink-0 overflow-hidden rounded-md border border-black/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={link.thumbnail}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </span>
                      ) : link.icon ? (
                        <div className="shrink-0">
                          <PlatformIcon platform={link.icon} size={22} className="h-[22px] w-[22px] rounded-full shadow-2xs" />
                        </div>
                      ) : null}
                      <span className="truncate">{link.title}</span>
                    </div>

                    {link.isPinned && (
                      <div className="flex shrink-0 items-center opacity-70">
                        <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">
                          Pinned
                        </span>
                      </div>
                    )}

                    {(link.isLocked || (link.lockType && link.lockType !== "none")) && (
                      <div className="flex shrink-0 items-center opacity-80">
                        <Lock className="h-3.5 w-3.5" />
                      </div>
                    )}

                    {isClicked && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/70 text-[11px] font-medium text-white backdrop-blur-sm animate-in fade-in">
                        Opening Link...
                      </span>
                    )}
                  </a>
                );
              })}
            </div>

            {/* Rounded Media Gallery Preview inside Phone */}
            {mediaGallery?.enabled !== false && mediaItems.length > 0 && (
              <div className="mt-4 w-full text-left">
                <PublicMediaGallery
                  items={mediaItems}
                  title={mediaGallery?.title}
                  layout={mediaGallery?.layout}
                  radius={mediaGallery?.radius}
                  aspect={mediaGallery?.aspect}
                  autoplay={mediaGallery?.autoplay}
                  intervalSec={mediaGallery?.intervalSec}
                  textColor={theme.textColor || "#ffffff"}
                  surfaceColor="rgba(255,255,255,0.1)"
                  borderColor="rgba(255,255,255,0.16)"
                  compact
                  inPreview
                />
              </div>
            )}

            {/* Social Icons Row — BOTTOM */}
            {socialIconsEnabled &&
              socialIconsPosition === "bottom" &&
              socialAccounts.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {socialAccounts.map((acc) => (
                    <span
                      key={acc.id}
                      className="flex h-7 w-7 items-center justify-center rounded-full shadow-sm"
                    >
                      <PlatformIcon
                        platform={acc.platform}
                        size={26}
                        className="h-[26px] w-[26px] rounded-full"
                      />
                    </span>
                  ))}
                </div>
              )}

            {/* Bottom Call to Action and Footer */}
            {theme?.showBranding && (
              <div className="mt-auto pt-4">
                {/* White Pill Button: Get your own BioSpace */}
                <div className="mb-3 flex justify-center">
                  <a
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block cursor-pointer rounded-full bg-white px-5 py-2.5 text-xs font-bold tracking-tight text-zinc-950 shadow-md transition-colors hover:bg-zinc-100"
                  >
                    Get your own BioSpace
                  </a>
                </div>

                {/* Footer Links */}
                <div className="space-y-1 text-[10px] font-medium text-white/70">
                  <p className="tracking-tight">
                    Cookie Preferences · Report · Privacy
                  </p>
                  <p className="cursor-pointer text-white/50 transition-colors hover:text-white/80">
                    More from BioSpace
                  </p>
                </div>
              </div>
            )}

            {/* Floating Vinyl Disc / Album Preview */}
            {theme.spotifyMusicEnabled &&
              theme.spotifyMusicLayout !== "card" &&
              (() => {
                const tracks = parseMusicTracks(theme);
                if (tracks.length === 0) return null;
                const first = tracks[0];
                const isAlbum = tracks.length > 1;
                return (
                  <div className="sticky bottom-2 z-20 mt-3 flex justify-end">
                    {!isAlbum ? (
                      <VinylDisc
                        image={first.image}
                        alt={first.title}
                        isPlaying={true}
                        className="h-12 w-12"
                        holeSize="xs"
                      />
                    ) : (
                      <div className="relative flex items-center pr-5">
                        <div className="absolute right-0 top-1/2 -translate-y-1/2">
                          <VinylDisc
                            image={first.image}
                            alt={first.title}
                            isPlaying={true}
                            className="h-10 w-10"
                            holeSize="xs"
                          />
                        </div>
                        <div className="relative z-10 h-12 w-12 overflow-hidden rounded-lg border border-white/20 bg-[#0a0a0c] shadow-lg">
                          {first.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={first.image}
                              alt={first.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#09090b]">
                              <Music className="h-4 w-4 text-white/40" />
                            </div>
                          )}
                          <span className="absolute bottom-0.5 left-0.5 rounded-full bg-black/80 px-1 text-[7px] font-black text-white">
                            {tracks.length}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
          </div>
        </div>
      </div>
    </div>
  );
}
