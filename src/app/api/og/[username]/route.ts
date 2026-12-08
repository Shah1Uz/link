import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DATA_IMAGE_RE = /^data:(image\/(?:webp|png|jpeg|jpg|gif));base64,(.+)$/i;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const clean = (username || "").trim().toLowerCase();
    const profile = await prisma.profile.findUnique({
      where: { username: clean },
      select: { seoImageUrl: true, isPublished: true },
    });

    if (!profile || !profile.isPublished || !profile.seoImageUrl) {
      return new NextResponse("Not found", { status: 404 });
    }

    const match = DATA_IMAGE_RE.exec(profile.seoImageUrl);
    if (match) {
      const mime = match[1].toLowerCase();
      const buffer = Buffer.from(match[2], "base64");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        },
      });
    }

    if (/^https?:\/\//i.test(profile.seoImageUrl)) {
      return NextResponse.redirect(profile.seoImageUrl, { status: 307 });
    }

    return new NextResponse("Not found", { status: 404 });
  } catch {
    return new NextResponse("Error", { status: 500 });
  }
}
