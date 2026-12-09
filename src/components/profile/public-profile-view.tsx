"use client";

import React, { useState, useEffect } from "react";
import {
  ChevronDown,
  Link2,
  ShoppingBag,
  Sparkles,
  Lock,
  KeyRound,
  Calendar,
  ShieldCheck,
  ExternalLink,
  X,
  Loader2,
  CheckCircle2,
  Contact2,
} from "lucide-react";
import { PlatformIcon } from "@/components/shared/platform-icon";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { ReportModal } from "./report-modal";
import { formatUrlForHref, groupLinksWithYouTubeCarousels, cn, getHeroFadeConfig, isVideoMediaUrl, getLinkAnimationClass, isLinkLocked } from "@/lib/utils";
import { BannerMedia } from "@/components/shared/banner-media";
import { YouTubeEmbed } from "@/components/shared/youtube-embed";
import { InstagramEmbed } from "@/components/shared/instagram-embed";
import { TikTokEmbed } from "@/components/shared/tiktok-embed";
import { PublicStoreSection } from "./public-store-section";
import { PublicNewsletterBlock } from "./public-newsletter-block";
import { PublicBookingSection } from "./public-booking-section";
import { SpotifyMusicPlayer } from "./spotify-music-player";
import { ProfileSticker } from "./profile-sticker";
import { PublicCreatorCard } from "./public-creator-card";
import { ContactDropOverlay } from "./contact-drop-overlay";
import { PublicMediaGallery } from "./public-media-gallery";
import {
  PublicExclusiveGallery,
  type ExclusiveGalleryConfig,
} from "./public-exclusive-gallery";
import {
  PublicMessageMeCard,
  type PublicMessageMeConfig,
} from "./public-message-me-card";
import {
  PublicInteractiveBlocks,
  type PublicContactFormConfig,
  type PublicCountdownConfig,
  type PublicPollConfig,
} from "./public-interactive-blocks";
import {
  detectVisitorPlatformFromReferrer,
  evaluateMessageMeRules,
  parseMessageMeRules,
} from "@/lib/message-me";
import { resolveThemeSurface, themeButtonStyle, withAlpha } from "./theme-surface";
import { getFontFamilyCss } from "@/lib/fonts-catalog";
import { DynamicFontLoader } from "@/components/shared/dynamic-font-loader";
import {
  StoryViewerModal,
  StoryAuthGateModal,
  getStoryRingBackground,
  type StorySlideItem,
} from "./story-viewer-modal";

interface PublicProfileViewProps {
  profile: any;
  theme: any;
  links: any[];
  collections: any[];
  products?: any[];
  mediaItems?: any[];
  socialAccounts?: any[];
  exclusiveGallery?: ExclusiveGalleryConfig;
  messageMe?: PublicMessageMeConfig;
  visitorCountry?: string | null;
  viewerEmail?: string | null;
  viewerName?: string | null;
  interactiveBlocks?: {
    poll?: PublicPollConfig;
    countdown?: PublicCountdownConfig;
    contactForm?: PublicContactFormConfig;
  };
  inPreview?: boolean;
  usdUzsRate?: number;
}

