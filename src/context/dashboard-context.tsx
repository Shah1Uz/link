"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import type { MediaGalleryItem } from "@/lib/media-gallery";

export interface ProfileData {
  id: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  bannerUrl?: string | null;
  category: string;
  verified: boolean;
  vipBadge?: boolean;
  biospaceVerified?: boolean;
  badgeEmoji?: string | null;
  isPublished: boolean;
  layout: string;
  customCss?: string | null;
  newsletterEnabled?: boolean;
  newsletterTitle?: string;
  newsletterDescription?: string | null;
  newsletterButtonText?: string;
  bookingEnabled?: boolean;
  bookingTitle?: string;
  bookingDescription?: string | null;
  bookingTimezone?: string;
  storeEnabled?: boolean;
  mediaGalleryEnabled?: boolean;
  mediaGalleryTitle?: string | null;
  mediaGalleryLayout?: string | null;
  mediaGalleryRadius?: string | null;
  mediaGalleryAspect?: string | null;
  mediaGalleryAutoplay?: boolean;
  mediaGalleryInterval?: number;
  exclusiveGalleryEnabled?: boolean;
  exclusiveGalleryTitle?: string | null;
  exclusiveGallerySubtitle?: string | null;
  exclusivePhotosCount?: number;
  messageMeEnabled?: boolean;
  messageMeTitle?: string | null;
  messageMeSubtitle?: string | null;
  messageMeDisplay?: string | null;
  messageMeThumbnail?: string | null;
  messageMeAnimation?: string | null;
  messageMePrioritize?: string | null;
  messageMeRedirectUrl?: string | null;
  messageMeRulesJson?: string | null;
  messageMePromoCompleted?: boolean;
  messageMePromoDismissedAt?: string | null;
  messageMeLastActiveAt?: string | null;
  socialIconsEnabled?: boolean;
  socialIconsPosition?: string | null;
  _count?: {
    exclusivePhotos?: number;
  };
  activeStoriesCount?: number;
  hasActiveStories?: boolean;
  allStoriesViewed?: boolean;
}

export interface ThemeData {
  backgroundColor: string;
  backgroundType: string;
  backgroundGradient: string | null;
  backgroundImage?: string | null;
  backgroundVideo?: string | null;
  buttonStyle: string;
  buttonColor: string;
  buttonTextColor: string;
  buttonBorderColor: string | null;
  buttonRadius: string;
  fontHeading: string;
  fontBody: string;
  textColor: string;
  accentColor: string;
  animationsEnabled: boolean;
  showBranding: boolean;
  spotifyMusicEnabled?: boolean;
  spotifyTrackUrl?: string | null;
  spotifyTrackTitle?: string | null;
  spotifyTrackArtist?: string | null;
  spotifyTrackImage?: string | null;
  spotifyTrackPreview?: string | null;
  spotifyAlbumTitle?: string | null;
  spotifyPlaylistJson?: string | null;
  spotifyMusicLayout?: "floating" | "card" | string;
  spotifyMusicAutoplay?: boolean;
  heroBlur?: string | null;
  heroFade?: string | null;
  heroDarken?: string | null;
  stickersEnabled?: boolean;
  stickerId?: string | null;
  stickerUrl?: string | null;
  stickerText?: string | null;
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
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  description: string | null;
  icon: string | null;
  thumbnail: string | null;
  displayMode?: string | null;
  layoutStyle?: string | null;
  animation?: string | null;
  prioritizeMode?: string | null;
  rulesJson?: string | null;
  lockType?: string | null;
  lockCode?: string | null;
  lockMinAge?: number | null;
  lockMessage?: string | null;
  isEnabled: boolean;
  isPinned: boolean;
  position: number;
  collectionId: string | null;
  clicksCount: number;
  scheduledStart: string | null;
  scheduledEnd: string | null;
}

export interface CollectionItem {
  id: string;
  title: string;
  description: string | null;
  position: number;
  isCollapsed: boolean;
}

