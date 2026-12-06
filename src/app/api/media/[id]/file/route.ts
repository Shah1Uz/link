import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseDataUrl(raw: string): { mime: string; buffer: Buffer } | null {
  const match = raw.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  try {
    return {
      mime: match[1] || "application/octet-stream",
      buffer: Buffer.from(match[2], "base64"),
    };
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const kind = req.nextUrl?.searchParams?.get("kind") === "poster" ? "poster" : "media";

    const item = await prisma.mediaItem.findUnique({
      where: { id },
      select: {
        id: true,
        url: true,
        posterUrl: true,
        updatedAt: true,
      },
    });

    if (!item) {
      return new NextResponse("Not found", { status: 404 });
    }

    const rawSource = kind === "poster" ? item.posterUrl : item.url;
    if (!rawSource) {
      return new NextResponse("Not found", { status: 404 });
    }

    // If stored as external URL or /uploads/ path, redirect cleanly
    if (!rawSource.startsWith("data:")) {
      return NextResponse.redirect(new URL(rawSource, req.url), 302);
    }

    const parsed = parseDataUrl(rawSource);
    if (!parsed) {
      return new NextResponse("Invalid media data", { status: 400 });
    }

    const { mime, buffer } = parsed;
    const totalLength = buffer.length;
    const etag = `"media-${item.id}-${kind}-${item.updatedAt.getTime()}"`;

    if (req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // Support HTTP Range requests (206 Partial Content) for instant MP4/WebM video streaming & seeking
    const rangeHeader = req.headers.get("range");
    if (rangeHeader) {
      const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), totalLength - 1) : totalLength - 1;
        if (start >= 0 && start <= end && start < totalLength) {
          const chunk = buffer.subarray(start, end + 1);
          return new NextResponse(new Uint8Array(chunk), {
            status: 206,
            headers: {
              "Content-Type": mime,
              "Content-Length": String(chunk.length),
              "Content-Range": `bytes ${start}-${end}/${totalLength}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=31536000, immutable",
              ETag: etag,
            },
          });
        }
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Length": String(totalLength),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
        ETag: etag,
      },
    });
  } catch (error) {
    console.error("GET /api/media/[id]/file error:", error);
    return new NextResponse("Failed to stream media", { status: 500 });
  }
}
