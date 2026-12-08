import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  detectPlatformFromUrl,
  formatUrlForHref,
  isValidSecureUrl,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const createSocialSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  url: z.string().trim().min(1).max(500),
  username: z.string().trim().max(100).optional(),
});

const updateSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  position: z.enum(["top", "bottom"]).optional(),
  orderedIds: z.array(z.string().min(1)).max(30).optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        socialIconsEnabled: true,
        socialIconsPosition: true,
        socialAccounts: {
          orderBy: [{ position: "asc" }, { connectedAt: "asc" }],
        },
      },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    return NextResponse.json({
      enabled: profile.socialIconsEnabled !== false,
      position: profile.socialIconsPosition === "bottom" ? "bottom" : "top",
      socialAccounts: profile.socialAccounts,
    });
  } catch (error) {
    console.error("Social icons GET error:", error);
    return NextResponse.json({ error: "Failed to load social icons" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, _count: { select: { socialAccounts: true } } },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    if (profile._count.socialAccounts >= 20) {
      return NextResponse.json(
        { error: "Maximum 20 social icons allowed" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createSocialSchema.parse(body);

    const formattedUrl = formatUrlForHref(parsed.url, parsed.platform);
    if (!isValidSecureUrl(formattedUrl)) {
      return NextResponse.json(
        { error: "Please enter a valid link or handle" },
        { status: 400 }
      );
    }

    const resolvedPlatform =
      parsed.platform.toLowerCase() === "auto"
        ? detectPlatformFromUrl(formattedUrl)
        : parsed.platform.toLowerCase();

    const created = await prisma.socialAccount.create({
      data: {
        profileId: profile.id,
        platform: resolvedPlatform,
        username: parsed.username || parsed.url.replace(/^https?:\/\//i, "").slice(0, 60),
        profileUrl: formattedUrl,
        position: profile._count.socialAccounts,
        isEnabled: true,
      },
    });

    return NextResponse.json({ socialAccount: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to add social icon" },
      { status: 400 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const body = await request.json();
    const parsed = updateSettingsSchema.parse(body);

    await prisma.$transaction(async (tx) => {
      if (parsed.enabled !== undefined || parsed.position !== undefined) {
        await tx.profile.update({
          where: { id: profile.id },
          data: {
            ...(parsed.enabled !== undefined ? { socialIconsEnabled: parsed.enabled } : {}),
            ...(parsed.position !== undefined ? { socialIconsPosition: parsed.position } : {}),
          },
        });
      }

      if (parsed.orderedIds && parsed.orderedIds.length > 0) {
        await Promise.all(
          parsed.orderedIds.map((id, idx) =>
            tx.socialAccount.updateMany({
              where: { id, profileId: profile.id },
              data: { position: idx },
            })
          )
        );
      }
    });

    const updated = await prisma.profile.findUnique({
      where: { id: profile.id },
      select: {
        socialIconsEnabled: true,
        socialIconsPosition: true,
        socialAccounts: { orderBy: [{ position: "asc" }, { connectedAt: "asc" }] },
      },
    });

    return NextResponse.json({
      success: true,
      enabled: updated?.socialIconsEnabled !== false,
      position: updated?.socialIconsPosition === "bottom" ? "bottom" : "top",
      socialAccounts: updated?.socialAccounts || [],
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update social icons" },
      { status: 400 }
    );
  }
}