export interface SocialAccountItem {
  id: string;
  platform: string;
  username: string;
  profileUrl: string;
  position: number;
  isEnabled: boolean;
}

export interface WorkspaceItem {
  profileId: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  category: string;
  isPublished: boolean;
  role: "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";
  isPrimary: boolean;
  isSharedTeam: boolean;
  linksCount: number;
  viewsCount: number;
  membersCount: number;
  ownerEmail?: string | null;
  ownerName?: string | null;
}

export interface ActiveWorkspaceState {
  actingUserId: string;
  actingUserEmail: string;
  actingUserName: string | null;
  primaryProfileId: string | null;
  primaryUsername: string | null;
  role: "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";
  isPrimary: boolean;
  isSharedTeam: boolean;
  profileId: string;
  username: string;
}

interface DashboardContextType {
  profile: ProfileData | null;
  theme: ThemeData | null;
  links: LinkItem[];
  collections: CollectionItem[];
  mediaItems: MediaGalleryItem[];
  socialAccounts: SocialAccountItem[];
  workspaces: WorkspaceItem[];
  activeWorkspace: ActiveWorkspaceState | null;
  subscriptionTier: "FREE" | "PRO";
  isAdmin?: boolean;
  userEmail?: string;
  userRole?: string;
  userCreatedAt?: string;
  impersonatedBy?: { id: string; email: string; name: string | null } | null;
  isMobilePreviewOpen: boolean;
  setIsMobilePreviewOpen: (open: boolean) => void;
  isMobileNavOpen: boolean;
  setIsMobileNavOpen: (open: boolean) => void;
  updateProfile: (data: Partial<ProfileData>) => void;
  updateTheme: (data: Partial<ThemeData>) => void;
  setLinks: React.Dispatch<React.SetStateAction<LinkItem[]>>;
  setCollections: React.Dispatch<React.SetStateAction<CollectionItem[]>>;
  setMediaItems: React.Dispatch<React.SetStateAction<MediaGalleryItem[]>>;
  setSocialAccounts: React.Dispatch<React.SetStateAction<SocialAccountItem[]>>;
  setWorkspaces: React.Dispatch<React.SetStateAction<WorkspaceItem[]>>;
  switchWorkspace: (profileId: string | null) => Promise<void>;
  refreshData: () => Promise<void>;
  refreshDashboardData?: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function broadcastRealtimeUpdate(payload: any) {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const bc = new BroadcastChannel("biospace_realtime_sync");
      bc.postMessage(payload);
      bc.close();
    }
  } catch {}

  try {
    localStorage.setItem(
      "biospace_realtime_event",
      JSON.stringify({ ...payload, timestamp: Date.now() })
    );
  } catch {}
}