export function PublicProfileView({
  profile: initialProfile,
  theme: initialTheme,
  links: initialLinks,
  collections: initialCollections,
  products = [],
  mediaItems: initialMediaItems = [],
  socialAccounts = [],
  exclusiveGallery,
  messageMe,
  visitorCountry,
  viewerEmail,
  viewerName,
  interactiveBlocks,
  inPreview = false,
  usdUzsRate,
}: PublicProfileViewProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [theme, setTheme] = useState(initialTheme);
  const [links, setLinks] = useState(initialLinks);
  const [collections, setCollections] = useState(initialCollections);
  const [mediaItems, setMediaItems] = useState<any[]>(initialMediaItems);
  const [visitorPlatform, setVisitorPlatform] = useState<string | null>(null);
  const [visitorLanguage, setVisitorLanguage] = useState<string | null>(null);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  useEffect(() => {
    setCollections(initialCollections);
  }, [initialCollections]);

  useEffect(() => {
    setMediaItems(initialMediaItems);
  }, [initialMediaItems]);

  // Real-Time cross-tab & live update synchronization
  useEffect(() => {
    if (typeof window === "undefined") return;

    let bc: BroadcastChannel | null = null;
    const updateFromPayload = (data: any) => {
      if (!data) return;
      if (data.type === "THEME_UPDATED" && data.theme) {
        setTheme((prev: any) => ({ ...prev, ...data.theme }));
      } else if (data.type === "PROFILE_UPDATED" && data.profile) {
        setProfile((prev: any) => ({ ...prev, ...data.profile }));
      } else if (data.type === "LINKS_UPDATED" && Array.isArray(data.links)) {
        setLinks(data.links.filter((l: any) => l.isEnabled));
      } else if (data.type === "MEDIA_UPDATED" && Array.isArray(data.mediaItems)) {
        setMediaItems(data.mediaItems.filter((m: any) => m.isEnabled !== false));
      }
    };

    try {
      if ("BroadcastChannel" in window) {
        bc = new BroadcastChannel("biospace_realtime_sync");
        bc.onmessage = (event) => updateFromPayload(event.data);
      }
    } catch { }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "biospace_realtime_event" && e.newValue) {
        try {
          updateFromPayload(JSON.parse(e.newValue));
        } catch { }
      }
    };
    window.addEventListener("storage", handleStorage);

    // On window focus, silently fetch fresh profile data
    const handleFocus = async () => {
      try {
        const username = initialProfile?.username;
        if (username) {
          const res = await fetch(`/api/profile?username=${username}`);
          if (res.ok) {
            const fresh = await res.json();
            if (fresh.profile) setProfile(fresh.profile);
            if (fresh.theme) setTheme(fresh.theme);
            if (fresh.links) setLinks(fresh.links);
            if (fresh.collections) setCollections(fresh.collections);
            if (Array.isArray(fresh.mediaItems)) setMediaItems(fresh.mediaItems);
          }
        }
      } catch { }
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      if (bc) bc.close();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
    };
  }, [initialProfile?.username]);
  const [collapsedCollections, setCollapsedCollections] = useState<Record<string, boolean>>({});
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedReportLinkId, setSelectedReportLinkId] = useState<string | undefined>(undefined);
  const [activeProfileTab, setActiveProfileTab] = useState<"links" | "shop">("links");
  const isStoreActive = Boolean(profile.storeEnabled !== false && products && products.length > 0);

  // Link Lock challenge modal state
  const [lockedModalLink, setLockedModalLink] = useState<any | null>(null);
  const [unlockPasscode, setUnlockPasscode] = useState("");
  const [unlockBirthDate, setUnlockBirthDate] = useState("");
  const [unlockConsent, setUnlockConsent] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockedResultUrl, setUnlockedResultUrl] = useState<string | null>(null);

  // 24h Instagram Story Viewer & Full Registration Auth Gate
  const hasActiveStories = Boolean(profile?.hasActiveStories || (profile?.activeStoriesCount ?? 0) > 0);
  const [storiesOpen, setStoriesOpen] = useState(false);
  const [storiesInitialIndex, setStoriesInitialIndex] = useState(0);
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [storiesList, setStoriesList] = useState<StorySlideItem[]>([]);
  const [storiesIsOwner, setStoriesIsOwner] = useState(false);
  const [contactDropOpen, setContactDropOpen] = useState(false);
  const [contactDropSessionToken, setContactDropSessionToken] = useState<string | null>(null);

  useEffect(() => {
    if (inPreview || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const dropParam = params.get("drop");
    if (dropParam) {
      setContactDropSessionToken(dropParam === "1" ? null : dropParam);
      setContactDropOpen(true);
    }
  }, [inPreview]);
  const [storyGateOpen, setStoryGateOpen] = useState(false);
  const [storyGateCode, setStoryGateCode] = useState<string>("UNAUTHENTICATED");
  const [storyGateMessage, setStoryGateMessage] = useState<string>("");

  const allStoriesViewed = Boolean(
    hasActiveStories &&
      (storiesList.length > 0 &&
      storiesList.length === (profile?.activeStoriesCount ?? storiesList.length)
        ? storiesList.every((s) => s.viewedByMe)
        : profile?.allStoriesViewed)
  );
  const storyRingBg = getStoryRingBackground(allStoriesViewed);
  const storyBadgeText = storiesLoading ? "..." : allStoriesViewed ? "KO'RILDI" : "STORY";

  const handleStoriesChange = (next: StorySlideItem[]) => {
    setStoriesList(next);
    const allViewedNow = next.length > 0 && next.every((s) => s.viewedByMe);
    setProfile((prev: any) => ({
      ...prev,
      activeStoriesCount: next.length,
      hasActiveStories: next.length > 0,
      allStoriesViewed: allViewedNow,
    }));
  };

  const handleOpenStories = async () => {
    if (inPreview || !hasActiveStories || storiesLoading) return;
    setStoriesLoading(true);
    try {
      const res = await fetch(`/api/stories?profileId=${encodeURIComponent(profile.id)}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        setStoryGateCode(data.code || (res.status === 401 ? "UNAUTHENTICATED" : "INCOMPLETE_REGISTRATION"));
        setStoryGateMessage(data.error || "");
        setStoryGateOpen(true);
        return;
      }
      if (!res.ok) return;
      const fetched: StorySlideItem[] = Array.isArray(data.stories) ? data.stories : [];
      if (fetched.length === 0) {
        setProfile((prev: any) => ({
          ...prev,
          hasActiveStories: false,
          activeStoriesCount: 0,
          allStoriesViewed: false,
        }));
        return;
      }
      const firstUnseenIdx = fetched.findIndex((s) => !s.viewedByMe);
      setStoriesInitialIndex(firstUnseenIdx >= 0 ? firstUnseenIdx : 0);
      setStoriesList(fetched);
      setStoriesIsOwner(Boolean(data.isOwner));
      setStoriesOpen(true);
    } catch {
      // Ignore network hiccup
    } finally {
      setStoriesLoading(false);
    }
  };

  // Auto-record page view event on mount (non-blocking)
  useEffect(() => {
    try {
      const visitorId = localStorage.getItem("biospace_visitor_id") || `vis_${Math.random().toString(36).substring(7)}`;
      localStorage.setItem("biospace_visitor_id", visitorId);

      const device = window.innerWidth < 768 ? "Mobile" : window.innerWidth < 1024 ? "Tablet" : "Desktop";

      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: profile.id,
          type: "VIEW",
          visitorId,
          referrer: document.referrer || "direct",
          device,
        }),
      }).catch(() => { });
    } catch { }
  }, [profile.id]);

  const handleLinkClick = (
    linkId: string,
    _url?: string,
    _platform?: string | null,
    source: "profile" | "short_link" = "profile"
  ) => {
    try {
      const visitorId = localStorage.getItem("biospace_visitor_id") || "anonymous";
      const device = window.innerWidth < 768 ? "Mobile" : "Desktop";

      // Track click with keepalive
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          profileId: profile.id,
          linkId,
          type: "CLICK",
          source,
          visitorId,
          referrer: document.referrer || window.location.href,
          device,
        }),
      }).catch(() => { });
    } catch { }
  };

  const toggleCollection = (id: string) => {
    setCollapsedCollections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const openReportModal = () => {
    setSelectedReportLinkId(undefined);
    setReportModalOpen(true);
  };

  const openLockModal = (link: any) => {
    setLockedModalLink(link);
    setUnlockPasscode("");
    setUnlockBirthDate("");
    setUnlockConsent(false);
    setUnlockError("");
    setIsUnlocking(false);
    setUnlockedResultUrl(null);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockedModalLink || isUnlocking) return;

    setUnlockError("");
    setIsUnlocking(true);
    try {
      const res = await fetch(`/api/links/${lockedModalLink.id}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode: unlockPasscode,
          birthDate: unlockBirthDate,
          consentAccepted: unlockConsent,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.unlocked || !json.url) {
        throw new Error(json.error || "Tasdiqlash amalga oshmadi");
      }

      handleLinkClick(lockedModalLink.id, json.url, lockedModalLink.icon);
      setUnlockedResultUrl(json.url);
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      setUnlockError(err?.message || "Kod yoki ma'lumot noto'g'ri");
    } finally {
      setIsUnlocking(false);
    }
  };

  // Detect visitor platform & language for per-link Rules, plus handle ?l=<linkId> short link & prioritize redirect
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const plat = detectVisitorPlatformFromReferrer(
      document.referrer,
      params.get("utm_source")
    );
    const lang = navigator.language || null;
    setVisitorPlatform(plat);
    setVisitorLanguage(lang);

    if (inPreview) return;

    // 1) Direct short tracking link: /username?l=<linkId>
    const shortLinkId = params.get("l");
    if (shortLinkId) {
      const target = links.find((item) => item.id === shortLinkId && item.isEnabled);
      if (target && !isLinkLocked(target)) {
        handleLinkClick(target.id, target.url, target.icon, "short_link");
        window.location.replace(formatUrlForHref(target.url, target.icon));
        return;
      }
    }

    // 2) Prioritize: Redirect mode (unless hidden by a visitor rule)
    const redirectLink = links.find(
      (item) => item.isEnabled && item.prioritizeMode === "redirect" && !isLinkLocked(item)
    );
    if (redirectLink) {
      const parsedRules = parseMessageMeRules(redirectLink.rulesJson);
      const evalRes = evaluateMessageMeRules(parsedRules, {
        country: visitorCountry,
        platform: plat,
        language: lang,
      });
      if (!evalRes.hidden && redirectLink.url) {
        handleLinkClick(redirectLink.id, redirectLink.url, redirectLink.icon, "profile");
        window.location.replace(formatUrlForHref(redirectLink.url, redirectLink.icon));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter out scheduled links & evaluate per-link visitor targeting rules
  const now = new Date();
  const visibleLinks = links
    .filter((l) => {
      if (!l.isEnabled) return false;
      if (l.scheduledStart && new Date(l.scheduledStart) > now) return false;
      if (l.scheduledEnd && new Date(l.scheduledEnd) < now) return false;
      if (!inPreview && l.rulesJson) {
        const evalRes = evaluateMessageMeRules(parseMessageMeRules(l.rulesJson), {
          country: visitorCountry,
          platform: visitorPlatform,
          language: visitorLanguage,
        });
        if (evalRes.hidden) return false;
      }
      return true;
    })
    .map((l) => {
      if (!inPreview && l.rulesJson) {
        const evalRes = evaluateMessageMeRules(parseMessageMeRules(l.rulesJson), {
          country: visitorCountry,
          platform: visitorPlatform,
          language: visitorLanguage,
        });
        if (evalRes.titleOverride) {
          return { ...l, title: evalRes.titleOverride };
        }
      }
      return l;
    });

  const uncollectedLinks = visibleLinks.filter((l) => !l.collectionId);

  // Background video (Video Wallpaper or Classic layout)
  const backgroundVideoUrl =
    theme?.backgroundType === "video" || profile.layout === "classic"
      ? theme?.backgroundVideo || (theme?.backgroundType === "video" ? theme?.backgroundImage : null)
      : null;
  const hasBackgroundVideo = Boolean(backgroundVideoUrl);
  const hasClassicVideo = hasBackgroundVideo;

  // Background styling
  const bgStyle = hasBackgroundVideo
    ? { backgroundColor: "transparent" }
    : theme?.backgroundType === "gradient" && theme?.backgroundGradient
      ? { background: theme.backgroundGradient }
      : theme?.backgroundColor
        ? { backgroundColor: theme.backgroundColor }
        : { backgroundColor: "#0d1117" };

  const ts = resolveThemeSurface(theme);
  const accent = ts.accent;
  const displayName = profile.displayName || profile.username;
  const showBranding = Boolean(theme?.showBranding);
  const themeText = ts.text;
  const buttonStyle = themeButtonStyle(theme);

  const renderYouTubeCarousel = (item: any) => (
    <YouTubeEmbed
      key={item.key}
      videos={item.videos}
      borderRadius={theme?.buttonRadius || "18px"}
      themeButtonColor={theme?.buttonColor}
      themeTextColor={theme?.buttonTextColor}
      themeBorderColor={theme?.buttonBorderColor}
      themeButtonStyle={theme?.buttonStyle}
      themeAccentColor={theme?.accentColor || "#ef4444"}
      onPlayClick={(linkId, url) => {
        if (linkId) handleLinkClick(linkId, url || "");
      }}
    />
  );

  const renderInstagramEmbed = (item: any) => (
    <InstagramEmbed
      key={item.key}
      url={item.link.url}
      title={item.link.title}
      description={item.link.description}
      thumbnail={item.link.thumbnail}
      posts={item.posts}
      borderRadius={theme?.buttonRadius || "18px"}
      themeButtonColor={theme?.buttonColor}
      themeTextColor={theme?.buttonTextColor}
      themeBorderColor={theme?.buttonBorderColor}
      themeAccentColor={theme?.accentColor || "#e1306c"}
      themeButtonStyle={theme?.buttonStyle}
      onPostClick={(targetUrl) => {
        handleLinkClick(item.link.id, targetUrl);
        window.open(formatUrlForHref(targetUrl, "instagram"), "_blank", "noopener,noreferrer");
      }}
    />
  );

  const renderTikTokEmbed = (item: any) => (
    <TikTokEmbed
      key={item.key}
      url={item.link.url}
      title={item.link.title}
      description={item.link.description}
      thumbnail={item.link.thumbnail}
      borderRadius={theme?.buttonRadius || "18px"}
      themeButtonColor={theme?.buttonColor}
      themeTextColor={theme?.buttonTextColor}
      themeBorderColor={theme?.buttonBorderColor}
      themeAccentColor={theme?.accentColor || "#00f2fe"}
      themeButtonStyle={theme?.buttonStyle}
      onVideoClick={(targetUrl) => {
        handleLinkClick(item.link.id, targetUrl);
        window.open(formatUrlForHref(targetUrl, "tiktok"), "_blank", "noopener,noreferrer");
      }}
    />
  );

  const renderLinkButton = (link: any) => {
    const locked = isLinkLocked(link);
    const destinationUrl = locked ? "#locked" : formatUrlForHref(link.url, link.icon);
    const animClass =
      theme?.animationsEnabled !== false ? getLinkAnimationClass(link.animation) : "";
    const isFeaturedCard =
      link.layoutStyle === "featured" || link.prioritizeMode === "auto-expand";

    if (isFeaturedCard) {
      return (
        <a
          key={link.id}
          href={destinationUrl}
          target={locked ? undefined : "_blank"}
          rel={locked ? undefined : "noopener noreferrer"}
          onClick={(e) => {
            if (locked) {
              e.preventDefault();
              if (!inPreview) openLockModal(link);
              return;
            }
            handleLinkClick(link.id, link.url, link.icon);
          }}
          className={cn(
            "group relative block w-full overflow-hidden text-left shadow-lg transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:shadow-2xl active:scale-[0.985] no-underline cursor-pointer",
            animClass
          )}
          style={{
            ...buttonStyle,
            borderRadius: "24px",
            padding: 0,
          }}
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
            {link.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={link.thumbnail}
                alt={link.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${theme?.accentColor || "#254f1a"} 0%, #111827 100%)`,
                }}
              >
                <PlatformIcon
                  platform={link.icon || "website"}
                  size={56}
                  className="h-14 w-14 rounded-full shadow-lg"
                />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            {link.icon && (
              <span className="absolute left-3.5 top-3.5 rounded-full shadow-md">
                <PlatformIcon
                  platform={link.icon}
                  size={30}
                  className="h-[30px] w-[30px] rounded-full"
                />
              </span>
            )}
            <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white">
              <div className="min-w-0">
                <p className="truncate text-[16px] font-extrabold leading-tight tracking-tight drop-shadow">
                  {link.title}
                </p>
                {link.description && (
                  <p className="mt-0.5 line-clamp-1 text-[12px] font-medium text-white/80">
                    {link.description}
                  </p>
                )}
              </div>
              {locked && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold backdrop-blur-md">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
          </div>
        </a>
      );
    }

    return (
      <a
        key={link.id}
        href={destinationUrl}
        target={locked ? undefined : "_blank"}
        rel={locked ? undefined : "noopener noreferrer"}
        onClick={(e) => {
          if (locked) {
            e.preventDefault();
            if (!inPreview) {
              openLockModal(link);
            }
            return;
          }
          handleLinkClick(link.id, link.url, link.icon);
        }}
        className={cn(
          "group relative flex w-full items-center justify-between gap-3 overflow-hidden px-4 py-3.5 text-left text-sm font-bold shadow-md transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 sm:px-5 sm:py-4 no-underline cursor-pointer",
          animClass
        )}
        style={buttonStyle}
      >
        {/* theme-tinted glint hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-60"
          style={{
            background: `linear-gradient(90deg, transparent, ${withAlpha(
              theme?.buttonTextColor || "#042f2e",
              0.55
            )}, transparent)`,
          }}
        />

        <span className="flex min-w-0 items-center gap-3.5">
          {link.thumbnail ? (
            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-black/10 shadow-xs transition-transform duration-300 group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={link.thumbnail}
                alt={link.title}
                className="h-full w-full object-cover"
              />
            </span>
          ) : link.icon ? (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105">
              <PlatformIcon platform={link.icon} size={32} className="h-8 w-8 rounded-full shadow-xs" />
            </span>
          ) : null}
          <span className="min-w-0">
            <span className="block truncate leading-snug tracking-[-0.01em]">{link.title}</span>
            {link.description && (
              <span className="mt-0.5 block truncate text-[11px] font-medium opacity-70 sm:text-xs">
                {link.description}
              </span>
            )}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1.5 opacity-85 transition-opacity duration-200 group-hover:opacity-100">
          {locked && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em]"
              style={{ backgroundColor: withAlpha(theme?.buttonTextColor || "#042f2e", 0.16) }}
            >
              <Lock className="h-2.5 w-2.5" />
              <span className="hidden min-[360px]:inline">
                {link.lockType === "age"
                  ? `${link.lockMinAge || 18}+`
                  : link.lockType === "passcode"
                    ? "Kod"
                    : "Shart"}
              </span>
            </span>
          )}
          {link.isPinned && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.12em]"
              style={{ backgroundColor: withAlpha(theme?.buttonTextColor || "#042f2e", 0.16) }}
            >
              <Sparkles className="h-2.5 w-2.5" />
              <span className="hidden min-[380px]:inline">Featured</span>
            </span>
          )}
        </span>
      </a>
    );
  };

  return (
    <div
      className="relative flex min-h-screen w-full flex-col justify-between transition-colors duration-300"
      style={{
        ...bgStyle,
        ...ts.vars,
        color: themeText,
        fontFamily: ts.bodyFont,
      }}
    >
      {/* Dynamic Font Loader for the active heading font */}
      <DynamicFontLoader font={theme?.fontHeading} />

      {/* Full-Screen Edge-to-Edge Hero Cover with smooth bottom gradient fade into background color */}
      {profile.layout === "hero" && (() => {
        const fadeCfg = getHeroFadeConfig(theme?.heroFade);
        const darkenMode = theme?.heroDarken || "balanced";
        const topDark = fadeCfg.topDarken(darkenMode);
        const safeBannerImg =
          profile.bannerUrl && !isVideoMediaUrl(profile.bannerUrl) ? profile.bannerUrl : null;
        const heroSrc =
          profile.avatarUrl ||
          safeBannerImg ||
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1400&auto=format&fit=crop&q=85";

        return (
          <>
            {/* Solid backing under hero cover so background wallpaper NEVER shines through */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[380px] w-full sm:h-[460px] md:h-[500px]"
              style={{ backgroundColor: theme?.backgroundColor || "#000000" }}
            />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[380px] w-full overflow-hidden sm:h-[460px] md:h-[500px]"
              style={{
                maskImage: fadeCfg.maskGradient,
                WebkitMaskImage: fadeCfg.maskGradient,
              }}
            >
              <img
                src={heroSrc}
                alt={profile.displayName || profile.username}
                className="h-full w-full object-cover object-top"
              />

              {/* Edge-to-edge subtle top darken so share button & top controls remain clear */}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(to bottom, rgba(0, 0, 0, ${topDark}) 0%, transparent 60%)`,
                }}
              />
            </div>
          </>
        );
      })()}

      {/* Wallpaper: Image Background with Effect, Tint & Noise */}
      {theme?.backgroundType === "image" && (
        <div
          className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden"
          style={
            profile.layout === "hero"
              ? {
                maskImage:
                  "linear-gradient(to bottom, transparent 0%, transparent 220px, rgba(0, 0, 0, 0.4) 300px, black 370px, black 100%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, transparent 0%, transparent 220px, rgba(0, 0, 0, 0.4) 300px, black 370px, black 100%)",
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
        <div className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden">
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
          className="pointer-events-none fixed inset-0 z-0 h-full w-full"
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
            className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-25 mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />
        )}

      {/* Background Video (Wallpaper or Classic Layout) with High-Contrast Shield & Tint */}
      {hasBackgroundVideo && (
        <div className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className={`h-full w-full object-cover object-center scale-105 transition-all duration-300 ${theme?.wallpaperEffect === "mono"
              ? "grayscale contrast-125"
              : theme?.wallpaperEffect === "blur"
                ? "blur-md scale-110"
                : theme?.wallpaperEffect === "halftone"
                  ? "contrast-150 brightness-95"
                  : ""
              }`}
            src={backgroundVideoUrl!}
          />
          {/* Tint overlay */}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={{
              backgroundColor: `rgba(0, 0, 0, ${(Number(theme?.wallpaperTint ?? 30) / 100) * 0.75})`,
            }}
          />
          {theme?.wallpaperNoise && (
            <div
              className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
              }}
            />
          )}
        </div>
      )}

      {/* Background Video (Wallpaper or Classic Layout) with High-Contrast Shield & Tint */}
      {hasBackgroundVideo && (
        <div className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className={`h-full w-full object-cover object-center scale-105 transition-all duration-300 ${theme?.wallpaperEffect === "mono"
              ? "grayscale contrast-125"
              : theme?.wallpaperEffect === "blur"
                ? "blur-md scale-110"
                : theme?.wallpaperEffect === "halftone"
                  ? "contrast-150 brightness-95"
                  : ""
              }`}
            src={backgroundVideoUrl!}
          />
          {/* Tint overlay */}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={{
              backgroundColor: `rgba(0, 0, 0, ${(Number(theme?.wallpaperTint ?? 30) / 100) * 0.75})`,
            }}
          />
          {theme?.wallpaperNoise && (
            <div
              className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
              }}
            />
          )}
        </div>
      )}

      {/* Page Sticker Decoration (Floating top-right, top-left, bottom-right, bottom-left, avatar, custom) */}
      {theme?.stickersEnabled && theme?.stickerPosition !== "above-links" && (
        <div className="pointer-events-none fixed inset-0 z-40 mx-auto w-full max-w-lg overflow-hidden">
          <ProfileSticker theme={theme} inPreview={true} />
        </div>
      )}

      {/* Main Profile Container */}
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-5 pb-12 pt-10 sm:pt-12">
        {/* Profile Header by Layout */}
        <div className="mb-8 flex w-full flex-col items-center text-center">
          {profile.layout === "hero" ? (
            /* HERO LAYOUT: Expansive edge-to-edge full screen header spacer + Story ring trigger when active */
            <div className="mb-3 flex w-full flex-col items-center pt-48 sm:pt-60 md:pt-68">
              {hasActiveStories && (
                <button
                  type="button"
                  onClick={() => void handleOpenStories()}
                  aria-label="Story'ni ochish"
                  className="group mb-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-black/60 p-1 pr-3.5 text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105"
                >
                  <span
                    className="h-9 w-9 shrink-0 rounded-full p-[2.5px]"
                    style={{ backgroundImage: storyRingBg }}
                  >
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-full w-full rounded-full border border-black object-cover"
                    />
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-extrabold uppercase tracking-wider",
                      allStoriesViewed ? "text-zinc-300" : "text-white"
                    )}
                  >
                    {storiesLoading ? "Yuklanmoqda..." : allStoriesViewed ? "Ko'rildi" : "Story"}
                  </span>
                </button>
              )}
            </div>
          ) : profile.layout === "banner" ? (
            <div className="group relative mb-6 flex w-full flex-col items-center">
              <div className="relative h-32 w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-purple-500/30 via-pink-500/20 to-emerald-500/30 shadow-lg sm:h-44">
                <BannerMedia
                  src={profile.bannerUrl}
                  alt="Profile Banner"
                  className="h-full w-full object-cover"
                />
              </div>
              {hasActiveStories ? (
                <button
                  type="button"
                  onClick={() => void handleOpenStories()}
                  aria-label="Story'ni ochish"
                  className="relative z-10 -mt-14 cursor-pointer rounded-full p-[3.5px] shadow-2xl transition-transform duration-300 hover:scale-105 sm:-mt-16"
                  style={{ backgroundImage: storyRingBg }}
                >
                  <div
                    className="rounded-full p-[2.5px]"
                    style={{ backgroundColor: theme?.backgroundColor || "#121212" }}
                  >
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-24 w-24 rounded-full object-cover shadow-inner sm:h-28 sm:w-28"
                    />
                  </div>
                  <span
                    className={cn(
                      "absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-zinc-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md",
                      allStoriesViewed
                        ? "bg-zinc-800 text-zinc-300"
                        : "bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white"
                    )}
                  >
                    {storyBadgeText}
                  </span>
                </button>
              ) : (
                <div
                  className="relative z-10 -mt-14 rounded-full p-1 shadow-2xl transition-transform duration-300 group-hover:scale-105 sm:-mt-16"
                  style={{
                    borderColor: theme?.backgroundColor || "#121212",
                    backgroundColor: theme?.backgroundColor || "#121212",
                  }}
                >
                  <img
                    src={
                      profile.avatarUrl ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                    }
                    alt={profile.displayName || profile.username}
                    className="h-24 w-24 rounded-full object-cover shadow-inner sm:h-28 sm:w-28"
                  />
                </div>
              )}
            </div>
          ) : profile.layout === "cutout" ? (
            <div className="group relative mb-4 flex flex-col items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute bottom-2 h-24 w-28 rounded-full opacity-60 blur-2xl transition-opacity duration-500 group-hover:opacity-90"
                style={{
                  background: hasActiveStories ? storyRingBg : withAlpha(accent, 0.35),
                }}
              />
              {hasActiveStories ? (
                <button
                  type="button"
                  onClick={() => void handleOpenStories()}
                  aria-label="Story'ni ochish"
                  className="relative flex cursor-pointer flex-col items-center focus:outline-none"
                >
                  <div className="relative flex h-36 w-36 items-end justify-center overflow-hidden sm:h-44 sm:w-44">
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-full w-auto object-contain filter drop-shadow-[0_15px_25px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-105 [mask-image:linear-gradient(to_bottom,black_85%,transparent_100%)]"
                    />
                  </div>
                  <span
                    className={cn(
                      "-mt-3 inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-lg ring-2 ring-zinc-950",
                      allStoriesViewed ? "text-zinc-200" : "text-white"
                    )}
                    style={{ backgroundImage: storyRingBg }}
                  >
                    {storiesLoading ? "Yuklanmoqda..." : allStoriesViewed ? "KO'RILDI" : "STORY"}
                  </span>
                </button>
              ) : (
                <div className="relative flex h-36 w-36 items-end justify-center overflow-hidden sm:h-44 sm:w-44">
                  <img
                    src={
                      profile.avatarUrl ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80"
                    }
                    alt={profile.displayName || profile.username}
                    className="h-full w-auto object-contain filter drop-shadow-[0_15px_25px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-105 [mask-image:linear-gradient(to_bottom,black_85%,transparent_100%)]"
                  />
                </div>
              )}
            </div>
          ) : profile.layout === "shape" ? (
            <div className="group relative mb-5 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute h-28 w-28 rounded-full opacity-50 blur-2xl transition-opacity duration-500 group-hover:opacity-80 sm:h-32 sm:w-32"
                style={{
                  background: hasActiveStories ? storyRingBg : withAlpha(accent, 0.4),
                }}
              />
              {hasActiveStories ? (
                <button
                  type="button"
                  onClick={() => void handleOpenStories()}
                  aria-label="Story'ni ochish"
                  className="relative flex h-28 w-28 cursor-pointer items-center justify-center p-1.5 shadow-2xl transition-all duration-500 hover:scale-105 sm:h-32 sm:w-32"
                  style={{
                    borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%",
                    backgroundImage: storyRingBg,
                  }}
                >
                  <div
                    className="h-full w-full overflow-hidden p-0.5"
                    style={{
                      borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%",
                      backgroundColor: theme?.backgroundColor || "#0d1117",
                    }}
                  >
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-full w-full scale-110 rounded-full object-cover"
                    />
                  </div>
                  <span
                    className={cn(
                      "absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-zinc-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md",
                      allStoriesViewed
                        ? "bg-zinc-800 text-zinc-300"
                        : "bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white"
                    )}
                  >
                    {storyBadgeText}
                  </span>
                </button>
              ) : (
                <div
                  className="relative flex h-28 w-28 items-center justify-center p-1.5 shadow-2xl transition-all duration-500 group-hover:scale-105 sm:h-32 sm:w-32"
                  style={{
                    borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%",
                    backgroundColor: theme?.accentColor || "#a855f7",
                  }}
                >
                  <div
                    className="h-full w-full overflow-hidden"
                    style={{ borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%" }}
                  >
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-full w-full scale-110 object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Classic Circular Avatar — gradient glow ring (or Instagram Story ring when active) */
            <div className="group relative mb-4">
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full opacity-55 blur-2xl transition-opacity duration-500 group-hover:opacity-90"
                style={{
                  background: hasActiveStories ? storyRingBg : withAlpha(accent, 0.45),
                }}
              />
              {hasActiveStories ? (
                <button
                  type="button"
                  onClick={() => void handleOpenStories()}
                  aria-label="Story'ni ochish"
                  className="relative h-24 w-24 cursor-pointer rounded-full p-[3.5px] transition-transform duration-300 ease-out-expo hover:scale-[1.06] sm:h-28 sm:w-28"
                  style={{
                    backgroundImage: storyRingBg,
                    boxShadow: allStoriesViewed
                      ? "0 14px 30px -18px rgba(100, 116, 139, 0.55)"
                      : "0 20px 44px -20px rgba(221, 42, 123, 0.85)",
                  }}
                >
                  <div
                    className="h-full w-full rounded-full p-[2.5px]"
                    style={{ backgroundColor: theme?.backgroundColor || "#0d1117" }}
                  >
                    <img
                      src={
                        profile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                      }
                      alt={profile.displayName || profile.username}
                      className="h-full w-full rounded-full object-cover"
                    />
                  </div>
                  <span
                    className={cn(
                      "absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-zinc-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md",
                      allStoriesViewed
                        ? "bg-zinc-800 text-zinc-300"
                        : "bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white"
                    )}
                  >
                    {storyBadgeText}
                  </span>
                </button>
              ) : (
                <div
                  className="relative h-24 w-24 rounded-full p-[3px] transition-transform duration-500 ease-out-expo group-hover:scale-[1.04] sm:h-28 sm:w-28"
                  style={{
                    backgroundImage: `linear-gradient(145deg, ${accent} 0%, ${withAlpha(
                      accent,
                      0.45
                    )} 45%, ${withAlpha(themeText, 0.3)} 100%)`,
                    boxShadow: `0 20px 44px -22px ${withAlpha(accent, 0.9)}`,
                  }}
                >
                  <img
                    src={
                      profile.avatarUrl ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80"
                    }
                    alt={profile.displayName || profile.username}
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
              )}
            </div>
          )}

          {/* Display Name, verified badge & social row for all layouts */}
          <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
            <h1
              className={`text-[26px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[32px] ${hasClassicVideo || profile.layout === "hero" ? "drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]" : ""
                }`}
              style={{ fontFamily: getFontFamilyCss(theme?.fontHeading) }}
            >
              {displayName}
            </h1>
            {(profile.badgeEmoji || profile.vipBadge || profile.verified) && (
              <VerifiedBadge
                variant={profile.vipBadge ? "vip" : "blue"}
                emoji={profile.badgeEmoji}
                size="lg"
                className="sm:h-6 sm:w-6"
              />
            )}
          </div>

          {/* Username */}
          <p
            className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold tracking-tight sm:text-sm ${hasClassicVideo || profile.layout === "hero" ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]" : ""
              }`}
            style={{ color: withAlpha(themeText, 0.85), fontFamily: "var(--font-inter), sans-serif" }}
          >
            @{profile.username}
          </p>

          {/* Secondary collectible handles + Balans pill + Share Contact (NameDrop) pill */}
          {((Array.isArray(profile.secondaryUsernames) && profile.secondaryUsernames.length > 0) ||
            profile?.cardEnabled ||
            profile?.contactDropEnabled !== false) && (
            <div className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-1.5">
              {Array.isArray(profile.secondaryUsernames) &&
                profile.secondaryUsernames.map((alias: any) => (
                  <span
                    key={alias.username}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/15 px-2 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-xs"
                    style={{ color: withAlpha(themeText, 0.82) }}
                  >
                    @{alias.username}
                  </span>
                ))}
              {profile?.cardEnabled && (
                <PublicCreatorCard
                  variant="pill"
                  profile={profile}
                  usdUzsRate={usdUzsRate}
                  inPreview={inPreview}
                  pillTextColor={withAlpha(themeText, 0.94)}
                />
              )}
              {profile?.contactDropEnabled !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setContactDropSessionToken(null);
                    setContactDropOpen(true);
                  }}
                  aria-label="Share Your Contact"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/25 px-2.5 py-0.5 text-[10.5px] font-bold backdrop-blur-md transition-all duration-200 hover:scale-[1.04] hover:border-white/40 hover:bg-black/40 active:scale-[0.97] cursor-pointer"
                  style={{ color: withAlpha(themeText, 0.94) }}
                >
                  <Contact2 className="h-3 w-3 text-sky-400" />
                  <span>Share Contact</span>
                </button>
              )}
            </div>
          )}

          {/* Bio */}
          {profile.bio && (
            <p
              className={`mt-3 max-w-sm text-[13px] font-normal leading-relaxed sm:text-sm ${hasClassicVideo || profile.layout === "hero" ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]" : ""
                }`}
              style={{ color: withAlpha(themeText, 0.86) }}
            >
              {profile.bio}
            </p>
          )}

          {/* Social Icons Row — TOP position */}
          {profile?.socialIconsEnabled !== false &&
            (profile?.socialIconsPosition || "top") === "top" &&
            socialAccounts.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                {socialAccounts.map((acc: any) => (
                  <a
                    key={acc.id}
                    href={formatUrlForHref(acc.profileUrl, acc.platform)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={acc.platform}
                    aria-label={acc.platform}
                    className="flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-transform duration-200 hover:scale-110 active:scale-95"
                  >
                    <PlatformIcon
                      platform={acc.platform}
                      size={38}
                      className="h-[38px] w-[38px] rounded-full"
                    />
                  </a>
                ))}
              </div>
            )}

          <div
            aria-hidden="true"
            className="mb-1 mt-6 h-px w-28 bg-gradient-to-r from-transparent via-[var(--ts-border-strong)] to-transparent"
          />
        </div>

        {/* Navigation Pill Switcher: Links | (optional Shop when active) */}
        <div className="mb-6 flex w-full justify-center">
          <div
            className={cn(
              "relative overflow-hidden rounded-full border p-1 shadow-lg backdrop-blur-xl transition-all duration-300 ease-out-expo",
              isStoreActive ? "inline-grid grid-cols-2" : "inline-flex"
            )}
            style={{ backgroundColor: ts.surface, borderColor: ts.border }}
          >
            {isStoreActive ? (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full transition-transform duration-300 ease-out-expo"
                  style={{
                    backgroundColor: themeText,
                    transform: activeProfileTab === "shop" ? "translateX(100%)" : "translateX(0)",
                    boxShadow: `0 8px 20px -12px ${withAlpha(themeText, 0.8)}`,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setActiveProfileTab("links")}
                  aria-pressed={activeProfileTab === "links"}
                  className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-6 py-2 text-xs font-bold tracking-tight transition-colors duration-300 sm:px-8 sm:text-sm"
                  style={{
                    color:
                      activeProfileTab === "links" ? ts.base : withAlpha(themeText, 0.72),
                  }}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Links
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProfileTab("shop")}
                  aria-pressed={activeProfileTab === "shop"}
                  className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-6 py-2 text-xs font-bold tracking-tight transition-colors duration-300 sm:px-8 sm:text-sm"
                  style={{
                    color: activeProfileTab === "shop" ? ts.base : withAlpha(themeText, 0.72),
                  }}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Shop
                  <span
                    className="ml-0.5 rounded-full px-1.5 py-px text-[10px] font-black leading-tight"
                    style={{
                      backgroundColor:
                        activeProfileTab === "shop"
                          ? withAlpha(ts.base, 0.16)
                          : withAlpha(themeText, 0.14),
                    }}
                  >
                    {products.length}
                  </span>
                </button>
              </>
            ) : (
              <div
                className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-7 py-2 text-xs font-bold tracking-tight transition-all duration-300 sm:px-9 sm:text-sm"
                style={{
                  backgroundColor: themeText,
                  color: ts.base,
                  boxShadow: `0 8px 20px -12px ${withAlpha(themeText, 0.8)}`,
                }}
              >
                <Link2 className="h-3.5 w-3.5" />
                Links
              </div>
            )}
          </div>
        </div>

        {/* TAB 1: LINKS & BLOCKS */}
        {(!isStoreActive || activeProfileTab === "links") && (
          <div className="w-full animate-in fade-in slide-in-from-left-6 duration-300 space-y-2.5">
            {/* Above-Links Sticker Decoration */}
            {theme?.stickersEnabled && theme?.stickerPosition === "above-links" && (
              <div className="mb-3 flex justify-center">
                <ProfileSticker theme={theme} inPreview={inPreview} positionMode="inline" />
              </div>
            )}

            {/* Spotify Embedded Card if configured for inline card layout */}
            {theme?.spotifyMusicEnabled && theme?.spotifyMusicLayout === "card" && (
              <SpotifyMusicPlayer theme={theme} />
            )}

            {/* "Message me" Interactive Link Card */}
            {messageMe && messageMe.enabled && (
              <PublicMessageMeCard
                profileId={profile.id}
                username={profile.username}
                displayName={displayName}
                avatarUrl={profile.avatarUrl}
                config={messageMe}
                visitorCountry={visitorCountry}
                viewerEmail={viewerEmail}
                viewerName={viewerName}
                buttonStyle={themeButtonStyle(theme)}
                buttonRadius={theme?.buttonRadius || "16px"}
                inPreview={inPreview}
              />
            )}

            {/* Exclusive Email-Gated Photo Gallery */}
            {exclusiveGallery && exclusiveGallery.enabled && exclusiveGallery.count > 0 && (
              <PublicExclusiveGallery
                profileId={profile.id}
                username={profile.username}
                config={exclusiveGallery}
                buttonStyle={themeButtonStyle(theme)}
                buttonRadius={theme?.buttonRadius || "16px"}
                inPreview={inPreview}
              />
            )}

            {/* Uncollected links (grouped into 10s auto-rotating carousels for YouTube embeds, or Instagram/TikTok feeds) */}
            {groupLinksWithYouTubeCarousels(uncollectedLinks).map((item) => {
              if (item.type === "youtube-carousel") {
                return renderYouTubeCarousel(item);
              }
              if (item.type === "instagram-embed") {
                return renderInstagramEmbed(item);
              }
              if (item.type === "tiktok-embed") {
                return renderTikTokEmbed(item);
              }
              return renderLinkButton(item.link);
            })}

            {/* Empty state */}
            {visibleLinks.length === 0 &&
              !(profile.mediaGalleryEnabled !== false && mediaItems.some((m) => m.isEnabled !== false)) &&
              !(exclusiveGallery?.enabled && exclusiveGallery.count > 0) &&
              !messageMe?.enabled &&
              !profile.newsletterEnabled &&
              !profile.bookingEnabled &&
              !profile.cardEnabled && (
                <div
                  className="animate-in fade-in rounded-3xl border border-dashed px-6 py-10 text-center"
                  style={{ borderColor: ts.borderStrong, backgroundColor: ts.faint }}
                >
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: ts.accentSoft, color: accent }}
                  >
                    <Link2 className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-sm font-bold tracking-tight">
                    No links yet
                  </h2>
                  <p className="mx-auto mt-1 max-w-[26ch] text-xs leading-relaxed" style={{ color: ts.muted }}>
                    {displayName} hasn&apos;t added any links yet. Check back soon.
                  </p>
                </div>
              )}

            {/* Grouped Collections */}
            {collections.map((col) => {
              const colLinks = visibleLinks.filter((l) => l.collectionId === col.id);
              if (colLinks.length === 0) return null;

              const isCollapsed = collapsedCollections[col.id];

              return (
                <div key={col.id} className="pt-3">
                  <button
                    type="button"
                    onClick={() => toggleCollection(col.id)}
                    aria-expanded={!isCollapsed}
                    className="group flex w-full items-center gap-2.5 py-2 text-left transition-colors duration-200"
                  >
                    <span
                      className="text-[11px] font-bold uppercase tracking-[0.18em]"
                      style={{ color: withAlpha(themeText, 0.72) }}
                    >
                      {col.title}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1"
                      style={{
                        background: `linear-gradient(90deg, ${withAlpha(
                          themeText,
                          0.18
                        )}, transparent)`,
                      }}
                    />
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: ts.faint, color: ts.muted }}
                    >
                      {colLinks.length}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-300 ease-out-expo",
                        isCollapsed && "-rotate-90"
                      )}
                      style={{ color: withAlpha(themeText, 0.6) }}
                    />
                  </button>

                  {col.description && !isCollapsed && (
                    <p
                      className="pb-2 text-[11px] leading-relaxed"
                      style={{ color: ts.muted }}
                    >
                      {col.description}
                    </p>
                  )}

                  {!isCollapsed && (
                    <div className="space-y-2.5 pt-1">
                      {groupLinksWithYouTubeCarousels(colLinks).map((item) => {
                        if (item.type === "youtube-carousel") {
                          return renderYouTubeCarousel(item);
                        }
                        if (item.type === "instagram-embed") {
                          return renderInstagramEmbed(item);
                        }
                        if (item.type === "tiktok-embed") {
                          return renderTikTokEmbed(item);
                        }
                        return renderLinkButton(item.link);
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Photo & Video Media Gallery */}
            {profile?.mediaGalleryEnabled !== false && mediaItems.length > 0 && (
              <div className="pt-4">
                <PublicMediaGallery
                  items={mediaItems}
                  title={profile.mediaGalleryTitle}
                  layout={profile.mediaGalleryLayout}
                  radius={profile.mediaGalleryRadius}
                  aspect={profile.mediaGalleryAspect}
                  autoplay={profile.mediaGalleryAutoplay}
                  intervalSec={profile.mediaGalleryInterval}
                  textColor={themeText}
                  surfaceColor={ts.surface}
                  borderColor={ts.border}
                  inPreview={inPreview}
                />
              </div>
            )}

            {/* Email Newsletter Subscription Block (Phase 03) */}
            <PublicNewsletterBlock profile={profile} theme={theme} />

            {/* Interactive Blocks: Countdown, Poll & Contact Lead Form */}
            {interactiveBlocks && (
              <PublicInteractiveBlocks
                profileId={profile.id}
                theme={theme}
                poll={interactiveBlocks.poll}
                countdown={interactiveBlocks.countdown}
                contactForm={interactiveBlocks.contactForm}
                inPreview={inPreview}
              />
            )}

            {/* Appointment Booking Block (Phase 04) */}
            <PublicBookingSection profile={profile} theme={theme} />

            {/* Social Icons Row — BOTTOM position */}
            {profile?.socialIconsEnabled !== false &&
              profile?.socialIconsPosition === "bottom" &&
              socialAccounts.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-4">
                  {socialAccounts.map((acc: any) => (
                    <a
                      key={acc.id}
                      href={formatUrlForHref(acc.profileUrl, acc.platform)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={acc.platform}
                      aria-label={acc.platform}
                      className="flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-transform duration-200 hover:scale-110 active:scale-95"
                    >
                      <PlatformIcon
                        platform={acc.platform}
                        size={38}
                        className="h-[38px] w-[38px] rounded-full"
                      />
                    </a>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* TAB 2: SHOP (Merch Collection Card with Mosaic & Interactive Catalog) */}
        {isStoreActive && activeProfileTab === "shop" && (
          <div className="w-full animate-in fade-in slide-in-from-right-6 duration-300">
            <PublicStoreSection
              products={products}
              seller={{
                id: profile.id,
                username: profile.username,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
                isVerified: profile.verified,
                isVip: Boolean(profile.vipBadge),
                badgeEmoji: profile.badgeEmoji || null,
              }}
              theme={theme}
            />
          </div>
        )}
      </main>

      {/* Footer — legal/platform chrome. Creator "Powered by" branding is gated by showBranding. */}
      <footer className="relative z-10 flex w-full flex-col items-center gap-4 px-5 pb-8 pt-10 text-center">
        {showBranding && (
          <div className="flex flex-col items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold tracking-tight shadow-lg transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 sm:text-sm"
              style={{
                backgroundColor: themeText,
                color: ts.base,
                "--tw-ring-color": withAlpha(themeText, 0.45),
              } as React.CSSProperties}
            >
              <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12" />
              Create your BioSpace
            </a>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: withAlpha(themeText, 0.35) }}
            >
              Powered by BioSpace
            </p>
          </div>
        )}

        <nav
          aria-label="Profile footer"
          className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[11px] font-medium"
        >
          <button
            type="button"
            onClick={openReportModal}
            className="rounded-full px-2 py-1 text-[var(--ts-subtle)] transition-colors duration-200 hover:bg-[var(--ts-hover)] hover:text-[var(--ts-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0"
          >
            Report
          </button>
          <span
            aria-hidden="true"
            className="h-1 w-1 rounded-full"
            style={{ backgroundColor: withAlpha(themeText, 0.28) }}
          />
          <a
            href="/privacy"
            className="rounded-full px-2 py-1 text-[var(--ts-subtle)] transition-colors duration-200 hover:bg-[var(--ts-hover)] hover:text-[var(--ts-text)]"
          >
            Privacy
          </a>
          <span
            aria-hidden="true"
            className="h-1 w-1 rounded-full"
            style={{ backgroundColor: withAlpha(themeText, 0.28) }}
          />
          <a
            href="/terms"
            className="rounded-full px-2 py-1 text-[var(--ts-subtle)] transition-colors duration-200 hover:bg-[var(--ts-hover)] hover:text-[var(--ts-text)]"
          >
            Terms
          </a>
        </nav>
      </footer>

      {/* Link Lock Challenge Modal */}
      {lockedModalLink && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLockedModalLink(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-zinc-950 p-6 text-left text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
                  {lockedModalLink.lockType === "passcode" ? (
                    <KeyRound className="h-5 w-5" />
                  ) : lockedModalLink.lockType === "age" ? (
                    <Calendar className="h-5 w-5" />
                  ) : (
                    <ShieldCheck className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                    {lockedModalLink.lockType === "passcode"
                      ? "Parol bilan yopilgan"
                      : lockedModalLink.lockType === "age"
                        ? `${lockedModalLink.lockMinAge || 18}+ Yosh tasdig'i`
                        : "Shartli kirish"}
                  </p>
                  <h3 className="truncate text-base font-extrabold text-white">
                    {lockedModalLink.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLockedModalLink(null)}
                aria-label="Yopish"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {unlockedResultUrl ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Havola ochildi!</span>
                </div>
                <p className="text-xs text-zinc-300">
                  Agar yangi oyna avtomatik ochilmagan bo&apos;lsa, quyidagi tugmani bosing:
                </p>
                <a
                  href={unlockedResultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setLockedModalLink(null)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  <span>Havolaga o&apos;tish</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <form onSubmit={handleUnlockSubmit} className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-zinc-300">
                  {lockedModalLink.lockMessage ||
                    (lockedModalLink.lockType === "passcode"
                      ? "Ushbu yopiq havolani ochish uchun maxfiy kodni kiriting."
                      : lockedModalLink.lockType === "age"
                        ? `Davom etish uchun tug'ilgan sanangizni kiriting (kamida ${lockedModalLink.lockMinAge || 18} yosh).`
                        : "Ushbu havolani ochishdan oldin quyidagi shartga roziligingizni tasdiqlang.")}
                </p>

                {lockedModalLink.lockType === "passcode" && (
                  <input
                    type="text"
                    autoFocus
                    required
                    value={unlockPasscode}
                    onChange={(e) => setUnlockPasscode(e.target.value)}
                    placeholder="Maxfiy kodni kiriting..."
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-violet-400 focus:outline-none"
                  />
                )}

                {lockedModalLink.lockType === "age" && (
                  <div className="space-y-1.5">
                    <label htmlFor="unlock-birthdate" className="block text-[11px] font-semibold text-zinc-400">
                      Tug&apos;ilgan sanangiz
                    </label>
                    <input
                      id="unlock-birthdate"
                      type="date"
                      required
                      value={unlockBirthDate}
                      onChange={(e) => setUnlockBirthDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 text-sm text-white focus:border-violet-400 focus:outline-none [color-scheme:dark]"
                    />
                  </div>
                )}

                {lockedModalLink.lockType === "consent" && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-zinc-200">
                    <input
                      type="checkbox"
                      checked={unlockConsent}
                      onChange={(e) => setUnlockConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 accent-violet-500"
                    />
                    <span>Ha, shartlar bilan tanishdim va roziman.</span>
                  </label>
                )}

                {unlockError && (
                  <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
                    {unlockError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isUnlocking}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 text-xs font-extrabold text-white transition-colors hover:bg-violet-400 disabled:opacity-60"
                >
                  {isUnlocking ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>{isUnlocking ? "Tekshirilmoqda..." : "Tasdiqlash va ochish"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 24h Instagram Story Viewer & Full Registration Auth Gate */}
      <StoryViewerModal
        isOpen={storiesOpen}
        onClose={() => setStoriesOpen(false)}
        creator={{
          username: profile.username,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl,
          verified: Boolean(profile.verified),
          vipBadge: Boolean(profile.vipBadge),
          badgeEmoji: profile.badgeEmoji || null,
        }}
        stories={storiesList}
        isOwner={storiesIsOwner}
        initialIndex={storiesInitialIndex}
        onStoriesChange={handleStoriesChange}
        onDeleteStory={async (storyId) => {
          const res = await fetch(`/api/stories/${storyId}`, { method: "DELETE" });
          if (res.ok) {
            const remaining = storiesList.filter((s) => s.id !== storyId);
            handleStoriesChange(remaining);
          }
        }}
      />

      <StoryAuthGateModal
        isOpen={storyGateOpen}
        onClose={() => setStoryGateOpen(false)}
        code={storyGateCode}
        message={storyGateMessage}
        creatorUsername={profile.username}
        creatorDisplayName={profile.displayName}
        creatorAvatarUrl={profile.avatarUrl}
      />

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        profileId={profile.id}
        linkId={selectedReportLinkId}
      />

      {/* NameDrop-style Contact Drop Overlay */}
      <ContactDropOverlay
        open={contactDropOpen}
        onClose={() => setContactDropOpen(false)}
        mode="visitor"
        sessionToken={contactDropSessionToken}
        profile={{
          username: profile.username,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl,
          bio: profile.bio,
          contactDropPhone: profile.contactDropPhone,
          contactDropEmail: profile.contactDropEmail,
          contactDropRole: profile.contactDropRole,
        }}
      />

      {/* Spotify Floating Music Player */}
      {theme?.spotifyMusicEnabled && theme?.spotifyMusicLayout !== "card" && (
        <SpotifyMusicPlayer theme={theme} />
      )}
    </div>
  );
}
