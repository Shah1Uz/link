import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { serializeExclusivePhoto } from "@/lib/exclusive-photos";

export const dynamic = "force-dynamic";

const unlockSchema = z.object({
  profileId: z.string().min(1),
  email: z.string().trim().email("Iltimos, to'g'ri elektron manzil (email) kiriting"),
});

function cookieNameFor(profileId: string): string {
  return `bs_excl_${profileId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export async function GET(req: NextRequest) {
  try {
    const profileId = req.nextUrl.searchParams.get("profileId")?.trim();
    if (!profileId) {
      return NextResponse.json({ unlocked: false, photos: [] });
    }

    const cookieKey = cookieNameFor(profileId);
    const hasCookie = req.cookies.get(cookieKey)?.value === "1";

    let isOwner = false;
    if (!hasCookie) {
      const viewer = await getAuthenticatedUser().catch(() => null);
      if (viewer) {
        const ownProfile = await prisma.profile.findUnique({
          where: { id: profileId },
          select: { userId: true },
        });
        isOwner = Boolean(ownProfile && ownProfile.userId === viewer.id);
      }
    }

    if (!hasCookie && !isOwner) {
      return NextResponse.json({ unlocked: false, photos: [] });
    }

    const photos = await prisma.exclusivePhoto.findMany({
      where: { profileId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({
      unlocked: true,
      photos: photos.map(serializeExclusivePhoto),
    });
  } catch (error) {
    console.error("GET /api/exclusive-photos/unlock error:", error);
    return NextResponse.json({ unlocked: false, photos: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "To'g'ri email kiriting" },
        { status: 400 }
      );
    }

    const { profileId, email } = parsed.data;
    const cleanEmail = email.toLowerCase();

    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: {
        id: true,
        username: true,
        isPublished: true,
        exclusiveGalleryEnabled: true,
        exclusivePhotos: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!profile || !profile.exclusiveGalleryEnabled) {
      return NextResponse.json({ error: "Exclusive galereya topilmadi" }, { status: 404 });
    }

    const clientIp = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const userAgent = (req.headers.get("user-agent") || "unknown").slice(0, 255);
    const consentText = `Unlocked exclusive photos on @${profile.username} by subscribing via BioSpace.`;

    // Save visitor email into the creator's Audience / Subscribers list
    const existing = await prisma.subscriber.findUnique({
      where: {
        profileId_email: {
          profileId: profile.id,
          email: cleanEmail,
        },
      },
    });

    if (!existing) {
      await prisma.subscriber.create({
        data: {
          profileId: profile.id,
          email: cleanEmail,
          status: "ACTIVE",
          source: "exclusive_gallery",
          confirmedAt: new Date(),
          consents: {
            create: {
              consentType: "EMAIL_MARKETING",
              consentText,
              source: "exclusive_gallery",
              ipAddress: clientIp,
              userAgent,
            },
          },
        },
      });
    } else if (existing.status !== "ACTIVE") {
      await prisma.subscriber.update({
        where: { id: existing.id },
        data: {
          status: "ACTIVE",
          confirmedAt: new Date(),
          unsubscribedAt: null,
        },
      });
    }

    const photos = profile.exclusivePhotos.map(serializeExclusivePhoto);

    const response = NextResponse.json({
      success: true,
      unlocked: true,
      photos,
    });

    response.cookies.set(cookieNameFor(profile.id), "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return response;
  } catch (error: any) {
    console.error("POST /api/exclusive-photos/unlock error:", error);
    return NextResponse.json(
      { error: error?.message || "Ochishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
