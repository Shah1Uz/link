export type CardPresetId =
  | "minimal"
  | "obsidian"
  | "emerald"
  | "gold"
  | "ocean"
  | "crimson"
  | "custom";

export type CardPatternId = "none" | "butterfly" | "diamond" | "crown" | "star" | "sparkle";

export type CardBrand = "UZCARD" | "HUMO" | "VISA" | "MASTERCARD" | "OTHER";

export interface CardPresetConfig {
  id: CardPresetId;
  label: string;
  bgGradient: string;
  textColor: string;
  mutedColor: string;
  qrBg: string;
  qrColor: string;
  borderColor: string;
  glowPrimary: string;
  glowSecondary: string;
}

export const CARD_PRESETS: CardPresetConfig[] = [
  {
    id: "minimal",
    label: "Minimal Matte (Default)",
    bgGradient: "linear-gradient(135deg, #525d63 0%, #3d474d 50%, #262d31 100%)",
    textColor: "#ffffff",
    mutedColor: "rgba(255, 255, 255, 0.62)",
    qrBg: "rgba(255, 255, 255, 0.88)",
    qrColor: "#1f2937",
    borderColor: "rgba(255, 255, 255, 0.22)",
    glowPrimary: "rgba(148, 163, 184, 0.45)",
    glowSecondary: "rgba(56, 189, 248, 0.28)",
  },
  {
    id: "obsidian",
    label: "Obsidian Dark",
    bgGradient: "linear-gradient(135deg, #27272a 0%, #09090b 55%, #172554 100%)",
    textColor: "#fafafa",
    mutedColor: "rgba(250, 250, 250, 0.58)",
    qrBg: "rgba(255, 255, 255, 0.9)",
    qrColor: "#09090b",
    borderColor: "rgba(255, 255, 255, 0.2)",
    glowPrimary: "rgba(99, 102, 241, 0.42)",
    glowSecondary: "rgba(16, 185, 129, 0.28)",
  },
  {
    id: "emerald",
    label: "Emerald Glass",
    bgGradient: "linear-gradient(135deg, #10b981 0%, #047857 52%, #022c22 100%)",
    textColor: "#ecfdf5",
    mutedColor: "rgba(236, 253, 245, 0.68)",
    qrBg: "rgba(236, 253, 245, 0.92)",
    qrColor: "#022c22",
    borderColor: "rgba(110, 231, 183, 0.42)",
    glowPrimary: "rgba(16, 185, 129, 0.52)",
    glowSecondary: "rgba(56, 189, 248, 0.36)",
  },
  {
    id: "gold",
    label: "Royal Gold",
    bgGradient: "linear-gradient(135deg, #d4a64a 0%, #a97b2d 48%, #593c10 100%)",
    textColor: "#fffbeb",
    mutedColor: "rgba(255, 251, 235, 0.72)",
    qrBg: "rgba(255, 251, 235, 0.94)",
    qrColor: "#451a03",
    borderColor: "rgba(253, 224, 71, 0.48)",
    glowPrimary: "rgba(251, 191, 36, 0.52)",
    glowSecondary: "rgba(249, 115, 22, 0.32)",
  },
  {
    id: "ocean",
    label: "Telegram Ocean",
    bgGradient: "linear-gradient(135deg, #32b4ff 0%, #1888f0 48%, #0a61db 100%)",
    textColor: "#f8fdff",
    mutedColor: "rgba(240, 249, 255, 0.74)",
    qrBg: "rgba(255, 255, 255, 0.92)",
    qrColor: "#0b4f8c",
    borderColor: "rgba(186, 230, 253, 0.46)",
    glowPrimary: "rgba(56, 189, 248, 0.58)",
    glowSecondary: "rgba(74, 222, 128, 0.4)",
  },
  {
    id: "crimson",
    label: "Sunset Plum",
    bgGradient: "linear-gradient(135deg, #9333ea 0%, #db2777 52%, #4a044e 100%)",
    textColor: "#fdf4ff",
    mutedColor: "rgba(253, 244, 255, 0.7)",
    qrBg: "rgba(255, 255, 255, 0.92)",
    qrColor: "#4a044e",
    borderColor: "rgba(240, 171, 252, 0.42)",
    glowPrimary: "rgba(217, 70, 239, 0.5)",
    glowSecondary: "rgba(56, 189, 248, 0.32)",
  },
];

export const CARD_PATTERNS: Array<{ id: CardPatternId; label: string }> = [
  { id: "none", label: "Yo'q (Toza)" },
  { id: "butterfly", label: "Kapalaklar" },
  { id: "diamond", label: "Olmoslar" },
  { id: "crown", label: "Tojlar" },
  { id: "star", label: "Yulduzlar" },
  { id: "sparkle", label: "Uchqunlar" },
];

