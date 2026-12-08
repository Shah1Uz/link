import { isValidSecureUrl } from "@/lib/utils";

export const SHORT_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/;
export const META_PIXEL_ID_RE = /^\d{5,25}$/;
export const GA4_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{4,20}$/;
export const TIKTOK_PIXEL_ID_RE = /^[A-Z0-9]{6,30}$/;

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateShortSlug(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[Math.floor(Math.random() * SLUG_ALPHABET.length)];
  }
  return out;
}

export function normalizeShortSlug(raw?: string | null): string {
  return (raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "");
}

export function normalizeTargetUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildUrlWithUtm(
  targetUrl: string,
  utm?: {
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
  }
): string {
  const normalized = normalizeTargetUrl(targetUrl);
  if (!normalized || !isValidSecureUrl(normalized)) return normalized;

  try {
    const parsed = new URL(normalized);
    if (utm?.utmSource?.trim()) {
      parsed.searchParams.set("utm_source", utm.utmSource.trim());
    }
    if (utm?.utmMedium?.trim()) {
      parsed.searchParams.set("utm_medium", utm.utmMedium.trim());
    }
    if (utm?.utmCampaign?.trim()) {
      parsed.searchParams.set("utm_campaign", utm.utmCampaign.trim());
    }
    return parsed.toString();
  } catch {
    return normalized;
  }
}

export function sanitizeMetaPixelId(raw?: string | null): string | null {
  const clean = (raw || "").trim();
  if (!clean) return null;
  return META_PIXEL_ID_RE.test(clean) ? clean : null;
}

export function sanitizeGa4Id(raw?: string | null): string | null {
  const clean = (raw || "").trim().toUpperCase();
  if (!clean) return null;
  return GA4_MEASUREMENT_ID_RE.test(clean) ? clean : null;
}

export function sanitizeTikTokPixelId(raw?: string | null): string | null {
  const clean = (raw || "").trim().toUpperCase();
  if (!clean) return null;
  return TIKTOK_PIXEL_ID_RE.test(clean) ? clean : null;
}
