"use client";

import React, { useEffect } from "react";
import { PhoneMockup } from "@/components/marketing/phone-mockup";
import { useDashboard } from "@/context/dashboard-context";
import { useI18n } from "@/components/i18n-provider";
import { ExternalLink, X, Smartphone } from "lucide-react";
import { isPremiumTier } from "@/lib/utils";
import { canUseBadgeEmoji } from "@/lib/badge-emoji";

export function DashboardPreviewPanel() {
  const { t } = useI18n();
  const {
    profile,
    theme,
    links,
    mediaItems,
    socialAccounts,
    subscriptionTier,
    isMobilePreviewOpen,
    setIsMobilePreviewOpen,
  } = useDashboard();

  useEffect(() => {
    if (!isMobilePreviewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobilePreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobilePreviewOpen, setIsMobilePreviewOpen]);

  const enabledLinks = links.filter((l) => l.isEnabled);
  const enabledMedia = (mediaItems || []).filter((m) => m.isEnabled !== false);
  const enabledSocials = (socialAccounts || []).filter((s) => s.isEnabled !== false);
  const mediaGalleryConfig = {
    enabled: profile?.mediaGalleryEnabled !== false,
    title: profile?.mediaGalleryTitle || "Media",
    layout: profile?.mediaGalleryLayout || "bento",
    radius: profile?.mediaGalleryRadius || "24px",
    aspect: profile?.mediaGalleryAspect || "square",
    autoplay: profile?.mediaGalleryAutoplay !== false,
    intervalSec: profile?.mediaGalleryInterval ?? 5,
  };
  const exclusiveGalleryConfig = {
    enabled: Boolean(profile?.exclusiveGalleryEnabled),
    title: profile?.exclusiveGalleryTitle || "unlock exclusive photos",
    count: profile?.exclusivePhotosCount ?? profile?._count?.exclusivePhotos ?? 0,
  };
  const messageMeConfig = {
    enabled: Boolean(profile?.messageMeEnabled),
    title: profile?.messageMeTitle || "Message me",
    subtitle: profile?.messageMeSubtitle || "Let's chat!",
    display: (profile?.messageMeDisplay === "featured" ? "featured" : "classic") as
      | "classic"
      | "featured",
    thumbnail: profile?.messageMeThumbnail || null,
    animation: profile?.messageMeAnimation || "none",
    lastActiveAt: profile?.messageMeLastActiveAt || null,
  };

  const activeTheme = theme
    ? {
      backgroundColor: theme.backgroundColor,
      backgroundType: theme.backgroundType,
      backgroundGradient: theme.backgroundGradient || undefined,
      backgroundImage: theme.backgroundImage || undefined,
      backgroundVideo: theme.backgroundVideo || undefined,
      heroBlur: theme.heroBlur || undefined,
      heroFade: theme.heroFade || undefined,
      heroDarken: theme.heroDarken || undefined,
      buttonStyle: theme.buttonStyle,
      buttonColor: theme.buttonColor,
      buttonTextColor: theme.buttonTextColor,
      buttonBorderColor: theme.buttonBorderColor || undefined,
      buttonRadius: theme.buttonRadius,
      fontHeading: theme.fontHeading,
      textColor: theme.textColor,
      accentColor: theme.accentColor,
      showBranding: theme.showBranding,
      stickersEnabled: theme.stickersEnabled,
      stickerId: theme.stickerId,
      stickerUrl: theme.stickerUrl,
      stickerPosition: theme.stickerPosition,
      stickerAnimation: theme.stickerAnimation,
      stickerSize: theme.stickerSize,
      stickerRotation: theme.stickerRotation,
      stickerLink: theme.stickerLink,
      stickerPosX: theme.stickerPosX,
      stickerPosY: theme.stickerPosY,
      wallpaperEffect: theme.wallpaperEffect || undefined,
      wallpaperTint: theme.wallpaperTint !== undefined && theme.wallpaperTint !== null ? Number(theme.wallpaperTint) : undefined,
      wallpaperNoise: theme.wallpaperNoise !== undefined ? Boolean(theme.wallpaperNoise) : undefined,
      gradientStyle: theme.gradientStyle || undefined,
      gradientColor: theme.gradientColor || undefined,
      gradientDirection: theme.gradientDirection || undefined,
      spotifyMusicEnabled: Boolean(theme.spotifyMusicEnabled),
      spotifyTrackTitle: theme.spotifyTrackTitle || null,
      spotifyTrackArtist: theme.spotifyTrackArtist || null,
      spotifyTrackImage: theme.spotifyTrackImage || null,
      spotifyTrackUrl: theme.spotifyTrackUrl || null,
      spotifyTrackPreview: theme.spotifyTrackPreview || null,
      spotifyAlbumTitle: theme.spotifyAlbumTitle || null,
      spotifyPlaylistJson: theme.spotifyPlaylistJson || null,
      spotifyMusicLayout: theme.spotifyMusicLayout || "floating",
    }
    : undefined;

  return (
    <>
      {/* Desktop sticky right column */}
      <aside className="sticky top-0 hidden h-screen w-[19rem] shrink-0 flex-col items-center border-l border-black/[0.07] bg-white px-4 pb-6 pt-4 dark:border-white/[0.08] dark:bg-[#111319] lg:flex xl:w-[22rem] xl:px-5 2xl:w-[24rem]">
        <div className="mb-3 flex w-full items-center justify-between text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a] px-3 py-1 text-[#d2e823]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d2e823]/70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#d2e823]" />
            </span>
            {t.preview.title}
          </span>
          <a
            href={`/${profile?.username || "shahuztech"}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#eff0ec] px-3 py-1 text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
          >
            <span>{t.preview.open}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="flex w-full flex-1 items-start justify-center overflow-y-auto overflow-x-hidden pt-1 scrollbar-none">
          <div className="origin-top scale-[0.82] xl:scale-[0.94]">
            <PhoneMockup
              displayName={profile?.displayName || `@${profile?.username || "shahuztech"}`}
              username={profile?.username || "shahuztech"}
              bio={profile?.bio || ""}
              avatarUrl={profile?.avatarUrl || undefined}
              bannerUrl={profile?.bannerUrl}
              layout={profile?.layout || "classic"}
              verified={Boolean(profile?.verified && isPremiumTier(subscriptionTier))}
              vipBadge={Boolean(profile?.vipBadge)}
              badgeEmoji={
                canUseBadgeEmoji({
                  subscriptionTier,
                  verified: Boolean(profile?.verified && isPremiumTier(subscriptionTier)),
                  vipBadge: profile?.vipBadge,
                })
                  ? profile?.badgeEmoji || null
                  : null
              }
              hasActiveStories={Boolean(profile?.hasActiveStories || (profile?.activeStoriesCount ?? 0) > 0)}
              allStoriesViewed={Boolean(profile?.allStoriesViewed)}
              theme={activeTheme}
              links={enabledLinks.map((l) => ({
                id: l.id,
                title: l.title,
                url: l.url,
                icon: l.icon,
                thumbnail: l.thumbnail,
                displayMode: l.displayMode,
                layoutStyle: l.layoutStyle,
                animation: l.animation,
                lockType: l.lockType,
                isPinned: l.isPinned,
                clicksCount: l.clicksCount,
              }))}
              socialAccounts={enabledSocials}
              socialIconsEnabled={profile?.socialIconsEnabled !== false}
              socialIconsPosition={profile?.socialIconsPosition === "bottom" ? "bottom" : "top"}
              mediaItems={enabledMedia}
              mediaGallery={mediaGalleryConfig}
              exclusiveGallery={exclusiveGalleryConfig}
              messageMe={messageMeConfig}
              interactive={true}
            />
          </div>
        </div>

        <div className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#eff0ec] px-3.5 py-2 text-[10px] font-bold text-[#535862] dark:bg-white/[0.06] dark:text-zinc-400">
          <Smartphone className="h-3 w-3" />
          <span>{t.preview.desktopNote}</span>
        </div>
      </aside>

      {/* Mobile & Tablet Preview Overlay when isMobilePreviewOpen is true */}
      {isMobilePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.preview.title}
          onClick={() => setIsMobilePreviewOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-zinc-950/80 p-3 backdrop-blur-md animate-in fade-in lg:hidden"
        >
          <button
            type="button"
            onClick={() => setIsMobilePreviewOpen(false)}
            aria-label={t.common.close}
            className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-[80] flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-zinc-900/95 text-white shadow-xl transition-transform hover:bg-black active:scale-[0.97]"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full flex-col items-center overflow-y-auto overflow-x-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-12 scrollbar-none"
          >
            <div className="origin-top scale-[0.84] min-[375px]:scale-[0.94] sm:scale-100">
              <PhoneMockup
                displayName={profile?.displayName || `@${profile?.username || "shahuztech"}`}
                username={profile?.username || "shahuztech"}
                bio={profile?.bio || ""}
                avatarUrl={profile?.avatarUrl || undefined}
                bannerUrl={profile?.bannerUrl}
                layout={profile?.layout || "classic"}
                verified={Boolean(profile?.verified && isPremiumTier(subscriptionTier))}
                vipBadge={Boolean(profile?.vipBadge)}
                badgeEmoji={
                  canUseBadgeEmoji({
                    subscriptionTier,
                    verified: Boolean(profile?.verified && isPremiumTier(subscriptionTier)),
                    vipBadge: profile?.vipBadge,
                  })
                    ? profile?.badgeEmoji || null
                    : null
                }
                hasActiveStories={Boolean(profile?.hasActiveStories || (profile?.activeStoriesCount ?? 0) > 0)}
                allStoriesViewed={Boolean(profile?.allStoriesViewed)}
                theme={activeTheme}
                links={enabledLinks.map((l) => ({
                  id: l.id,
                  title: l.title,
                  url: l.url,
                  icon: l.icon,
                  thumbnail: l.thumbnail,
                  displayMode: l.displayMode,
                  layoutStyle: l.layoutStyle,
                  animation: l.animation,
                  lockType: l.lockType,
                  isPinned: l.isPinned,
                  clicksCount: l.clicksCount,
                }))}
                socialAccounts={enabledSocials}
                socialIconsEnabled={profile?.socialIconsEnabled !== false}
                socialIconsPosition={profile?.socialIconsPosition === "bottom" ? "bottom" : "top"}
                mediaItems={enabledMedia}
                mediaGallery={mediaGalleryConfig}
                exclusiveGallery={exclusiveGalleryConfig}
                messageMe={messageMeConfig}
                interactive={true}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
