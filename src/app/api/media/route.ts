import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile, getAuthenticatedUser } from "@/lib/auth";
import {
  detectMediaType,
  isValidMediaSourceUrl,
  sanitizeMediaAspect,
  sanitizeMediaInterval,
  sanitizeMediaLayout,
  sanitizeMediaRadius,
  sanitizeOptionalLinkUrl,
  serializePublicMediaItem,
} from "@/lib/media-gallery";

export const dynamic = "force-dynamic";

const MAX_MEDIA_ITEMS = 24;

async function resolveUserProfile(user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>) {
  const userWithProfile = await ensureUserProfile(user);
  if (userWithProfile?.profile) {
    return userWithProfile.profile;
  }
  return prisma.profile.findUnique({ where: { userId: user.id } });
}

export async function GET(req: NextRequest) {
  try {
    const usernameParam = req.nextUrl?.searchParams?.get("username")?.trim().toLowerCase();

    if (usernameParam) {
      const profile = await prisma.profile.findUnique({
        where: { username: usernameParam },
        select: {
          id: true,
          mediaGalleryEnabled: true,
          mediaGalleryTitle: true,
          mediaGalleryLayout: true,
          mediaGalleryRadius: true,
          mediaGalleryAspect: true,
          mediaGalleryAutoplay: true,
          mediaGalleryInterval: true,
          mediaItems: {
            where: { isEnabled: true },
            orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          },
        },
      });
      if (!profile) {
        return NextResponse.json({ error: "Profile not found" }, { status: 404 });
      }
      return NextResponse.json({
        settings: {
          mediaGalleryEnabled: profile.mediaGalleryEnabled,
          mediaGalleryTitle: profile.mediaGalleryTitle || "Media",
          mediaGalleryLayout: sanitizeMediaLayout(profile.mediaGalleryLayout),
          mediaGalleryRadius: sanitizeMediaRadius(profile.mediaGalleryRadius),
          mediaGalleryAspect: sanitizeMediaAspect(profile.mediaGalleryAspect),
          mediaGalleryAutoplay: profile.mediaGalleryAutoplay !== false,
          mediaGalleryInterval: sanitizeMediaInterval(profile.mediaGalleryInterval),
        },
        items: profile.mediaItems.map(serializePublicMediaItem),
      });
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const full = await prisma.profile.findUnique({
      where: { id: profile.id },
      select: {
        id: true,
        username: true,
        mediaGalleryEnabled: true,
        mediaGalleryTitle: true,
        mediaGalleryLayout: true,
        mediaGalleryRadius: true,
        mediaGalleryAspect: true,
        mediaGalleryAutoplay: true,
        mediaGalleryInterval: true,
        mediaItems: {
          orderBy: [{ position: "asc" }, { createdAt: "desc" }],
        },
      },
    });

    if (!full) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      settings: {
        mediaGalleryEnabled: full.mediaGalleryEnabled,
        mediaGalleryTitle: full.mediaGalleryTitle || "Media",
        mediaGalleryLayout: sanitizeMediaLayout(full.mediaGalleryLayout),
        mediaGalleryRadius: sanitizeMediaRadius(full.mediaGalleryRadius),
        mediaGalleryAspect: sanitizeMediaAspect(full.mediaGalleryAspect),
        mediaGalleryAutoplay: full.mediaGalleryAutoplay !== false,
        mediaGalleryInterval: sanitizeMediaInterval(full.mediaGalleryInterval),
      },
      items: full.mediaItems.map(serializePublicMediaItem),
    });
  } catch (error: any) {
    console.error("GET /api/media error:", error);
    return NextResponse.json(
      { error: error?.message || "Media galereyani yuklab bo'lmadi" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const count = await prisma.mediaItem.count({
      where: { profileId: profile.id },
    });
    if (count >= MAX_MEDIA_ITEMS) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_MEDIA_ITEMS} tagacha rasm yoki video qo'shish mumkin` },
        { status: 400 }
      );
    }

    const body = await req.json();
    const rawUrl = String(body.url || "").trim();
    if (!isValidMediaSourceUrl(rawUrl)) {
      return NextResponse.json(
        { error: "Yaroqli rasm yoki video havolasi/fayli kiriting" },
        { status: 400 }
      );
    }

    const mediaType = detectMediaType(rawUrl, body.type);
    const caption =
      typeof body.caption === "string" && body.caption.trim()
        ? body.caption.trim().slice(0, 140)
        : null;
    const linkUrl = sanitizeOptionalLinkUrl(body.linkUrl);
    const posterUrl =
      typeof body.posterUrl === "string" && isValidMediaSourceUrl(body.posterUrl)
        ? body.posterUrl.trim()
        : null;
    const aspectRatio =
      typeof body.aspectRatio === "string" &&
      ["auto", "square", "portrait", "landscape"].includes(body.aspectRatio)
        ? body.aspectRatio
        : "auto";

    const maxPos = await prisma.mediaItem.aggregate({
      where: { profileId: profile.id },
      _max: { position: true },
    });
    const nextPosition = (maxPos._max.position ?? -1) + 1;

    const item = await prisma.mediaItem.create({
      data: {
        profileId: profile.id,
        type: mediaType,
        url: rawUrl,
        posterUrl,
        caption,
        linkUrl,
        aspectRatio,
        isEnabled: body.isEnabled !== false,
        position: nextPosition,
      },
    });

    // Automatically ensure gallery is enabled when user adds their first media item
    if (count === 0) {
      await prisma.profile.update({
        where: { id: profile.id },
        data: { mediaGalleryEnabled: true },
      });
    }

    return NextResponse.json({ item: serializePublicMediaItem(item) }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/media error:", error);
    return NextResponse.json(
      { error: error?.message || "Media qo'shishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const action = String(body.action || "settings");

    if (action === "reorder") {
      const orderedIds = Array.isArray(body.orderedIds)
        ? body.orderedIds.filter((id: unknown): id is string => typeof id === "string")
        : [];
      if (orderedIds.length === 0) {
        return NextResponse.json({ error: "Tartib ro'yxati bo'sh" }, { status: 400 });
      }

      const existing = await prisma.mediaItem.findMany({
        where: { profileId: profile.id, id: { in: orderedIds } },
        select: { id: true },
      });
      const ownedSet = new Set(existing.map((e) => e.id));
      const validIds = orderedIds.filter((id: string) => ownedSet.has(id));

      await prisma.$transaction(
        validIds.map((id: string, index: number) =>
          prisma.mediaItem.update({
            where: { id },
            data: { position: index },
          })
        )
      );

      const items = await prisma.mediaItem.findMany({
        where: { profileId: profile.id },
        orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      });
      return NextResponse.json({ success: true, items: items.map(serializePublicMediaItem) });
    }

    if (action === "update_item") {
      const id = String(body.id || "");
      const existing = await prisma.mediaItem.findFirst({
        where: { id, profileId: profile.id },
      });
      if (!existing) {
        return NextResponse.json({ error: "Media topilmadi" }, { status: 404 });
      }

      const updateData: Record<string, unknown> = {};
      if (typeof body.caption === "string") {
        updateData.caption = body.caption.trim().slice(0, 140) || null;
      }
      if (body.linkUrl !== undefined) {
        updateData.linkUrl = sanitizeOptionalLinkUrl(body.linkUrl);
      }
      if (typeof body.isEnabled === "boolean") {
        updateData.isEnabled = body.isEnabled;
      }
      if (
        typeof body.aspectRatio === "string" &&
        ["auto", "square", "portrait", "landscape"].includes(body.aspectRatio)
      ) {
        updateData.aspectRatio = body.aspectRatio;
      }

      const item = await prisma.mediaItem.update({
        where: { id: existing.id },
        data: updateData,
      });
      return NextResponse.json({ success: true, item: serializePublicMediaItem(item) });
    }

    // Default: update gallery display settings
    const data: Record<string, unknown> = {};
    if (typeof body.mediaGalleryEnabled === "boolean") {
      data.mediaGalleryEnabled = body.mediaGalleryEnabled;
    }
    if (typeof body.mediaGalleryTitle === "string") {
      data.mediaGalleryTitle = body.mediaGalleryTitle.trim().slice(0, 50);
    }
    if (typeof body.mediaGalleryLayout === "string") {
      data.mediaGalleryLayout = sanitizeMediaLayout(body.mediaGalleryLayout);
    }
    if (typeof body.mediaGalleryRadius === "string") {
      data.mediaGalleryRadius = sanitizeMediaRadius(body.mediaGalleryRadius);
    }
    if (typeof body.mediaGalleryAspect === "string") {
      data.mediaGalleryAspect = sanitizeMediaAspect(body.mediaGalleryAspect);
    }
    if (typeof body.mediaGalleryAutoplay === "boolean") {
      data.mediaGalleryAutoplay = body.mediaGalleryAutoplay;
    }
    if (body.mediaGalleryInterval !== undefined) {
      data.mediaGalleryInterval = sanitizeMediaInterval(body.mediaGalleryInterval);
    }

    const updated = await prisma.profile.update({
      where: { id: profile.id },
      data,
      select: {
        mediaGalleryEnabled: true,
        mediaGalleryTitle: true,
        mediaGalleryLayout: true,
        mediaGalleryRadius: true,
        mediaGalleryAspect: true,
        mediaGalleryAutoplay: true,
        mediaGalleryInterval: true,
      },
    });

    return NextResponse.json({
      success: true,
      settings: {
        mediaGalleryEnabled: updated.mediaGalleryEnabled,
        mediaGalleryTitle: updated.mediaGalleryTitle || "Media",
        mediaGalleryLayout: sanitizeMediaLayout(updated.mediaGalleryLayout),
        mediaGalleryRadius: sanitizeMediaRadius(updated.mediaGalleryRadius),
        mediaGalleryAspect: sanitizeMediaAspect(updated.mediaGalleryAspect),
        mediaGalleryAutoplay: updated.mediaGalleryAutoplay !== false,
        mediaGalleryInterval: sanitizeMediaInterval(updated.mediaGalleryInterval),
      },
    });
  } catch (error: any) {
    console.error("PUT /api/media error:", error);
    return NextResponse.json(
      { error: error?.message || "Media sozlamalarini saqlab bo'lmadi" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await resolveUserProfile(user);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const id = req.nextUrl?.searchParams?.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Media ID ko'rsatilmadi" }, { status: 400 });
    }

    const deleted = await prisma.mediaItem.deleteMany({
      where: { id, profileId: profile.id },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "Media topilmadi" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/media error:", error);
    return NextResponse.json(
      { error: error?.message || "Mediani o'chirib bo'lmadi" },
      { status: 500 }
    );
  }
}
