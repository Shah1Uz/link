export type MessageMeDisplay = "classic" | "featured";

export type MessageMeAnimation =
  | "none"
  | "wiggle"
  | "pop"
  | "electricity"
  | "glitch"
  | "scramble"
  | "orbit"
  | "emoji"
  | "shimmer";

export type MessageMePrioritize = "none" | "auto-expand" | "redirect";

export type LinkRuleConditionType = "location" | "platform" | "language";
export type LinkRuleOperator = "is" | "is_not";
export type LinkRuleAction = "hide" | "change_title";

export interface LinkRule {
  id: string;
  conditionType: LinkRuleConditionType;
  operator: LinkRuleOperator;
  values: string[];
  action: LinkRuleAction;
  alternativeTitle?: string;
}

export interface MessageMeConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  display: MessageMeDisplay;
  thumbnail: string | null;
  animation: MessageMeAnimation;
  prioritize: MessageMePrioritize;
  redirectUrl: string | null;
  rules: LinkRule[];
  promoCompleted: boolean;
  promoDismissedAt: string | null;
  clicksCount: number;
  shortClicksCount: number;
  lastActiveAt: string | null;
}

export const MESSAGE_ME_PROMO_MIN_DAYS = 5;

export const MESSAGE_ME_ANIMATION_OPTIONS: Array<{
  id: MessageMeAnimation;
  label: string;
  proOnly: boolean;
}> = [
  { id: "wiggle", label: "Wiggle", proOnly: true },
  { id: "pop", label: "Pop", proOnly: true },
  { id: "electricity", label: "Electricity", proOnly: true },
  { id: "glitch", label: "Glitch", proOnly: true },
  { id: "scramble", label: "Scramble", proOnly: true },
  { id: "orbit", label: "Orbit", proOnly: true },
  { id: "emoji", label: "Emoji", proOnly: true },
  { id: "shimmer", label: "Shimmer", proOnly: true },
  { id: "none", label: "None", proOnly: false },
];

export const MESSAGE_ME_PRIORITIZE_OPTIONS: Array<{
  id: MessageMePrioritize;
  label: string;
  description: string;
  badge?: string;
}> = [
  {
    id: "auto-expand",
    label: "Auto-expand",
    description:
      "Automatically expand this link when a visitor arrives on your BioSpace.",
    badge: "PRO",
  },
  {
    id: "redirect",
    label: "Redirect",
    description:
      "Temporarily send all visitors straight to this link instead of your BioSpace. If a rule is configured to hide this link for some visitors, those visitors will not be redirected to this link.",
    badge: "PRO",
  },
  {
    id: "none",
    label: "Don't prioritize this link",
    description: "",
  },
];

export const LINK_RULE_PLATFORMS = [
  { id: "facebook", label: "Facebook", color: "#1877F2", short: "f" },
  { id: "instagram", label: "Instagram", color: "#E4405F", short: "IG" },
  { id: "linkedin", label: "LinkedIn", color: "#0A66C2", short: "in" },
  { id: "pinterest", label: "Pinterest", color: "#E60023", short: "P" },
  { id: "snapchat", label: "Snapchat", color: "#FFFC00", short: "SC" },
  { id: "tiktok", label: "TikTok", color: "#111111", short: "TT" },
  { id: "x", label: "X", color: "#111111", short: "X" },
  { id: "youtube", label: "YouTube", color: "#FF0000", short: "YT" },
  { id: "telegram", label: "Telegram", color: "#229ED9", short: "TG" },
] as const;

export const LINK_RULE_COUNTRIES = [
  { id: "UZ", label: "Uzbekistan" },
  { id: "US", label: "United States" },
  { id: "RU", label: "Russia" },
  { id: "KZ", label: "Kazakhstan" },
  { id: "TR", label: "Turkey" },
  { id: "AE", label: "United Arab Emirates" },
  { id: "GB", label: "United Kingdom" },
  { id: "DE", label: "Germany" },
  { id: "AU", label: "Australia" },
  { id: "SE", label: "Sweden" },
  { id: "MX", label: "Mexico" },
  { id: "IS", label: "Iceland" },
  { id: "FR", label: "France" },
  { id: "CA", label: "Canada" },
  { id: "KR", label: "South Korea" },
] as const;

export const LINK_RULE_LANGUAGES = [
  { id: "uz", label: "Uzbek" },
  { id: "en", label: "English" },
  { id: "ru", label: "Russian" },
  { id: "tr", label: "Turkish" },
  { id: "de", label: "German" },
  { id: "es", label: "Spanish" },
  { id: "fr", label: "French" },
  { id: "ar", label: "Arabic" },
  { id: "ko", label: "Korean" },
] as const;

export const MESSAGE_ME_TITLE_SUGGESTIONS = [
  "Message me",
  "Let's chat!",
  "Send me a DM",
  "Ask me anything",
  "Work with me",
  "Drop a quick note",
];

