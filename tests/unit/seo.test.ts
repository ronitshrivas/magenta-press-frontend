import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  mergeKeywords,
  normalizeSiteUrl,
  safeJsonLd,
  truncateDescription,
} from "@/lib/seo";

describe("SEO helpers", () => {
  it("normalizes trailing slashes and invalid site URLs", () => {
    expect(normalizeSiteUrl("https://magentapress.in///")).toBe("https://magentapress.in");
    expect(normalizeSiteUrl("http://localhost:3000/")).toBe("http://localhost:3000");
    expect(normalizeSiteUrl("not-a-url")).toBe("https://magentapress.in");
  });

  it("builds absolute media and page URLs without double slashes", () => {
    expect(absoluteUrl("/news/hello", "https://magentapress.in/"))
      .toBe("https://magentapress.in/news/hello");
    expect(absoluteUrl("/uploads/0123456789abcdef0123456789abcdef.webp", "https://magentapress.in"))
      .toBe("https://magentapress.in/api/media/uploads/0123456789abcdef0123456789abcdef.webp");
    expect(absoluteUrl("https://cdn.example.com/cover.jpg", "https://magentapress.in"))
      .toBe("https://cdn.example.com/cover.jpg");
    expect(absoluteUrl("", "https://magentapress.in"))
      .toBe("https://magentapress.in/assets/editorial/mountains.jpg");
  });

  it("deduplicates keywords case-insensitively and truncates descriptions cleanly", () => {
    expect(mergeKeywords(["Sri M", "Books", "sri m", ""], "Yoga")).toEqual(["Sri M", "Books", "Yoga"]);
    const long = "A deeply moving spiritual memoir about life in the Himalayas and discovering lasting inner stillness across generations.";
    const clipped = truncateDescription(long, 60);
    expect(clipped.length).toBeLessThanOrEqual(60);
    expect(clipped.endsWith("…")).toBe(true);
  });

  it("escapes closing script breakout sequences in JSON-LD", () => {
    const encoded = safeJsonLd({ title: "</script><script>alert(1)</script>" });
    expect(encoded).not.toContain("<");
    expect(encoded).toContain("\\u003c/script>");
  });
});
