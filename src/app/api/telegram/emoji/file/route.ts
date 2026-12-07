import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import type { TelegramEmojiFormat } from "@/lib/badge-emoji";
import {
  fetchTelegramEmojiAsset,
  getTelegramBotToken,
} from "@/lib/telegram-emoji";

export const dynamic = "force-dynamic";

const FILE_ID_RE = /^[A-Za-z0-9_-]{10,160}$/;
const VALID_FORMATS = new Set<TelegramEmojiFormat>(["tgs", "webm", "webp"]);

export async function GET(request: NextRequest) {
  try {
    const fileId = (request.nextUrl.searchParams.get("id") || "").trim();
    const rawFmt = (request.nextUrl.searchParams.get("fmt") || "tgs").trim() as TelegramEmojiFormat;

    if (!FILE_ID_RE.test(fileId) || !VALID_FORMATS.has(rawFmt)) {
      return NextResponse.json({ error: "Invalid emoji parameters" }, { status: 400 });
    }

    if (!getTelegramBotToken()) {
      return NextResponse.json(
        { error: "Telegram bot token not configured" },
        { status: 503 }
      );
    }

    const etag = `"tg-${rawFmt}-${createHash("sha1")
      .update(fileId)
      .digest("hex")
      .slice(0, 16)}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      });
    }

    const asset = await fetchTelegramEmojiAsset(fileId, rawFmt);

    return new NextResponse(Buffer.from(asset.body), {
      status: 200,
      headers: {
        "Content-Type": asset.contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        ETag: etag,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: any) {
    console.error("Telegram emoji proxy error:", error?.message || error);
    return NextResponse.json(
      { error: "Failed to load Telegram emoji" },
      { status: 502 }
    );
  }
}
