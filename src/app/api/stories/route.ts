import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { storyCreateSchema } from "@/lib/validations";
import { formatUrlForHref, isPremiumTier } from "@/lib/utils";
import { canUseBadgeEmoji } from "@/lib/badge-emoji";
import {
  getFullyRegisteredViewer,
  serializeStoryRecord,
  storyInclude,
  STORY_GRADIENTS,
} from "@/lib/stories";

export async function GET(request: NextRequest) {
  try {
    const authResult = await getFullyRegisteredViewer();
    if (!authResult.ok) {
      return NextResponse.json(
        { error: authResult.error, code: authResult.code },
        { status: authResult.status }
      );
    }

    const viewer = authResult.user;
    const { searchParams } = new URL(request.url);
    const targetProfileId = searchParams.get("profileId")?.trim();
    const now = new Date();

    if (targetProfileId) {
      const targetProfile = await prisma.profile.findUnique({
        where: { id: targetProfileId },
        select: {
          id: true,
          userId: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          verified: true,
          vipBadge: true,
          badgeEmoji: true,
          isPublished: true,
          user: { select: { subscriptionTier: true } },
        },
      });

      const isOwner = Boolean(targetProfile && targetProfile.userId === viewer.id);
      if (!targetProfile || (!targetProfile.isPublished && !isOwner)) {
        return NextResponse.json({ error: "Profil topilmadi" }, { status: 404 });
      }

      const activeStories = await prisma.story.findMany({
        where: {
          profileId: targetProfile.id,
          expiresAt: { gt: now },
        },
        orderBy: { createdAt: "asc" },
        include: storyInclude,
      });

      return NextResponse.json({
        isOwner,
        viewerAccount: {
          userId: viewer.id,
          username: viewer.profile?.username || "user",
          displayName: viewer.profile?.displayName || viewer.name || viewer.profile?.username,
          avatarUrl: viewer.profile?.avatarUrl || viewer.avatar || null,
        },
        profile: {
          id: targetProfile.id,
          username: targetProfile.username,
          displayName: targetProfile.displayName || targetProfile.username,
          avatarUrl: targetProfile.avatarUrl,
          verified: Boolean(
            targetProfile.verified && isPremiumTier(targetProfile.user?.subscriptionTier)
          ),
          vipBadge: Boolean(targetProfile.vipBadge),
          badgeEmoji: canUseBadgeEmoji({
            subscriptionTier: targetProfile.user?.subscriptionTier,
            verified: Boolean(
              targetProfile.verified && isPremiumTier(targetProfile.user?.subscriptionTier)
            ),
            vipBadge: targetProfile.vipBadge,
          })
            ? targetProfile.badgeEmoji || null
            : null,
        },
        stories: activeStories.map((s) => serializeStoryRecord(s, viewer.id, isOwner)),
      });
    }

    // Creator Dashboard view: active + recent stories owned by the current user
    const ownProfileId = viewer.profile!.id;
    const stories = await prisma.story.findMany({
      where: { profileId: ownProfileId },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: storyInclude,
    });

    const active = stories
      .filter((s) => s.expiresAt > now)
      .map((s) => serializeStoryRecord(s, viewer.id, true));
    const expired = stories
      .filter((s) => s.expiresAt <= now)
      .slice(0, 10)
      .map((s) => serializeStoryRecord(s, viewer.id, true));

    return NextResponse.json({
      isOwner: true,
      activeStories: active,
      expiredStories: expired,
    });
  } catch (error) {
    console.error("Fetch stories error:", error);
    return NextResponse.json({ error: "Story'larni yuklashda xatolik" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await getFullyRegisteredViewer();
    if (!authResult.ok) {
      return NextResponse.json(
        { error: authResult.error, code: authResult.code },
        { status: authResult.status }
      );
    }

    const user = authResult.user;
    const body = await request.json();
    const validated = storyCreateSchema.parse(body);

    if ((validated.mediaType === "VIDEO" || validated.mediaType === "IMAGE") && !validated.mediaUrl?.trim()) {
      return NextResponse.json(
        {
          error:
            validated.mediaType === "VIDEO"
              ? "Video fayl yoki video havola yuklang"
              : "Rasm fayl yoki rasm havola yuklang",
        },
        { status: 400 }
      );
    }

    if (validated.mediaType === "TEXT" && !validated.caption?.trim()) {
      return NextResponse.json(
        { error: "E'lon matnini kiriting" },
        { status: 400 }
      );
    }

    const cleanCtaUrl = validated.ctaUrl?.trim()
      ? formatUrlForHref(validated.ctaUrl.trim())
      : null;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const created = await prisma.story.create({
      data: {
        profileId: user.profile!.id,
        mediaType: validated.mediaType,
        mediaUrl: validated.mediaType === "TEXT" ? null : validated.mediaUrl?.trim() || null,
        caption: validated.caption?.trim() || null,
        bgGradient: validated.bgGradient || STORY_GRADIENTS[0].css,
        ctaLabel: validated.ctaLabel?.trim() || null,
        ctaUrl: cleanCtaUrl,
        durationSec: validated.durationSec ?? 6,
        expiresAt,
      },
      include: storyInclude,
    });

    return NextResponse.json(
      {
        story: serializeStoryRecord(created, user.id, true),
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create story error:", error);
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues.map((i) => i.message).join(". ") },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: error.message || "Story yaratishda xatolik" },
      { status: 400 }
    );
  }
}
