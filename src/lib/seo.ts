const FALLBACK_SITE_URL = "https://biospace.site";

/** Returns the canonical origin URL without a trailing slash. */
export function getSiteBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "").trim();
  if (!raw) return FALLBACK_SITE_URL;
  try {
    const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/** Converts relative app asset paths (e.g. /uploads/...) to absolute HTTPS URLs for SEO tags & JSON-LD. */
export function toAbsoluteUrl(pathOrUrl?: string | null): string | undefined {
  const value = (pathOrUrl || "").trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("data:") || value.startsWith("blob:")) return undefined;
  const baseUrl = getSiteBaseUrl();
  return `${baseUrl}${value.startsWith("/") ? value : `/${value}`}`;
}

/** Safely serializes Schema.org JSON-LD by escaping '<' to prevent script-breakout XSS. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Extracts unique external HTTP/HTTPS URLs from public links for Schema.org Person.sameAs. */
export function extractSocialSameAs(links: Array<{ url: string }>): string[] {
  const seen = new Set<string>();
  const siteHost = (() => {
    try {
      return new URL(getSiteBaseUrl()).hostname.toLowerCase();
    } catch {
      return "biospace.site";
    }
  })();

  for (const link of links) {
    const raw = (link.url || "").trim();
    if (!raw || !/^https?:\/\//i.test(raw)) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.hostname.toLowerCase() === siteHost) continue;
      seen.add(parsed.toString());
    } catch {
      // Ignore malformed URLs
    }
  }
  return Array.from(seen).slice(0, 15);
}
