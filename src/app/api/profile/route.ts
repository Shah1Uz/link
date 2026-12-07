import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validations";
import { isPremiumTier, isVideoMediaUrl, sanitizePublicLinks } from "@/lib/utils";
import { checkUsernameMarketplaceStatus } from "@/lib/premium-usernames";
import { getProfileStoryStateForViewer } from "@/lib/stories";
import { serializePublicMediaItem } from "@/lib/media-gallery";
import { canUseBadgeEmoji, normalizeBadgeEmoji } from "@/lib/badge-emoji";

export async function GET(req: NextRequest) {
  try {
    const searchUsername = req.nextUrl?.searchParams?.get("username");
    let profile: any = null;
    let viewerUserId: string | null = null;

    if (searchUsername) {
      const viewer = await getAuthenticatedUser().catch(() => null);
      viewerUserId = viewer?.id ?? null;
      const cleanSearch = searchUsername.toLowerCase();
      const profileInclude = {
        user: { select: { subscriptionTier: true } },
        theme: true,
        links: {
          where: { isEnabled: true },
          orderBy: [{ isPinned: "desc" as const }, { position: "asc" as const }],
        },
        collections: {
          orderBy: { position: "asc" as const },
        },
        mediaItems: {
          where: { isEnabled: true },
          orderBy: [{ position: "asc" as const }, { createdAt: "desc" as const }],
        },
      };
      profile = await prisma.profile.findUnique({
        where: { username: cleanSearch },
        include: profileInclude,
      });
      if (!profile) {
        const alias = await prisma.userHandle.findUnique({
          where: { username: cleanSearch },
          select: { userId: true, isAttached: true },
        });
        if (alias?.isAttached) {
          profile = await prisma.profile.findUnique({
            where: { userId: alias.userId },
            include: profileInclude,
          });
        }
      }
      if (!profile) {
        return NextResponse.json({ error: "Profile not found" }, { status: 404 });
      }
    } else {
      const user = await getAuthenticatedUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      viewerUserId = user.id;

      profile = await prisma.profile.findUnique({
        where: { userId: user.id },
        include: {
          user: { select: { subscriptionTier: true } },
          theme: true,
          links: {
            orderBy: [{ isPinned: "desc" }, { position: "asc" }],
          },
          collections: {
            orderBy: { position: "asc" },
          },
          mediaItems: {
            orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          },
        },
      });
    }

    if (profile) {
      const storyState = await getProfileStoryStateForViewer(profile.id, viewerUserId);
      const effectiveVerified = Boolean(
        profile.verified && isPremiumTier(profile.user?.subscriptionTier)
      );
      const effectiveBadgeEmoji = canUseBadgeEmoji({
        subscriptionTier: profile.user?.subscriptionTier,
        verified: effectiveVerified,
        vipBadge: profile.vipBadge,
      })
        ? profile.badgeEmoji || null
        : null;

      if (searchUsername) {
        const safeLinks = sanitizePublicLinks(profile.links || []);
        profile = {
          ...profile,
          links: safeLinks,
          ...storyState,
          verified: effectiveVerified,
          badgeEmoji: effectiveBadgeEmoji,
        };
      } else {
        profile = {
          ...profile,
          ...storyState,
          verified: effectiveVerified,
          badgeEmoji: effectiveBadgeEmoji,
        };
      }
    }

    const rawTheme: any = profile?.theme;
    const theme = rawTheme
      ? {
          ...rawTheme,
          heroBlur: rawTheme.heroBlur || "16px",
          heroFade: rawTheme.heroFade || "high",
          heroDarken: rawTheme.heroDarken || "balanced",
          stickersEnabled: Boolean(rawTheme.stickersEnabled),
          stickerId: rawTheme.stickerId || "big_sale",
          stickerUrl: rawTheme.stickerUrl ?? null,
          stickerText: rawTheme.stickerText || "BIG SALE",
          stickerPosition: rawTheme.stickerPosition || "top-right",
          stickerAnimation: rawTheme.stickerAnimation || "float",
          stickerSize: rawTheme.stickerSize || "medium",
          stickerRotation: rawTheme.stickerRotation || "-6deg",
          stickerLink: rawTheme.stickerLink ?? null,
          stickerPosX:
            rawTheme.stickerPosX !== null && rawTheme.stickerPosX !== undefined
              ? Number(rawTheme.stickerPosX)
              : 85,
          stickerPosY:
            rawTheme.stickerPosY !== null && rawTheme.stickerPosY !== undefined
              ? Number(rawTheme.stickerPosY)
              : 12,
          wallpaperEffect: rawTheme.wallpaperEffect || "blur",
          wallpaperTint:
            rawTheme.wallpaperTint !== null && rawTheme.wallpaperTint !== undefined
              ? Number(rawTheme.wallpaperTint)
              : 20,
          wallpaperNoise: Boolean(rawTheme.wallpaperNoise),
          gradientStyle: rawTheme.gradientStyle || "custom",
          gradientColor: rawTheme.gradientColor || "#778a00",
          gradientDirection: rawTheme.gradientDirection || "radial",
        }
      : null;

    return NextResponse.json({
      profile,
      theme,
      links: profile?.links || [],
      collections: profile?.collections || [],
      mediaItems: (profile?.mediaItems || []).map(serializePublicMediaItem),
      subscriptionTier: !searchUsername ? profile?.user?.subscriptionTier || "FREE" : undefined,
    });
  } catch (error) {
    console.error("Fetch profile error:", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validated = profileUpdateSchema.parse(body);

    if (validated.verified === true && !isPremiumTier(user.subscriptionTier)) {
      return NextResponse.json({ error: "Verified badge is available on the PRO plan" }, { status: 403 });
    }

    if (validated.badgeEmoji !== undefined) {
      const normalizedEmoji = normalizeBadgeEmoji(validated.badgeEmoji);
      if (normalizedEmoji) {
        const existingProfile = await prisma.profile.findUnique({
          where: { userId: user.id },
          select: { verified: true, vipBadge: true },
        });
        const eligible = canUseBadgeEmoji({
          subscriptionTier: user.subscriptionTier,
          verified: validated.verified ?? existingProfile?.verified,
          vipBadge: existingProfile?.vipBadge,
        });
        if (!eligible) {
          return NextResponse.json(
            {
              error: "Emoji status faqat PRO yoki Verified foydalanuvchilar uchun!",
              requiresPro: true,
            },
            { status: 403 }
          );
        }
      }
      validated.badgeEmoji = normalizedEmoji;
    }

    if (
      validated.bannerUrl &&
      isVideoMediaUrl(validated.bannerUrl) &&
      !isPremiumTier(user.subscriptionTier)
    ) {
      return NextResponse.json(
        {
          error: "Bannerga video o'rnatish faqat PRO foydalanuvchilar uchun!",
          requiresPro: true,
        },
        { status: 403 }
      );
    }

    if (validated.username) {
      const cleanUsername = validated.username.trim().toLowerCase();
      const status = await checkUsernameMarketplaceStatus(cleanUsername, user.id);

      if (!status.available) {
        return NextResponse.json({ error: status.message || "Username is unavailable" }, { status: 400 });
      }
      if (status.isPremium && !status.ownedByUser && !status.isCurrent) {
        return NextResponse.json(
          {
            error: `"@${cleanUsername}" — noyob pullik username ($${status.price}). Uni biriktirish uchun avval xarid qiling.`,
            isPremium: true,
            price: status.price,
            priceUzs: status.priceUzs,
            tier: status.tier,
          },
          { status: 402 }
        );
      }

      validated.username = cleanUsername;
    }

    const profile = await prisma.profile.update({
      where: { userId: user.id },
      data: validated,
    });

    return NextResponse.json({ profile });
  } catch (error: any) {
    console.error("Update profile error:", error);
    return NextResponse.json({ error: error.message || "Failed to update profile" }, { status: 400 });
  }
}

export async function DELETE() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Cascade delete profile and user data
    await prisma.profile.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({ success: true, message: "Profile deleted" });
  } catch (error: any) {
    console.error("Delete profile error:", error);
    return NextResponse.json({ error: "Failed to delete profile" }, { status: 500 });
  }
}

