import type { ProductSummary } from "@/types";

/** Keep uploaded media same-origin so secure storefronts never request HTTP images. */
export function imageUrl(path: string): string {
  if (path === "/images/placeholder.jpg") return "/assets/images/book-placeholder.svg";
  const match = /^\/uploads\/([a-f0-9]{32}\.(?:jpg|png|webp|gif))$/i.exec(path);
  return match ? `/api/media/uploads/${match[1]}` : path;
}

const covers = ["8078.png", "8141.jpg", "8239.jpg", "8247.jpg", "8151.jpg", "8256.jpg", "8143.jpg"];
const editions: Record<string, number> = { "8078": 0, "8141": 1, "8239": 2, "8247": 3, "8151": 4, "8256": 5, "8143": 6 };

export function coverIndex(product: Pick<ProductSummary, "id" | "title">) {
  if (/^The Journey Continues( - (English|Punjabi))?$/i.test(product.title)) return 1;
  if (/^Apprenticed to a Himalayan Master$/i.test(product.title)) return 0;
  if (/^The Little Guide/i.test(product.title)) return 6;
  return editions[product.id] ?? -1;
}

export function coverUrl(product: Pick<ProductSummary, "id" | "title" | "image">) {
  const asset = covers[coverIndex(product)];
  return asset && (product.image === "/images/placeholder.jpg" || product.image.startsWith("/assets/books/") || product.image === "/uploads/d9d0d0a391c94db896116500a0f5033f.webp")
    ? "/assets/editorial/" + asset : imageUrl(product.image);
}