export function parseMessageMeRules(raw?: string | null): LinkRule[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LinkRule =>
          Boolean(item) &&
          typeof item.id === "string" &&
          ["location", "platform", "language"].includes(item.conditionType) &&
          ["is", "is_not"].includes(item.operator) &&
          Array.isArray(item.values) &&
          ["hide", "change_title"].includes(item.action)
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function getMessageMeAnimationLabel(
  animation?: string | null
): string {
  const found = MESSAGE_ME_ANIMATION_OPTIONS.find(
    (item) => item.id === (animation || "none").toLowerCase()
  );
  return found ? found.label : "None";
}

export function getMessageMePrioritizeLabel(
  prioritize?: string | null
): string {
  const found = MESSAGE_ME_PRIORITIZE_OPTIONS.find(
    (item) => item.id === (prioritize || "none").toLowerCase()
  );
  if (!found || found.id === "none") return "Off";
  return found.label;
}

export function getMessageMeAnimationClass(
  animation?: string | null
): string {
  switch ((animation || "none").toLowerCase()) {
    case "wiggle":
      return "animate-mm-wiggle";
    case "pop":
      return "animate-mm-pop";
    case "electricity":
      return "animate-mm-electricity";
    case "glitch":
      return "animate-mm-glitch";
    case "scramble":
      return "animate-mm-scramble";
    case "orbit":
      return "animate-mm-orbit";
    case "emoji":
      return "animate-mm-emoji";
    case "shimmer":
      return "animate-mm-shimmer";
    default:
      return "";
  }
}

export function detectVisitorPlatformFromReferrer(
  referrer: string | null | undefined,
  utmSource?: string | null
): string | null {
  const raw = `${utmSource || ""} ${referrer || ""}`.toLowerCase();
  if (!raw.trim()) return null;
  if (raw.includes("instagram") || raw.includes("l.instagram")) return "instagram";
  if (raw.includes("tiktok")) return "tiktok";
  if (raw.includes("facebook") || raw.includes("fb.com") || raw.includes("m.facebook")) return "facebook";
  if (raw.includes("youtube") || raw.includes("youtu.be")) return "youtube";
  if (raw.includes("twitter") || raw.includes("t.co") || raw.includes("x.com")) return "x";
  if (raw.includes("linkedin") || raw.includes("lnkd.in")) return "linkedin";
  if (raw.includes("pinterest") || raw.includes("pin.it")) return "pinterest";
  if (raw.includes("snapchat")) return "snapchat";
  if (raw.includes("t.me") || raw.includes("telegram")) return "telegram";
  return null;
}

export function evaluateMessageMeRules(
  rules: LinkRule[],
  visitor: {
    country?: string | null;
    platform?: string | null;
    language?: string | null;
  }
): { hidden: boolean; titleOverride: string | null } {
  let hidden = false;
  let titleOverride: string | null = null;

  const country = (visitor.country || "").trim().toUpperCase();
  const platform = (visitor.platform || "").trim().toLowerCase();
  const language = (visitor.language || "").trim().toLowerCase().split("-")[0];

  for (const rule of rules) {
    if (!rule.values || rule.values.length === 0) continue;

    let actual = "";
    let normalizedTargets: string[] = [];

    if (rule.conditionType === "location") {
      actual = country;
      normalizedTargets = rule.values.map((v) => v.trim().toUpperCase());
    } else if (rule.conditionType === "platform") {
      actual = platform;
      normalizedTargets = rule.values.map((v) => v.trim().toLowerCase());
    } else if (rule.conditionType === "language") {
      actual = language;
      normalizedTargets = rule.values.map((v) =>
        v.trim().toLowerCase().split("-")[0]
      );
    }

    if (!actual) continue;

    const inList = normalizedTargets.includes(actual);
    const matched = rule.operator === "is" ? inList : !inList;

    if (!matched) continue;

    if (rule.action === "hide") {
      hidden = true;
    } else if (rule.action === "change_title" && rule.alternativeTitle?.trim()) {
      titleOverride = rule.alternativeTitle.trim();
    }
  }

  return { hidden, titleOverride };
}

/**
 * Shows the "Add a 'Message me' link" promo modal ONLY after 5+ days since signup,
 * and NEVER again once the creator has completed/enabled it.
 */
export function shouldShowMessageMePromo(params: {
  userCreatedAt?: string | Date | null;
  messageMeEnabled?: boolean | null;
  messageMePromoCompleted?: boolean | null;
  messageMePromoDismissedAt?: string | Date | null;
}): boolean {
  if (params.messageMeEnabled || params.messageMePromoCompleted) {
    return false;
  }

  if (!params.userCreatedAt) return false;
  const createdMs = new Date(params.userCreatedAt).getTime();
  if (!Number.isFinite(createdMs)) return false;

  const daysSinceSignup = (Date.now() - createdMs) / (1000 * 60 * 60 * 24);
  if (daysSinceSignup < MESSAGE_ME_PROMO_MIN_DAYS) {
    return false;
  }

  // If the user dismissed with X without completing, don't re-show for 3 days
  if (params.messageMePromoDismissedAt) {
    const dismissedMs = new Date(params.messageMePromoDismissedAt).getTime();
    if (Number.isFinite(dismissedMs)) {
      const daysSinceDismiss = (Date.now() - dismissedMs) / (1000 * 60 * 60 * 24);
      if (daysSinceDismiss < 3) return false;
    }
  }

  return true;
}

export function formatRelativeActive(iso?: string | null): string {
  if (!iso) return "Active today";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "Active today";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 10) return "Active now";
  if (diffMin < 60) return `Last active ${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `Last active ${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `Last active ${days}d ago`;
  return "Personal replies";
}
