import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildUrlWithUtm, normalizeShortSlug } from "@/lib/short-links";
import { isValidSecureUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const cleanSlug = normalizeShortSlug(slug);
    if (!cleanSlug) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    const record = await prisma.shortLink.findUnique({
      where: { slug: cleanSlug },
      select: {
        id: true,
        targetUrl: true,
        utmSource: true,
        utmMedium: true,
        utmCampaign: true,
        isEnabled: true,
      },
    });

    if (!record || !record.isEnabled) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    const destination = buildUrlWithUtm(record.targetUrl, {
      utmSource: record.utmSource,
      utmMedium: record.utmMedium,
      utmCampaign: record.utmCampaign,
    });

    if (!isValidSecureUrl(destination)) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    // Increment click counter non-blocking-safe
    await prisma.shortLink
      .update({
        where: { id: record.id },
        data: {
          clicksCount: { increment: 1 },
          lastClickAt: new Date(),
        },
      })
      .catch(() => {});

    return NextResponse.redirect(destination, { status: 307 });
  } catch (error) {
    console.error("Short link redirect error:", error);
    return NextResponse.redirect(new URL("/", request.url));
  }
}
