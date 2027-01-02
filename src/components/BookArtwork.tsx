"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { imageUrl } from "@/lib/image-url";

export function BookArtwork({ src, children }: { src?: string | null; children?: ReactNode }) {
  const [failed, setFailed] = useState("");
  if (!src || src === failed || src === "/images/placeholder.jpg") return children;
  return <Image src={imageUrl(src)} alt="" fill unoptimized draggable={false}
    style={{ objectFit: "fill", borderRadius: "inherit" }} onError={() => setFailed(src)} />;
}
