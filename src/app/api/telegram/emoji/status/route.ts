import { NextResponse } from "next/server";
import { FEATURED_TELEGRAM_EMOJI_PACKS } from "@/lib/badge-emoji";
import { getTelegramBotToken } from "@/lib/telegram-emoji";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    configured: Boolean(getTelegramBotToken()),
    featuredPacks: FEATURED_TELEGRAM_EMOJI_PACKS,
  });
}
