import { isPremiumTier } from "@/lib/utils";

export type TelegramEmojiFormat = "tgs" | "webm" | "webp";

export interface ParsedTelegramBadgeEmoji {
  kind: "telegram";
  format: TelegramEmojiFormat;
  fileId: string;
  token: string;
}

export interface ParsedUnicodeBadgeEmoji {
  kind: "unicode";
  emoji: string;
}

export type ParsedBadgeEmoji = ParsedTelegramBadgeEmoji | ParsedUnicodeBadgeEmoji;

export interface FeaturedTelegramEmojiPack {
  shortName: string;
  label: string;
  badge: string;
  description: string;
}

/**
 * Curated real Telegram custom emoji packs (loaded live via Telegram Bot API getStickerSet).
 * Users can also paste ANY `https://t.me/addemoji/<pack>` or `https://t.me/addstickers/<pack>` link.
 */
export const FEATURED_TELEGRAM_EMOJI_PACKS: FeaturedTelegramEmojiPack[] = [
  {
    shortName: "RestrictedEmoji",
    label: "Telegram Status",
    badge: "⭐",
    description: "Telegramning 997 ta rasmiy animatsiyali status emojilari",
  },
  {
    shortName: "TgPremiumIcons",
    label: "Premium Icons",
    badge: "💎",
    description: "Telegram Premium animatsiyali ikonkalar",
  },
  {
    shortName: "EmojiStatus",
    label: "Status Badges",
    badge: "👑",
    description: "Profil nomi yonidagi animatsiyali status nishonlar",
  },
  {
    shortName: "DuckEmoji",
    label: "Telegram Duck",
    badge: "🦆",
    description: "Mashhur Telegram o'rdakcha animatsiyalari",
  },
  {
    shortName: "FlagsEmoji",
    label: "Bayroqlar",
    badge: "🇺🇿",
    description: "Animatsiyali davlat bayroqlari",
  },
];

export interface BadgeEmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: string[];
}

/**
 * Curated standard Unicode emoji catalog as an instant fallback alongside Telegram packs.
 */
export const BADGE_EMOJI_CATEGORIES: BadgeEmojiCategory[] = [
  {
    id: "popular",
    label: "Mashhur",
    icon: "🔥",
    emojis: [
      "🔥", "👑", "💎", "⚡", "✨", "⭐", "🌟", "💫",
      "🦋", "🖤", "🤍", "❤️‍🔥", "🚀", "🎯", "🏆", "💯",
      "🧿", "🌙", "🌹", "🥀", "🪽", "🐉", "🦁", "🐺",
    ],
  },
  {
    id: "luxury",
    label: "VIP & Lux",
    icon: "👑",
    emojis: [
      "👑", "💎", "💍", "🏆", "🥇", "🎖️", "🪙", "💸",
      "💰", "💳", "🥂", "🍾", "🎩", "🕶️", "⌚", "🏎️",
      "✈️", "🛥️", "🏰", "⚜️", "🔱", "🗝️", "🖤", "✨",
    ],
  },
  {
    id: "vibe",
    label: "Kayfiyat",
    icon: "😎",
    emojis: [
      "😎", "🤩", "🥳", "😇", "😈", "👽", "👻", "🤖",
      "💀", "🥶", "🥵", "🤯", "🫠", "🫶", "🤙", "✌️",
      "🫡", "🤫", "💅", "🧠", "👁️", "🪬", "🎭", "🃏",
    ],
  },
  {
    id: "music",
    label: "Musiqa & Art",
    icon: "🎵",
    emojis: [
      "🎵", "🎶", "🎧", "🎤", "🎸", "🎹", "🥁", "🎺",
      "🎻", "💿", "🪩", "🎬", "📸", "🎥", "🎨", "🖌️",
      "✏️", "📐", "🩰", "🎪", "🎟️", "🎙️", "📻", "🎞️",
    ],
  },
  {
    id: "tech",
    label: "Texno & O'yin",
    icon: "🎮",
    emojis: [
      "🎮", "🕹️", "💻", "📱", "⚡", "🔋", "🛰️", "🛸",
      "🤖", "🧬", "🧪", "🔮", "⚙️", "🛡️", "⚔️", "🏹",
      "♟️", "🎲", "🎱", "🎳", "🏀", "⚽", "🥊", "🏁",
    ],
  },
  {
    id: "nature",
    label: "Estetika",
    icon: "🦋",
    emojis: [
      "🦋", "🌸", "🌺", "🌻", "🌷", "🪷", "🍀", "🌿",
      "🌵", "🌴", "🌙", "☀️", "🌈", "❄️", "🌊", "🌋",
      "🪐", "☄️", "🌌", "🕊️", "🦢", "🐈‍⬛", "🦊", "🐼",
    ],
  },
  {
    id: "symbols",
    label: "Belgilar",
    icon: "❤️‍🔥",
    emojis: [
      "❤️", "🖤", "🤍", "💙", "💚", "💛", "💜", "🩷",
      "❤️‍🔥", "💘", "💝", "♾️", "☑️", "✔️", "✴️", "❇️",
      "💠", "🔷", "🔶", "🔺", "🔻", "🌀", "🇺🇿", "🌍",
    ],
  },
];