export function DashboardProvider({
  children,
  initialProfile,
  initialTheme,
  initialLinks,
  initialCollections,
  initialMediaItems = [],
  initialSocialAccounts = [],
  initialWorkspaces = [],
  initialActiveWorkspace = null,
  initialTier = "FREE",
  isAdmin = false,
  userEmail,
  userRole,
  userCreatedAt,
  impersonatedBy = null,
}: {
  children: React.ReactNode;
  initialProfile: ProfileData | null;
  initialTheme: ThemeData | null;
  initialLinks: LinkItem[];
  initialCollections: CollectionItem[];
  initialMediaItems?: MediaGalleryItem[];
  initialSocialAccounts?: SocialAccountItem[];
  initialWorkspaces?: WorkspaceItem[];
  initialActiveWorkspace?: ActiveWorkspaceState | null;
  initialTier?: "FREE" | "PRO";
  isAdmin?: boolean;
  userEmail?: string;
  userRole?: string;
  userCreatedAt?: string;
  impersonatedBy?: { id: string; email: string; name: string | null } | null;
}) {
  const [profile, setProfile] = useState<ProfileData | null>(initialProfile);
  const [theme, setTheme] = useState<ThemeData | null>(initialTheme);
  const [links, setLinks] = useState<LinkItem[]>(initialLinks);
  const [collections, setCollections] = useState<CollectionItem[]>(initialCollections);
  const [mediaItems, setMediaItems] = useState<MediaGalleryItem[]>(initialMediaItems);
  const [socialAccounts, setSocialAccounts] = useState<SocialAccountItem[]>(initialSocialAccounts);
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>(initialWorkspaces);
  const [activeWorkspace] = useState<ActiveWorkspaceState | null>(initialActiveWorkspace);
  const [subscriptionTier, setSubscriptionTier] = useState<"FREE" | "PRO">(initialTier);
  const [isMobilePreviewOpen, setIsMobilePreviewOpenState] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpenState] = useState(false);

  const setIsMobilePreviewOpen = (open: boolean) => {
    setIsMobilePreviewOpenState(open);
    if (open) setIsMobileNavOpenState(false);
  };

  const setIsMobileNavOpen = (open: boolean) => {
    setIsMobileNavOpenState(open);
    if (open) setIsMobilePreviewOpenState(false);
  };
  const [isAdminUser] = useState<boolean>(Boolean(isAdmin));
  const [userEmailVal] = useState<string | undefined>(userEmail);
  const [userRoleVal] = useState<string | undefined>(userRole);
  const [userCreatedAtVal] = useState<string | undefined>(userCreatedAt);
  const [impersonatedByVal] = useState<{ id: string; email: string; name: string | null } | null>(impersonatedBy);

  const updateProfile = (data: Partial<ProfileData>) => {
    setProfile((prev) => {
      const next = prev ? { ...prev, ...data } : (data as ProfileData);
      if (next) {
        broadcastRealtimeUpdate({ type: "PROFILE_UPDATED", profile: next });
      }
      return next;
    });
  };

  const updateTheme = (data: Partial<ThemeData>) => {
    setTheme((prev) => {
      const next = prev ? { ...prev, ...data } : (data as ThemeData);
      if (next) {
        broadcastRealtimeUpdate({ type: "THEME_UPDATED", theme: next });
      }
      return next;
    });
  };

  // Broadcast when links update in state
  useEffect(() => {
    if (typeof window !== "undefined" && links) {
      broadcastRealtimeUpdate({ type: "LINKS_UPDATED", links });
    }
  }, [links]);

  const refreshData = async () => {
    try {
      const res = await fetch("/api/profile");
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setTheme(data.theme);
        setLinks(data.links || []);
        setCollections(data.collections || []);
        if (Array.isArray(data.mediaItems)) {
          setMediaItems(data.mediaItems);
        }
        if (data.subscriptionTier === "PRO" || data.subscriptionTier === "FREE") {
          setSubscriptionTier(data.subscriptionTier);
        }
      }
    } catch (err) {
      console.error("Failed to refresh dashboard data:", err);
    }
  };

  const switchWorkspace = async (profileId: string | null) => {
    const res = await fetch("/api/workspaces/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId }),
    });
    if (res.ok && typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <DashboardContext.Provider
      value={{
        profile,
        theme,
        links,
        collections,
        mediaItems,
        socialAccounts,
        workspaces,
        activeWorkspace,
        subscriptionTier,
        isAdmin: isAdminUser,
        userEmail: userEmailVal,
        userRole: userRoleVal,
        userCreatedAt: userCreatedAtVal,
        impersonatedBy: impersonatedByVal,
        isMobilePreviewOpen,
        setIsMobilePreviewOpen,
        isMobileNavOpen,
        setIsMobileNavOpen,
        updateProfile,
        updateTheme,
        setLinks,
        setCollections,
        setMediaItems,
        setSocialAccounts,
        setWorkspaces,
        switchWorkspace,
        refreshData,
        refreshDashboardData: refreshData,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}

