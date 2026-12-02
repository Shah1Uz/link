import { getAuthenticatedUser, type AuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const STORY_GRADIENTS = [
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
] as const;

export type ViewerAuthResult =
  | { ok: true; user: AuthenticatedUser }
  | {
      ok: false;
      code: "UNAUTHENTICATED" | "INCOMPLETE_REGISTRATION" | "RESTRICTED";
      status: 401 | 403;
      error: string;
    };

/**
 * Only signed-in users who have completed full registration (user + profile with username)
 * are allowed to view, like, or publish 24h Stories.
 */
export async function getFullyRegisteredViewer(): Promise<ViewerAuthResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      status: 401,
      error: "Story'larni ko'rish uchun avval tizimga kiring yoki ro'yxatdan o'ting.",
    };
  }

  if (user.isBanned || user.isSuspended) {
    return {
      ok: false,
      code: "RESTRICTED",
      status: 403,
      error: "Akkauntingiz cheklangan.",
    };
  }

  if (!user.profile?.id || !user.profile?.username) {
    return {
      ok: false,
      code: "INCOMPLETE_REGISTRATION",
      status: 403,
      error:
        "Story ko'rish uchun avval profil va username tanlab ro'yxatdan o'tishni to'liq yakunlang.",
    };
  }

  return { ok: true, user };
}

export interface SerializedStoryViewer {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  viewedAt: string;
  liked: boolean;
  isSelf: boolean;
}

export function serializeStoryRecord(
  story: {
    id: string;
    profileId: string;
    mediaType: string;
    mediaUrl: string | null;
    caption: string | null;
    bgGradient: string | null;
    ctaLabel: string | null;
    ctaUrl: string | null;
    durationSec: number;
    expiresAt: Date;
    createdAt: Date;
    views: Array<{
      viewerUserId: string;
      viewedAt: Date;
      viewer: {
        id: string;
        name: string | null;
        avatar: string | null;
        email: string;
        profile: {
          username: string;
          displayName: string | null;
          avatarUrl: string | null;
        } | null;
      };
    }>;
    likes: Array<{
      userId: string;
    }>;
  },
  currentUserId: string,
  isOwner: boolean
) {
  const likedSet = new Set(story.likes.map((l) => l.userId));
  const viewersList: SerializedStoryViewer[] = story.views.map((v) => {
    const username = v.viewer.profile?.username || v.viewer.email.split("@")[0] || "user";
    return {
      userId: v.viewerUserId,
      username,
      displayName: v.viewer.profile?.displayName || v.viewer.name || username,
      avatarUrl: v.viewer.profile?.avatarUrl || v.viewer.avatar || null,
      viewedAt: v.viewedAt.toISOString(),
      liked: likedSet.has(v.viewerUserId),
      isSelf: v.viewerUserId === currentUserId,
    };
  });

  return {
    id: story.id,
    profileId: story.profileId,
    mediaType: story.mediaType,
    mediaUrl: story.mediaUrl,
    caption: story.caption,
    bgGradient: story.bgGradient || STORY_GRADIENTS[0].css,
    ctaLabel: story.ctaLabel,
    ctaUrl: story.ctaUrl,
    durationSec: story.durationSec || 6,
    expiresAt: story.expiresAt.toISOString(),
    createdAt: story.createdAt.toISOString(),
    viewsCount: story.views.length,
    likesCount: story.likes.length,
    likedByMe: likedSet.has(currentUserId),
    viewedByMe: story.views.some((v) => v.viewerUserId === currentUserId),
    viewers: isOwner ? viewersList : [],
  };
}

export const storyInclude = {
  views: {
    orderBy: { viewedAt: "desc" as const },
    include: {
      viewer: {
        select: {
          id: true,
          name: true,
          avatar: true,
          email: true,
          profile: {
            select: {
              username: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  },
  likes: {
    select: {
      userId: true,
    },
  },
};

export async function fetchSerializedStoryById(
  storyId: string,
  currentUserId: string,
  isOwner: boolean
) {
  const story = await prisma.story.findUnique({
    where: { id: storyId },
    include: storyInclude,
  });
  if (!story) return null;
  return serializeStoryRecord(story, currentUserId, isOwner);
}

export interface ProfileStoryState {
  activeStoriesCount: number;
  hasActiveStories: boolean;
  hasUnseenStories: boolean;
  allStoriesViewed: boolean;
}

/**
 * Returns only aggregate active/viewed Story flags for avatar ring rendering —
 * never exposes Story media URLs, captions, or viewer lists to unauthorized callers.
 */
export async function getProfileStoryStateForViewer(
  profileId: string,
  viewerUserId?: string | null
): Promise<ProfileStoryState> {
  const activeStories = await prisma.story.findMany({
    where: {
      profileId,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      views: viewerUserId
        ? {
            where: { viewerUserId },
            select: { id: true },
            take: 1,
          }
        : false,
    },
  });

  const activeStoriesCount = activeStories.length;
  const hasActiveStories = activeStoriesCount > 0;

  if (!hasActiveStories) {
    return {
      activeStoriesCount: 0,
      hasActiveStories: false,
      hasUnseenStories: false,
      allStoriesViewed: false,
    };
  }

  if (!viewerUserId) {
    return {
      activeStoriesCount,
      hasActiveStories: true,
      hasUnseenStories: true,
      allStoriesViewed: false,
    };
  }

  const hasUnseenStories = activeStories.some((s) => !s.views || s.views.length === 0);
  return {
    activeStoriesCount,
    hasActiveStories: true,
    hasUnseenStories,
    allStoriesViewed: !hasUnseenStories,
  };
}
