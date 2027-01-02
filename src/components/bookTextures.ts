import * as THREE from "three";
import { imageUrl } from "@/lib/image-url";
import type { ProductSummary } from "@/types";

export const BOOK_WIDTH = 1.82;
export const BOOK_HEIGHT = 2.60;
export const BOOK_DEPTH = 0.22;
export const SPINE_COLORS = ["#721b3c", "#263e37", "#9a583b", "#353149", "#7b3130", "#4a5a68", "#7b6136", "#442d3a"];

function wrapCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else line = candidate;
  }
  if (lines.length < maxLines && line) lines.push(line);
  const consumed = lines.join(" ").length;
  if (consumed < text.replace(/\s+/g, " ").trim().length && lines.length) {
    const last = lines.length - 1;
    while (context.measureText(`${lines[last]}…`).width > maxWidth && lines[last].includes(" ")) {
      lines[last] = lines[last].slice(0, lines[last].lastIndexOf(" "));
    }
    lines[last] = `${lines[last].replace(/[.,;:\s]+$/, "")}…`;
  }
  return lines;
}

export function pageTexture(product: ProductSummary, index: number, side: "title" | "description") {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1120;
  const context = canvas.getContext("2d")!;
  const paper = context.createLinearGradient(0, 0, canvas.width, 0);
  paper.addColorStop(0, "#dac9ac");
  paper.addColorStop(0.09, "#faf1df");
  paper.addColorStop(0.94, "#f8efdd");
  paper.addColorStop(1, "#e7d6ba");
  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#d7c5ad";
  context.lineWidth = 2;
  context.strokeRect(34, 34, 700, 1052);
  context.fillStyle = "#89596a";
  context.font = "22px 'Courier New', monospace";
  context.fillText(side === "title" ? "MAGENTA PRESS / THE READING ROOM" : "ABOUT THIS BOOK", 76, 102);
  context.fillStyle = "#a45e73";
  context.fillRect(76, 132, 616, 2);

  if (side === "title") {
    context.fillStyle = "#1c1612";
    context.font = "600 58px Georgia, serif";
    const titleLines = wrapCanvasText(context, product.title, 570, 6);
    titleLines.forEach((line, lineIndex) => context.fillText(line, 76, 252 + lineIndex * 70));
    const titleBottom = 252 + titleLines.length * 70;
    context.fillStyle = "#a45e73";
    context.fillRect(76, titleBottom + 25, 76, 4);
    context.fillStyle = "#55463e";
    context.font = "italic 31px Georgia, serif";
    context.fillText(product.author, 76, titleBottom + 92);
    context.fillStyle = "#eadfd3";
    context.font = "220px Georgia, serif";
    context.fillText(String(index + 1).padStart(2, "0"), 62, 975);
    context.fillStyle = "#83143c";
    context.font = "italic 52px Georgia, serif";
    context.fillText("m.", 610, 1000);
  } else {
    context.fillStyle = "#1c1612";
    context.font = "600 42px Georgia, serif";
    const titleLines = wrapCanvasText(context, product.title, 590, 3);
    titleLines.forEach((line, lineIndex) => context.fillText(line, 76, 205 + lineIndex * 52));
    const descriptionTop = 225 + titleLines.length * 52;
    context.fillStyle = "#1c1612";
    context.font = "600 38px Georgia, serif";
    const description = product.shortDescription || `Discover ${product.title}, thoughtfully published by MagentaPress.`;
    const lines = wrapCanvasText(context, description, 590, 12);
    lines.forEach((line, lineIndex) => context.fillText(line, 76, descriptionTop + 55 + lineIndex * 52));
    context.fillStyle = "#695950";
    context.font = "21px 'Courier New', monospace";
    context.fillText(`${product.language.toUpperCase()}  ·  MAGENTA PRESS`, 76, 1000);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function spineTexture(product: ProductSummary, color: string, onLoad?: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 1024;
  const context = canvas.getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, 128, 1024);
  context.save();
  context.translate(70, 950);
  context.rotate(-Math.PI / 2);
  context.fillStyle = "#f7eddf";
  context.font = "28px Georgia, serif";
  context.fillText(product.title.slice(0, 48), 0, 0);
  context.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (product.spineImage) {
    const art = new Image();
    art.crossOrigin = "anonymous";
    art.onload = () => {
      context.drawImage(art, 0, 0, canvas.width, canvas.height);
      texture.needsUpdate = true;
      onLoad?.();
    };
    texture.addEventListener("dispose", () => { art.onload = null; });
    art.src = imageUrl(product.spineImage);
  }
  return texture;
}

export function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(128, 128, 4, 128, 128, 126);
  gradient.addColorStop(0, "rgba(41, 25, 20, .32)");
  gradient.addColorStop(0.5, "rgba(41, 25, 20, .12)");
  gradient.addColorStop(1, "rgba(41, 25, 20, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}
