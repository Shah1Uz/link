import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { parseTelegramPackName } from "@/lib/badge-emoji";
import {
  fetchTelegramEmojiPack,
  getTelegramBotToken,
} from "@/lib/telegram-emoji";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!getTelegramBotToken()) {
      return NextResponse.json(
        {
          error:
            "Telegram Bot Token hali ulanmagan. .env fayliga TELEGRAM_BOT_TOKEN qo'shing.",
          code: "TELEGRAM_BOT_TOKEN_MISSING",
        },
        { status: 503 }
      );
    }

    const rawName = request.nextUrl.searchParams.get("name") || "";
    const shortName = parseTelegramPackName(rawName);
    if (!shortName) {
      return NextResponse.json(
        {
          error:
            "Noto'g'ri Telegram pack linki yoki nomi. Misol: https://t.me/addemoji/RestrictedEmoji",
        },
        { status: 400 }
      );
    }

    const limitParam = Number(request.nextUrl.searchParams.get("limit") || "48");
    const offsetParam = Number(request.nextUrl.searchParams.get("offset") || "0");
    const query = (request.nextUrl.searchParams.get("q") || "").trim();

    const limit = Number.isFinite(limitParam)
      ? Math.max(1, Math.min(96, Math.floor(limitParam)))
      : 48;
    const offset = Number.isFinite(offsetParam)
      ? Math.max(0, Math.floor(offsetParam))
      : 0;

    const pack = await fetchTelegramEmojiPack(shortName);

    const filteredItems = query
      ? pack.items.filter((item) => item.emoji.includes(query))
      : pack.items;

    const pageItems = filteredItems.slice(offset, offset + limit);

    return NextResponse.json({
      name: pack.name,
      title: pack.title,
      stickerType: pack.stickerType,
      totalCount: filteredItems.length,
      packTotalCount: pack.totalCount,
      offset,
      limit,
      hasMore: offset + limit < filteredItems.length,
      items: pageItems,
    });
  } catch (error: any) {
    const msg = error?.message || "Telegram emoji packni yuklab bo'lmadi";
    if (msg === "TELEGRAM_BOT_TOKEN_MISSING") {
      return NextResponse.json(
        {
          error:
            "Telegram Bot Token hali ulanmagan. .env fayliga TELEGRAM_BOT_TOKEN qo'shing.",
          code: "TELEGRAM_BOT_TOKEN_MISSING",
        },
        { status: 503 }
      );
    }

    const isNotFound =
      /STICKERSET_INVALID|not found/i.test(msg);

    return NextResponse.json(
      {
        error: isNotFound
          ? "Bunday Telegram emoji/stiker pack topilmadi. Linkni tekshirib qayta urinib ko'ring."
          : msg,
      },
      { status: isNotFound ? 404 : 502 }
    );
  }
}
