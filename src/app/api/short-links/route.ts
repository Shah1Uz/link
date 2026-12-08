import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { isValidSecureUrl } from "@/lib/utils";
import {
  SHORT_SLUG_RE,
  generateShortSlug,
  normalizeShortSlug,
  normalizeTargetUrl,
} from "@/lib/short-links";

export const dynamic = "force-dynamic";

const createShortLinkSchema = z.object({
  title: z.string().trim().max(100).optional(),
  targetUrl: z.string().trim().min(1).max(1500),
  slug: z.string().trim().max(40).optional(),
  utmSource: z.string().trim().max(60).optional(),
  utmMedium: z.string().trim().max(60).optional(),
  utmCampaign: z.string().trim().max(80).optional(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const shortLinks = await prisma.shortLink.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ shortLinks });
  } catch (error) {
    console.error("Short links GET error:", error);
    return NextResponse.json({ error: "Failed to load short links" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      select: { id: true, _count: { select: { shortLinks: true } } },
    });
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    if (profile._count.shortLinks >= 100) {
      return NextResponse.json(
        { error: "Maximum 100 short links reached" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createShortLinkSchema.parse(body);

    const targetUrl = normalizeTargetUrl(parsed.targetUrl);
    if (!isValidSecureUrl(targetUrl)) {
      return NextResponse.json(
        { error: "Please enter a valid http:// or https:// destination URL" },
        { status: 400 }
      );
    }

    let slug = normalizeShortSlug(parsed.slug);
    if (slug) {
      if (!SHORT_SLUG_RE.test(slug)) {
        return NextResponse.json(
          { error: "Slug must be 2–40 lowercase letters, numbers, - or _" },
          { status: 400 }
        );
      }
      const taken = await prisma.shortLink.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (taken) {
        return NextResponse.json(
          { error: `Short link "/s/${slug}" is already taken` },
          { status: 409 }
        );
      }
    } else {
      // Generate guaranteed-unique 6-char slug
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateShortSlug(6);
        const exists = await prisma.shortLink.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        if (!exists) {
          slug = candidate;
          break;
        }
      }
      if (!slug) slug = `${generateShortSlug(5)}${Date.now().toString(36).slice(-3)}`;
    }

    const created = await prisma.shortLink.create({
      data: {
        profileId: profile.id,
        slug,
        title: parsed.title || null,
        targetUrl,
        utmSource: parsed.utmSource || null,
        utmMedium: parsed.utmMedium || null,
        utmCampaign: parsed.utmCampaign || null,
      },
    });

    return NextResponse.json({ shortLink: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to create short link" },
      { status: 400 }
    );
  }
}