const TELEGRAM_BADGE_TOKEN_RE = /^tg:(tgs|webm|webp):([A-Za-z0-9_-]{10,160})$/;
const EXTENDED_PICTOGRAPHIC_RE = /\p{Extended_Pictographic}/u;
const REGIONAL_FLAG_RE = /^\p{Regional_Indicator}{2}$/u;
const KEYCAP_EMOJI_RE = /^[0-9#*]\uFE0F?\u20E3$/u;

export function buildTelegramBadgeToken(
  format: TelegramEmojiFormat,
  fileId: string
): string {
  return `tg:${format}:${fileId}`;
}

export function getTelegramEmojiFileUrl(
  fileId: string,
  format: TelegramEmojiFormat
): string {
  return `/api/telegram/emoji/file?id=${encodeURIComponent(fileId)}&fmt=${format}`;
}

export function parseBadgeEmoji(
  raw: string | null | undefined
): ParsedBadgeEmoji | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const tgMatch = TELEGRAM_BADGE_TOKEN_RE.exec(trimmed);
  if (tgMatch) {
    return {
      kind: "telegram",
      format: tgMatch[1] as TelegramEmojiFormat,
      fileId: tgMatch[2],
      token: trimmed,
    };
  }

  if (isSingleValidUnicodeEmoji(trimmed)) {
    return {
      kind: "unicode",
      emoji: trimmed,
    };
  }

  return null;
}

export function parseTelegramPackName(input: string): string | null {
  const trimmed = (input || "").trim();
  if (!trimmed) return null;

  // Match links like https://t.me/addemoji/RestrictedEmoji or t.me/addstickers/PackName
  const urlMatch = trimmed.match(
    /(?:https?:\/\/)?(?:t\.me|telegram\.me)\/(?:addemoji|addstickers)\/([A-Za-z0-9_]{2,64})/i
  );
  if (urlMatch) {
    return urlMatch[1];
  }

  // Match raw pack short name
  const clean = trimmed.replace(/^@/, "");
  if (/^[A-Za-z0-9_]{2,64}$/.test(clean)) {
    return clean;
  }

  return null;
}

function splitGraphemes(input: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    return Array.from(segmenter.segment(input), (seg) => seg.segment);
  }
  return Array.from(input);
}

export function isSingleValidUnicodeEmoji(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 32) return false;

  const graphemes = splitGraphemes(trimmed);
  if (graphemes.length !== 1) return false;

  const g = graphemes[0];
  return (
    EXTENDED_PICTOGRAPHIC_RE.test(g) ||
    REGIONAL_FLAG_RE.test(g) ||
    KEYCAP_EMOJI_RE.test(g)
  );
}

/**
 * Validates either a Telegram custom emoji token (`tg:tgs:<file_id>`)
 * or a single standard Unicode emoji (`🔥`, `👑`, `🇺🇿`).
 */
export function isSingleValidEmoji(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (TELEGRAM_BADGE_TOKEN_RE.test(trimmed)) return true;
  return isSingleValidUnicodeEmoji(trimmed);
}

/**
 * Normalizes a custom badge emoji input:
 * - Returns `null` for empty/nullish values (meaning "use default Verified/VIP badge").
 * - Returns the trimmed token or single emoji string if valid.
 * - Throws an Error if non-empty text is invalid.
 */
export function normalizeBadgeEmoji(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!isSingleValidEmoji(trimmed)) {
    throw new Error("Faqat Telegram status emojisi yoki bitta haqiqiy emoji kiritish mumkin");
  }
  return trimmed;
}

/**
 * Safely returns the first valid Unicode emoji from a pasted/typed string (for client input UX).
 */
export function extractFirstValidEmoji(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const graphemes = splitGraphemes(trimmed);
  for (const g of graphemes) {
    if (isSingleValidUnicodeEmoji(g)) return g;
  }
  return null;
}

/**
 * Telegram-Premium-style eligibility check:
 * Only PRO subscribers, Verified creators, or Admin-assigned VIP creators
 * can replace their verified badge with a custom emoji status.
 */
export function canUseBadgeEmoji(params: {
  subscriptionTier?: string | null;
  verified?: boolean | null;
  vipBadge?: boolean | null;
}): boolean {
  return Boolean(
    isPremiumTier(params.subscriptionTier) ||
      params.verified ||
      params.vipBadge
  );
}