export const CARD_BADGES_CATALOG: string[] = [
  "💎",
  "👑",
  "🐸",
  "🧸",
  "🔥",
  "⚡",
  "🦋",
  "❤️",
  "🚀",
  "🏆",
  "🌟",
  "🪙",
];

export function parseCardBadges(rawJson: string | null | undefined): string[] {
  if (!rawJson) return [];
  try {
    const arr = JSON.parse(rawJson);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .slice(0, 3);
  } catch {
    return [];
  }
}

export function resolveCardAppearance(config: {
  cardPreset?: string | null;
  cardBgColor?: string | null;
  cardBgSecondary?: string | null;
  cardTextColor?: string | null;
}) {
  const presetId = (config.cardPreset || "minimal").toLowerCase();
  if (presetId === "custom" && config.cardBgColor) {
    const start = config.cardBgColor.trim();
    const end = (config.cardBgSecondary || "#1f2937").trim();
    const text = (config.cardTextColor || "#ffffff").trim();
    return {
      id: "custom" as const,
      bgGradient: `linear-gradient(135deg, ${start} 0%, ${end} 100%)`,
      textColor: text,
      mutedColor: text === "#09090b" || text === "#000000" ? "rgba(9, 9, 11, 0.62)" : "rgba(255, 255, 255, 0.6)",
      qrBg: "rgba(255, 255, 255, 0.9)",
      qrColor: "#111827",
      borderColor: "rgba(255, 255, 255, 0.24)",
      glowPrimary: start,
      glowSecondary: end,
    };
  }
  return CARD_PRESETS.find((p) => p.id === presetId) || CARD_PRESETS[0];
}

/**
 * Generates a non-sensitive deterministic visual serial for the card's vertical edge.
 * Never exposes real bank card PAN digits.
 */
export function getPublicCardSerial(profileId: string): string {
  const clean = (profileId || "BIOSPACE0000").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const a = clean.slice(0, 4).padEnd(4, "X");
  const b = clean.slice(-4).padStart(4, "7");
  return `BSPC · ${a} ···· ${b}`;
}

export function getPublicCardSerialLines(profileId: string): [string, string] {
  const clean = (profileId || "BIOSPACE00001234").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const padded = (clean + "X9Q4M7K2W8P5").slice(0, 16);
  const line1 = `${padded.slice(0, 4)} ${padded.slice(4, 8)} ${padded.slice(8, 12)} ${padded.slice(12, 16)}`;
  const line2 = `BSPC · ${padded.slice(2, 6)} · VERIFIED`;
  return [line1, line2];
}

export function normalizeCardNumber(raw: string): string {
  return (raw || "").replace(/\D/g, "").slice(0, 19);
}

export function detectCardBrand(digits: string): CardBrand {
  const clean = normalizeCardNumber(digits);
  if (clean.startsWith("8600") || clean.startsWith("5614") || clean.startsWith("6262")) {
    return "UZCARD";
  }
  if (clean.startsWith("9860")) {
    return "HUMO";
  }
  if (clean.startsWith("4")) {
    return "VISA";
  }
  if (/^(5[1-5]|2[2-7])/.test(clean)) {
    return "MASTERCARD";
  }
  return "OTHER";
}

export function validateLuhnCardNumber(digits: string): boolean {
  const clean = normalizeCardNumber(digits);
  if (clean.length < 16 || clean.length > 19) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = clean.length - 1; i >= 0; i--) {
    let digit = Number(clean[i]);
    if (doubleNext) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

export function formatMaskedCardNumber(digits: string): string {
  const clean = normalizeCardNumber(digits);
  if (clean.length < 8) return "•••• •••• •••• ••••";
  const first4 = clean.slice(0, 4);
  const last4 = clean.slice(-4);
  return `${first4} •••• •••• ${last4}`;
}

export function formatReadableCardNumber(digits: string): string {
  const clean = normalizeCardNumber(digits);
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

export function calculateDonateCommission(grossAmountUzs: number, commissionPercent: number) {
  const safeGross = Math.max(0, Math.round(grossAmountUzs));
  const safePct = Math.max(0, Math.min(30, Math.round(commissionPercent)));
  const platformFeeUzs = Math.round((safeGross * safePct) / 100);
  const netCreatorUzs = Math.max(0, safeGross - platformFeeUzs);
  return {
    grossAmountUzs: safeGross,
    commissionPercent: safePct,
    platformFeeUzs,
    netCreatorUzs,
  };
}
