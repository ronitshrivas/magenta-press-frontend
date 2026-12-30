import { imageUrl } from "@/lib/image-url";

/**
 * Normalize NEXT_PUBLIC_SITE_URL once (no trailing slash) so canonical links,
 * OpenGraph URLs, sitemap.xml, robots.txt, and JSON-LD never emit double slashes.
 */
export function normalizeSiteUrl(raw?: string | null): string {
  const value = (raw || "").trim().replace(/\/+$/, "");
  if (!value) return "https://magentapress.in";
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
    }
  } catch {
    /* Fall through to default production origin */
  }
  return "https://magentapress.in";
}

export const SITE_URL = normalizeSiteUrl(
  process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://magentapress.in")
);

export const SITE_NAME = "MagentaPress";
export const DEFAULT_OG_IMAGE = "/assets/editorial/mountains.jpg";
export const SRI_M_OG_IMAGE = "/assets/editorial/sri-m.jpg";

export const DEFAULT_SEO_KEYWORDS: readonly string[] = [
  "MagentaPress",
  "Magenta Press",
  "Sri M",
  "Sri M books",
  "Apprenticed to a Himalayan Master",
  "The Journey Continues",
  "spiritual books India",
  "Indian spirituality books",
  "yoga books",
  "meditation books",
  "Vedanta books",
  "Upanishads",
  "Eastern philosophy",
  "Kriya Yoga",
  "The Satsang Foundation",
  "Walk of Hope",
  "multilingual books India",
  "Hindi spiritual books",
  "Malayalam books",
  "Tamil books",
  "Kannada books",
  "Telugu books",
  "Marathi books",
  "Bengali books",
  "Gujarati books",
  "Punjabi books",
  "buy spiritual books online",
  "e-books Sri M",
  "audiobooks Sri M",
];

/**
 * Convert a relative app path or upload path into an absolute URL for OpenGraph,
 * Twitter Cards, sitemaps, and Schema.org structured data.
 */
export function absoluteUrl(path?: string | null, base: string = SITE_URL): string {
  const origin = normalizeSiteUrl(base);
  const raw = (path || "").trim();
  if (!raw) return `${origin}${DEFAULT_OG_IMAGE}`;
  if (/^https?:\/\//i.test(raw)) return raw;
  const resolved = imageUrl(raw);
  if (/^https?:\/\//i.test(resolved)) return resolved;
  const normalizedPath = resolved.startsWith("/") ? resolved : `/${resolved}`;
  return `${origin}${normalizedPath}`;
}

/**
 * Deduplicate, trim, and cap SEO keywords cleanly.
 */
export function mergeKeywords(...groups: (readonly (string | null | undefined)[] | string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const group of groups) {
    const list = Array.isArray(group) ? group : group ? [group] : [];
    for (const item of list) {
      const cleaned = typeof item === "string" ? item.trim() : "";
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result.slice(0, 35);
}

/**
 * Clamp descriptions cleanly for search snippets & social preview cards (155–160 chars).
 */
export function truncateDescription(text?: string | null, max = 160): string {
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= max) return cleaned;
  const sliced = cleaned.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

/**
 * Escape `<` inside inline JSON-LD script blocks to prevent `</script>` breakout.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
