import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  GA4_MEASUREMENT_ID_RE,
  META_PIXEL_ID_RE,
  TIKTOK_PIXEL_ID_RE,
} from "@/lib/short-links";

export const dynamic = "force-dynamic";

const updateSeoPixelsSchema = z.object({
  metaPixelId: z.string().trim().max(30).nullable().optional(),
  tiktokPixelId: z.string().trim().max(35).nullable().optional(),
  googleAnalyticsId: z.string().trim().max(30).nullable().optional(),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  seoDescription: z.string().trim().max(180).nullable().optional(),
  seoImageUrl: z.string().max(500_000).nullable().optional(),
  seoNoIndex: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: {
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        metaPixelId: true,
        tiktokPixelId: true,
        googleAnalyticsId: true,
        seoTitle: true,
        seoDescription: true,
        seoImageUrl: true,
        seoNoIndex: true,
      },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    return NextResponse.json({ settings: profile });
  } catch (error) {
    console.error("SEO/Pixels GET error:", error);
    return NextResponse.json({ error: "Failed to load SEO & Pixel settings" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = updateSeoPixelsSchema.parse(body);

    const data: Record<string, any> = {};

    if (parsed.metaPixelId !== undefined) {
      const val = (parsed.metaPixelId || "").trim();
      if (val && !META_PIXEL_ID_RE.test(val)) {
        return NextResponse.json(
          { error: "Meta Pixel ID faqat raqamlardan iborat bo'lishi kerak (masalan: 123456789012345)" },
          { status: 400 }
        );
      }
      data.metaPixelId = val || null;
    }

    if (parsed.googleAnalyticsId !== undefined) {
      const val = (parsed.googleAnalyticsId || "").trim().toUpperCase();
      if (val && !GA4_MEASUREMENT_ID_RE.test(val)) {
        return NextResponse.json(
          { error: "Google Analytics ID G-XXXXXXXXXX formatida bo'lishi kerak" },
          { status: 400 }
        );
      }
      data.googleAnalyticsId = val || null;
    }

    if (parsed.tiktokPixelId !== undefined) {
      const val = (parsed.tiktokPixelId || "").trim().toUpperCase();
      if (val && !TIKTOK_PIXEL_ID_RE.test(val)) {
        return NextResponse.json(
          { error: "TikTok Pixel ID faqat harf va raqamlardan iborat bo'lishi kerak" },
          { status: 400 }
        );
      }
      data.tiktokPixelId = val || null;
    }

    if (parsed.seoTitle !== undefined) data.seoTitle = parsed.seoTitle || null;
    if (parsed.seoDescription !== undefined) {
      data.seoDescription = parsed.seoDescription || null;
    }
    if (parsed.seoImageUrl !== undefined) data.seoImageUrl = parsed.seoImageUrl || null;
    if (parsed.seoNoIndex !== undefined) data.seoNoIndex = parsed.seoNoIndex;

    const updated = await prisma.profile.update({
      where: { userId: user.id },
      data,
      select: {
        metaPixelId: true,
        tiktokPixelId: true,
        googleAnalyticsId: true,
        seoTitle: true,
        seoDescription: true,
        seoImageUrl: true,
        seoNoIndex: true,
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to save SEO & Pixel settings" },
      { status: 400 }
    );
  }
}
