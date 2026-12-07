import { gunzipSync } from "zlib";
import {
  buildTelegramBadgeToken,
  type TelegramEmojiFormat,
} from "@/lib/badge-emoji";

export interface TelegramPackEmojiItem {
  fileId: string;
  fileUniqueId: string;
  format: TelegramEmojiFormat;
  token: string;
  emoji: string;
  customEmojiId?: string;
  thumbFileId?: string;
}

export interface TelegramEmojiPackPayload {
  name: string;
  title: string;
  stickerType: string;
  totalCount: number;
  items: TelegramPackEmojiItem[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const PACK_CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const FILE_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_PACK_CACHE = 80;
const MAX_FILE_CACHE = 400;

const packCache = new Map<string, CacheEntry<TelegramEmojiPackPayload>>();
const fileCache = new Map<
  string,
  CacheEntry<{ body: Uint8Array; contentType: string }>
>();

function getCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const hit = map.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return null;
  }
  // Refresh LRU order
  map.delete(key);
  map.set(key, hit);
  return hit.value;
}

function setCache<T>(
  map: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number,
  maxEntries: number
) {
  if (map.has(key)) map.delete(key);
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
  if (map.size > maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
}

export function getTelegramBotToken(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  return token && token.length > 10 ? token : null;
}

export async function fetchTelegramEmojiPack(
  shortName: string
): Promise<TelegramEmojiPackPayload> {
  const token = getTelegramBotToken();
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN_MISSING");
  }

  const cacheKey = shortName.toLowerCase();
  const cached = getCache(packCache, cacheKey);
  if (cached) return cached;

  const url = `https://api.telegram.org/bot${token}/getStickerSet?name=${encodeURIComponent(
    shortName
  )}`;
  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok || !data?.result) {
    const desc = data?.description || "Sticker/emoji pack topilmadi";
    throw new Error(desc);
  }

  const result = data.result;
  const rawStickers: any[] = Array.isArray(result.stickers) ? result.stickers : [];

  const items: TelegramPackEmojiItem[] = rawStickers
    .filter((s) => typeof s?.file_id === "string" && s.file_id.length >= 10)
    .map((s) => {
      const format: TelegramEmojiFormat = s.is_animated
        ? "tgs"
        : s.is_video
          ? "webm"
          : "webp";
      return {
        fileId: s.file_id,
        fileUniqueId: s.file_unique_id || s.file_id,
        format,
        token: buildTelegramBadgeToken(format, s.file_id),
        emoji: typeof s.emoji === "string" ? s.emoji : "✨",
        customEmojiId:
          typeof s.custom_emoji_id === "string" ? s.custom_emoji_id : undefined,
        thumbFileId:
          typeof s.thumbnail?.file_id === "string"
            ? s.thumbnail.file_id
            : undefined,
      };
    });

  const payload: TelegramEmojiPackPayload = {
    name: result.name || shortName,
    title: result.title || shortName,
    stickerType: result.sticker_type || "custom_emoji",
    totalCount: items.length,
    items,
  };

  setCache(packCache, cacheKey, payload, PACK_CACHE_TTL_MS, MAX_PACK_CACHE);
  return payload;
}

export async function fetchTelegramEmojiAsset(
  fileId: string,
  format: TelegramEmojiFormat
): Promise<{ body: Uint8Array; contentType: string }> {
  const token = getTelegramBotToken();
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN_MISSING");
  }

  const cacheKey = `${format}:${fileId}`;
  const cached = getCache(fileCache, cacheKey);
  if (cached) return cached;

  // Step 1: Resolve temporary file_path from Telegram Bot API
  const metaRes = await fetch(
    `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(
      fileId
    )}`,
    {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    }
  );
  const metaJson = await metaRes.json().catch(() => null);
  const filePath: string | undefined = metaJson?.result?.file_path;
  if (!metaRes.ok || !metaJson?.ok || !filePath) {
    throw new Error(metaJson?.description || "Telegram fayli topilmadi");
  }

  // Step 2: Download raw asset bytes from Telegram file CDN
  const fileRes = await fetch(
    `https://api.telegram.org/file/bot${token}/${filePath}`,
    {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    }
  );
  if (!fileRes.ok) {
    throw new Error("Telegram emoji faylini yuklab bo'lmadi");
  }

  const rawBuffer = Buffer.from(await fileRes.arrayBuffer());

  let asset: { body: Uint8Array; contentType: string };
  if (format === "tgs") {
    // Telegram .tgs files are gzip-compressed Lottie JSON.
    // Check gzip magic bytes (0x1f 0x8b) in case an uncompressed JSON is ever returned.
    const isGzip =
      rawBuffer.length >= 2 && rawBuffer[0] === 0x1f && rawBuffer[1] === 0x8b;
    const jsonBuffer = isGzip ? gunzipSync(rawBuffer) : rawBuffer;
    asset = {
      body: new Uint8Array(jsonBuffer),
      contentType: "application/json; charset=utf-8",
    };
  } else if (format === "webm") {
    asset = {
      body: new Uint8Array(rawBuffer),
      contentType: "video/webm",
    };
  } else {
    asset = {
      body: new Uint8Array(rawBuffer),
      contentType: "image/webp",
    };
  }

  setCache(fileCache, cacheKey, asset, FILE_CACHE_TTL_MS, MAX_FILE_CACHE);
  return asset;
}
