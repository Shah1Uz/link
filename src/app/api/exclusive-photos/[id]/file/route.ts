import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const photo = await prisma.exclusivePhoto.findUnique({
      where: { id },
      select: { id: true, url: true },
    });

    if (!photo || !photo.url) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!photo.url.startsWith("data:")) {
      return NextResponse.redirect(new URL(photo.url, req.url), 302);
    }

    const commaIdx = photo.url.indexOf(",");
    if (commaIdx === -1) {
      return NextResponse.json({ error: "Invalid image data" }, { status: 400 });
    }

    const header = photo.url.slice(5, commaIdx);
    const isBase64 = header.endsWith(";base64");
    const mimeType = (isBase64 ? header.slice(0, -7) : header) || "image/webp";
    const dataPart = photo.url.slice(commaIdx + 1);
    const buffer = isBase64
      ? Buffer.from(dataPart, "base64")
      : Buffer.from(decodeURIComponent(dataPart), "utf-8");

    const etag = `"excl-${photo.id}-${buffer.length}"`;
    if (req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(buffer.length),
        ETag: etag,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("GET /api/exclusive-photos/[id]/file error:", error);
    return NextResponse.json({ error: "Failed to load image" }, { status: 500 });
  }
}
