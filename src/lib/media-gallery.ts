export type MediaGalleryLayoutId = "carousel" | "coverflow" | "bento" | "grid" | "spotlight";
export type MediaGalleryAspectId = "square" | "portrait" | "landscape";
export type MediaItemType = "image" | "video";

export interface MediaGallerySettings {
  mediaGalleryEnabled: boolean;
  mediaGalleryTitle: string;
  mediaGalleryLayout: MediaGalleryLayoutId;
  mediaGalleryRadius: string;
  mediaGalleryAspect: MediaGalleryAspectId;
  mediaGalleryAutoplay: boolean;
  mediaGalleryInterval: number;
}

export interface MediaGalleryItem {
  id: string;
  type: MediaItemType;
  url: string;
  posterUrl?: string | null;
  caption?: string | null;
  linkUrl?: string | null;
  aspectRatio?: string | null;
  isEnabled: boolean;
  position: number;
  createdAt?: string;
}

export const MEDIA_LAYOUT_OPTIONS: Array<{
  id: MediaGalleryLayoutId;
  label: string;
  desc: string;
  isCarousel?: boolean;
}> = [
  {
    id: "carousel",
    label: "Slayder Karusel",
    desc: "Silliq svayp, nuqta indikator va avto-aylanish",
    isCarousel: true,
  },
  {
    id: "coverflow",
    label: "3D Karta Karusel",
    desc: "Markaziy karta oldinda, yon kartalar 3D ko'rinishda",
    isCarousel: true,
  },
  { id: "bento", label: "Bento Mozaika", desc: "1 katta hero + 2 ustunli zamonaviy bloklar" },
  { id: "grid", label: "2-Ustunli Grid", desc: "Teng o'lchamli toza rasm/video panjarasi" },
  { id: "spotlight", label: "Katta Feed", desc: "To'liq kenglikdagi kinematografik kartalar" },
];

export const MEDIA_INTERVAL_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 3, label: "3s (Tez)" },
  { value: 5, label: "5s (Ideal)" },
  { value: 8, label: "8s (Sekin)" },
];

export const MEDIA_RADIUS_OPTIONS: Array<{ value: string; label: string; px: number }> = [
  { value: "12px", label: "12px", px: 12 },
  { value: "20px", label: "20px", px: 20 },
  { value: "24px", label: "24px", px: 24 },
  { value: "32px", label: "32px", px: 32 },
  { value: "40px", label: "40px", px: 40 },
];

export const MEDIA_ASPECT_OPTIONS: Array<{
  id: MediaGalleryAspectId;
  label: string;
  className: string;
}> = [
  { id: "square", label: "Kvadrat (1:1)", className: "aspect-square" },
  { id: "portrait", label: "Vertikal (4:5)", className: "aspect-[4/5]" },
  { id: "landscape", label: "Keng (16:10)", className: "aspect-[16/10]" },
];

export const DEFAULT_MEDIA_SETTINGS: MediaGallerySettings = {
  mediaGalleryEnabled: true,
  mediaGalleryTitle: "Media",
  mediaGalleryLayout: "carousel",
  mediaGalleryRadius: "24px",
  mediaGalleryAspect: "square",
  mediaGalleryAutoplay: true,
  mediaGalleryInterval: 5,
};

const VALID_LAYOUTS = new Set<string>(["carousel", "coverflow", "bento", "grid", "spotlight"]);
const VALID_ASPECTS = new Set<string>(["square", "portrait", "landscape"]);

export function sanitizeMediaLayout(val?: string | null): MediaGalleryLayoutId {
  if (val && VALID_LAYOUTS.has(val)) return val as MediaGalleryLayoutId;
  return "bento";
}

export function sanitizeMediaAspect(val?: string | null): MediaGalleryAspectId {
  if (val && VALID_ASPECTS.has(val)) return val as MediaGalleryAspectId;
  return "square";
}

export function sanitizeMediaRadius(val?: string | null): string {
  if (!val) return "24px";
  const match = String(val).trim().match(/^(\d{1,2})px$/);
  if (match) {
    const px = Math.max(0, Math.min(48, Number(match[1])));
    return `${px}px`;
  }
  return "24px";
}

export function sanitizeMediaInterval(val?: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 5;
  return Math.max(2, Math.min(15, Math.round(n)));
}

export function detectMediaType(url: string, explicit?: string | null): MediaItemType {
  if (explicit === "video" || explicit === "image") return explicit;
  const lower = url.trim().toLowerCase();
  if (
    lower.startsWith("data:video/") ||
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(lower)
  ) {
    return "video";
  }
  return "image";
}

export function isValidMediaSourceUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/uploads/")) return true;
  if (value.startsWith("data:image/") || value.startsWith("data:video/")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeOptionalLinkUrl(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  let value = raw.trim();
  if (!/^https?:\/\//i.test(value)) {
    value = `https://${value}`;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Replaces heavy inline `data:` URLs with lightweight cacheable streaming URLs
 * (`/api/media/:id/file`) so SSR HTML and JSON payloads stay tiny and browsers cache media.
 */
export function serializePublicMediaItem<
  T extends {
    id: string;
    url: string;
    posterUrl?: string | null;
    updatedAt?: Date | string | null;
  },
>(item: T): T {
  const version = item.updatedAt
    ? typeof item.updatedAt === "string"
      ? new Date(item.updatedAt).getTime()
      : item.updatedAt.getTime()
    : 1;
  const vQuery = Number.isFinite(version) ? `?v=${version}` : "";

  const nextUrl =
    typeof item.url === "string" && item.url.startsWith("data:")
      ? `/api/media/${encodeURIComponent(item.id)}/file${vQuery}`
      : item.url;

  const nextPosterUrl =
    typeof item.posterUrl === "string" && item.posterUrl.startsWith("data:")
      ? `/api/media/${encodeURIComponent(item.id)}/file${vQuery ? `${vQuery}&kind=poster` : "?kind=poster"}`
      : item.posterUrl;

  if (nextUrl === item.url && nextPosterUrl === item.posterUrl) {
    return item;
  }

  return {
    ...item,
    url: nextUrl,
    posterUrl: nextPosterUrl,
  };
}
