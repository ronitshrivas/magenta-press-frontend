import Image from "next/image";
import { imageUrl } from "@/lib/image-url";

export function NewsCover({
  src,
  alt,
  title,
  tag,
  aspect = "aspect-[16/10]",
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
  className = "",
}: {
  src?: string | null;
  alt: string;
  title: string;
  tag?: string;
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (src) {
    return (
      <div className={`relative overflow-hidden rounded-[3px] bg-surface ${aspect} ${className}`}>
        <Image
          src={imageUrl(src)}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          unoptimized={src.startsWith("/uploads/")}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const label = (tag || "MagentaPress").slice(0, 24);
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[3px] border border-line/80 bg-[linear-gradient(145deg,#f1e9da_0%,#e8dcc7_100%)] p-5 ${aspect} ${className}`}
      aria-hidden={alt === "" ? true : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow text-[10px] text-action">{label}</span>
        <span className="h-px w-8 bg-action/40" />
      </div>
      <p className="editorial-title line-clamp-2 text-lg leading-snug text-ink/75">
        {title}
      </p>
    </div>
  );
}
