import type { NewsPostSummary } from "@/types";

export function formatNewsDate(dateString: string | null | undefined, style: "short" | "long" = "short"): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", style === "long"
    ? { day: "numeric", month: "long", year: "numeric" }
    : { day: "numeric", month: "short", year: "numeric" });
}

export function estimateReadTime(text: string | null | undefined): string {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return `${minutes} min read`;
}

export function splitParagraphs(body: string | null | undefined): string[] {
  if (!body) return [];
  const blocks = body
    .split(/\r?\n\s*\r?\n/)
    .map(part => part.trim())
    .filter(Boolean);
  if (blocks.length > 1) return blocks;
  return body
    .split(/\r?\n/)
    .map(part => part.trim())
    .filter(Boolean);
}

export function collectTags(posts: NewsPostSummary[]): string[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const raw of post.tags || []) {
      const tag = raw.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}
