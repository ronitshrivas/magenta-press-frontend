"use client";

export interface SharePayload {
  title: string;
  text?: string;
  url?: string;
  image?: string | null;
}

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function extensionForMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

function safeFileName(title: string, mime: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "magentapress";
  return `${base}.${extensionForMime(mime)}`;
}

async function fetchShareImageFile(imageSrc: string, title: string): Promise<File | null> {
  if (typeof File === "undefined" || typeof navigator === "undefined" || !navigator.canShare) {
    return null;
  }
  const resolved = new URL(imageSrc, window.location.origin);
  if (resolved.protocol !== "https:" && resolved.protocol !== "http:") return null;
  // Avoid cross-origin CORS errors unless same-origin.
  if (resolved.origin !== window.location.origin) return null;

  try {
    const response = await fetch(resolved.toString(), { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.size || blob.size > 8 * 1024 * 1024 || !ALLOWED_IMAGE_TYPES.has(blob.type)) {
      return null;
    }
    const file = new File([blob], safeFileName(title, blob.type), { type: blob.type });
    return navigator.canShare({ files: [file] }) ? file : null;
  } catch {
    return null;
  }
}

/**
 * Share a book or news article using the Web Share API.
 * - Attaches the cover image file when the browser supports Web Share Level 2 (`files`).
 * - Falls back seamlessly to sharing `{ title, text, url }` (where WhatsApp/Facebook/X
 *   render the cover via OpenGraph `og:image` / `twitter:image`).
 * - Falls back to copying the URL to clipboard on desktop browsers without `navigator.share`.
 */
export async function shareWithImage(payload: SharePayload): Promise<"shared" | "copied" | "dismissed" | "failed"> {
  const shareUrl = payload.url
    ? new URL(payload.url, window.location.origin).toString()
    : window.location.href;
  const text = payload.text?.trim() || payload.title;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      if (payload.image) {
        const file = await fetchShareImageFile(payload.image, payload.title);
        if (file) {
          const withFile = { title: payload.title, text, url: shareUrl, files: [file] };
          if (typeof navigator.canShare !== "function" || navigator.canShare(withFile)) {
            await navigator.share(withFile);
            return "shared";
          }
        }
      }
      await navigator.share({ title: payload.title, text, url: shareUrl });
      return "shared";
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      return "copied";
    }

    window.prompt("Copy this link to share", shareUrl);
    return "copied";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "dismissed";
    }
    return "failed";
  }
}
