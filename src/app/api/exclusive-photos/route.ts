import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile, getAuthenticatedUser } from "@/lib/auth";
import { isValidMediaSourceUrl } from "@/lib/media-gallery";
import { serializeExclusivePhoto } from "@/lib/exclusive-photos";

export const dynamic = "force-dynamic";

const MAX_EXCLUSIVE_PHOTOS = 30;

async function resolveProfile(user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>) {
  const withProfile = await ensureUserProfile(user);
  if (withProfile?.profile) return withProfile.profile;
  return prisma.profile.findUnique({ where: { userId: user.id } });
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await resolveProfile(user);
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const [full, exclusiveSubscribers] = await Promise.all([
      prisma.profile.findUnique({
        where: { id: profile.id },
        select: {
          id: true,
          username: true,
          exclusiveGalleryEnabled: true,
          exclusiveGalleryTitle: true,
          exclusiveGallerySubtitle: true,
          exclusivePhotos: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
        },
      }),
      prisma.subscriber.count({
        where: { profileId: profile.id, source: "exclusive_gallery" },
      }),
    ]);

    if (!full) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    return NextResponse.json({
      settings: {
        enabled: Boolean(full.exclusiveGalleryEnabled),
        title: full.exclusiveGalleryTitle || "unlock exclusive photos",
        subtitle:
          full.exclusiveGallerySubtitle ||
          "Enter your details to be notified about new content on this BioSpace.",
      },
      photos: full.exclusivePhotos.map(serializeExclusivePhoto),
      subscribersCount: exclusiveSubscribers,
    });
  } catch (error: any) {
    console.error("GET /api/exclusive-photos error:", error);
    return NextResponse.json({ error: "Yuklashda xatolik" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await resolveProfile(user);
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const count = await prisma.exclusivePhoto.count({
      where: { profileId: profile.id },
    });
    if (count >= MAX_EXCLUSIVE_PHOTOS) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_EXCLUSIVE_PHOTOS} tagacha exclusive rasm qo'shish mumkin` },
        { status: 400 }
      );
    }

    const body = await req.json();
    const rawUrl = String(body.url || "").trim();
    if (!isValidMediaSourceUrl(rawUrl)) {
      return NextResponse.json({ error: "Yaroqli rasm fayli yoki havolasi kiriting" }, { status: 400 });
    }

    const caption =
      typeof body.caption === "string" && body.caption.trim()
        ? body.caption.trim().slice(0, 140)
        : null;

    const created = await prisma.exclusivePhoto.create({
      data: {
        profileId: profile.id,
        url: rawUrl,
        caption,
        position: count,
      },
    });

    // Auto-enable when creator adds their very first exclusive photo
    if (count === 0) {
      await prisma.profile.update({
        where: { id: profile.id },
        data: { exclusiveGalleryEnabled: true },
      });
    }

    return NextResponse.json({
      photo: serializeExclusivePhoto(created),
      autoEnabled: count === 0,
    });
  } catch (error: any) {
    console.error("POST /api/exclusive-photos error:", error);
    return NextResponse.json({ error: "Rasm qo'shishda xatolik" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await resolveProfile(user);
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await req.json();

    if (Array.isArray(body.orderedIds)) {
      const ids: string[] = body.orderedIds.filter((x: unknown) => typeof x === "string");
      await prisma.$transaction(
        ids.map((id, idx) =>
          prisma.exclusivePhoto.updateMany({
            where: { id, profileId: profile.id },
            data: { position: idx },
          })
        )
      );
    }

    const updateData: Record<string, any> = {};
    if (typeof body.enabled === "boolean") {
      updateData.exclusiveGalleryEnabled = body.enabled;
    }
    if (typeof body.title === "string") {
      updateData.exclusiveGalleryTitle =
        body.title.trim().slice(0, 100) || "unlock exclusive photos";
    }
    if (typeof body.subtitle === "string") {
      updateData.exclusiveGallerySubtitle =
        body.subtitle.trim().slice(0, 220) ||
        "Enter your details to be notified about new content on this BioSpace.";
    }

    let updatedProfile = null;
    if (Object.keys(updateData).length > 0) {
      updatedProfile = await prisma.profile.update({
        where: { id: profile.id },
        data: updateData,
        select: {
          exclusiveGalleryEnabled: true,
          exclusiveGalleryTitle: true,
          exclusiveGallerySubtitle: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      settings: updatedProfile
        ? {
            enabled: Boolean(updatedProfile.exclusiveGalleryEnabled),
            title: updatedProfile.exclusiveGalleryTitle || "unlock exclusive photos",
            subtitle:
              updatedProfile.exclusiveGallerySubtitle ||
              "Enter your details to be notified about new content on this BioSpace.",
          }
        : undefined,
    });
  } catch (error: any) {
    console.error("PUT /api/exclusive-photos error:", error);
    return NextResponse.json({ error: "Sozlamalarni saqlashda xatolik" }, { status: 500 });
  }
}
