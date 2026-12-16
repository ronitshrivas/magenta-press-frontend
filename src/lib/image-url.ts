/** Keep uploaded media same-origin so secure storefronts never request HTTP images. */
export function imageUrl(path: string): string {
  if (path === "/images/placeholder.jpg") return "/assets/images/book-placeholder.svg";
  const match = /^\/uploads\/([a-f0-9]{32}\.(?:jpg|png|webp|gif))$/i.exec(path);
  return match ? `/api/media/uploads/${match[1]}` : path;
}
