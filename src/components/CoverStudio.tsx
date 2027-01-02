"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Box, Layers, Upload, X } from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import type { Product } from "@/types";
import styles from "./CoverStudio.module.css";

const panels = ["backImage", "spineImage", "image"] as const;
type Panel = typeof panels[number];
const names = { backImage: "Back cover", spineImage: "Spine", image: "Front cover" };
const modes = { "3D": 30, Front: 0, Spine: 90, Back: 180, Shelf: 90 };
const accept = "image/jpeg,image/png,image/webp,image/gif";
type Jacket = { url: string; bitmap: ImageBitmap };
type Props = {
  product: Product;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  setNotice: (message: string) => void;
  onJacketChange: (active: boolean) => void;
  onChange: (patch: Partial<Pick<Product, Panel>>) => void;
  upload: (file: File) => Promise<string>;
};

export function validCoverPath(path?: string | null) {
  return !path || /^(https:\/\/|\/(?!\/))[^\s]+$/.test(path);
}

async function crop(bitmap: ImageBitmap, start: number, end: number, name: string) {
  const x = Math.round(bitmap.width * start / 100);
  const width = Math.round(bitmap.width * end / 100) - x;
  if (width < 1) throw new Error("Widen the spine guides before applying.");
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 2400 / Math.max(width, bitmap.height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, x, 0, width, bitmap.height, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", .92));
  if (!blob || blob.size > 5 * 1024 * 1024) throw new Error("Could not export the panel under 5 MB.");
  return new File([blob], name + (blob.type === "image/webp" ? ".webp" : ".png"), { type: blob.type });
}

export function CoverStudio({ product, busy, setBusy, setNotice, onJacketChange, onChange, upload }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<Panel | "jacket">("jacket");
  const [jacket, setJacket] = useState<Jacket>();
  const [folds, setFolds] = useState([47, 53]);
  const [angle, setAngle] = useState(30);
  const [mode, setMode] = useState("3D");
  const drag = useRef<number | null>(null);
  const edges = [0, ...folds, 100];

  useEffect(() => () => {
    if (jacket) {
      jacket.bitmap.close();
      URL.revokeObjectURL(jacket.url);
    }
  }, [jacket]);

  function choose(panel: typeof target.current) {
    target.current = panel;
    input.current?.click();
  }

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setNotice("");
    setBusy(true);
    try { await task(); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Image upload failed."); }
    finally { setBusy(false); }
  }

  function load(file: File, panel: typeof target.current) {
    void run(async () => {
      if (!accept.split(",").includes(file.type)) throw new Error("Choose a JPEG, PNG, WebP or GIF image.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose an image up to 5 MB.");
      if (panel === "jacket") {
        const bitmap = await createImageBitmap(file);
        setJacket({ bitmap, url: URL.createObjectURL(file) });
        setFolds([47, 53]);
        onJacketChange(true);
      } else {
        onChange({ [panel]: await upload(file) });
      }
    });
  }

  function discard() {
    setJacket(undefined);
    onJacketChange(false);
    setNotice("");
  }

  function apply() {
    if (!jacket) return;
    void run(async () => {
      const patch: Partial<Record<Panel, string>> = {};
      for (const [i, panel] of panels.entries()) {
        patch[panel] = await upload(await crop(jacket.bitmap, edges[i], edges[i + 1], panel));
      }
      onChange(patch);
      discard();
    });
  }

  function path(panel: Panel) {
    const value = product[panel];
    return value && value !== "/images/placeholder.jpg" ? value : "";
  }

  function art(panel: Panel): CSSProperties {
    const i = panels.indexOf(panel);
    const width = edges[i + 1] - edges[i];
    const url = path(panel);
    if (jacket) return {
      backgroundImage: `url("${jacket.url}")`,
      backgroundSize: `${10000 / width}% 100%`,
      backgroundPosition: `${100 * edges[i] / (100 - width)}% 0`,
    };
    return url && validCoverPath(url) ? { backgroundImage: `url(${JSON.stringify(imageUrl(url))})` } : {};
  }

  function face(panel: Panel) {
    const style = art(panel);
    return <span className={styles.art} style={style}>{!style.backgroundImage &&
      (panel === "spineImage" ? product.title || "Spine" : names[panel])}</span>;
  }

  return <div className={styles.studio}>
    <input hidden type="file" ref={input} accept={accept} disabled={busy} aria-label="Artwork file" onChange={event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) load(file, target.current);
    }} />
    <div className={styles.heading}>
      <div><h3>Cover studio</h3><p>Upload a full jacket or add individual panels below.</p></div>
      <button type="button" disabled={busy} className="a-btn a-btn-rose" onClick={() => choose("jacket")}><Upload size={15} />Upload jacket</button>
    </div>
    <div className={styles.workspace}>
      <section onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault();
        if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0], "jacket");
      }}>
        <h4><Layers size={16} />Jacket layout</h4>
        <div className={styles.stage}>
          <div className={styles.jacket} style={jacket ? {
            aspectRatio: String(jacket.bitmap.width / jacket.bitmap.height),
            maxWidth: 235 * jacket.bitmap.width / jacket.bitmap.height,
            gridTemplateColumns: folds[0] + "% " + (folds[1] - folds[0]) + "% 1fr",
          } : undefined}>
            {panels.map(panel => <button type="button" key={panel} disabled={busy || !!jacket}
              aria-label={"Choose " + names[panel].toLowerCase()} onClick={() => choose(panel)}>{face(panel)}</button>)}
            {jacket && folds.map((fold, i) => {
              const min = i ? folds[0] + .5 : 5;
              const max = i ? 95 : folds[1] - .5;
              const move = (v: number) => setFolds(folds.map((f, n) => n === i ? Math.min(max, Math.max(min, v)) : f));
              return <span key={i} role="slider" aria-label={i ? "Spine end" : "Spine start"} tabIndex={0}
                aria-valuemin={min} aria-valuemax={max} aria-valuenow={fold} className={styles.guide}
                style={{ left: fold + "%" }}
                onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={e => {
                  if (busy || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const box = e.currentTarget.parentElement!.getBoundingClientRect();
                  move((e.clientX - box.left) / box.width * 100);
                }}
                onKeyDown={e => {
                  if (!busy && ["ArrowRight","ArrowLeft"].includes(e.key)) {
                    e.preventDefault();
                    move(fold + (e.key === "ArrowRight" ? .1 : -.1));
                  }
                }} />;
            })}
          </div>
        </div>
        <div className={styles.actions}>{jacket ? <>
          <button type="button" disabled={busy} onClick={discard}>Discard</button>
          <button type="button" disabled={busy} className="a-btn a-btn-rose" onClick={apply}>Apply panels</button>
        </> : <p>Back cover · Spine · Front cover</p>}</div>
      </section>
      <section>
        <h4><Box size={16} />Book preview</h4>
        <div className={styles.scene} aria-label="Drag to rotate the book"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = angle - e.clientX * 1.4;
          }}
          onPointerMove={e => {
            if (drag.current === null) return;
            setMode("");
            setAngle(drag.current + e.clientX * 1.4);
          }}
          onLostPointerCapture={() => { drag.current = null; }}>
          {mode === "Shelf" && <div className={styles.shelf} />}
          <div className={styles.book} style={{ transform: `rotateY(${angle}deg)` }}>
            <div>{face("image")}</div><div>{face("backImage")}</div><div>{face("spineImage")}</div><div />
          </div>
          <small>Drag to rotate</small>
        </div>
        <div className={styles.actions}>{Object.entries(modes).map(([name, degrees]) =>
          <button type="button" key={name} aria-pressed={mode === name} onClick={() => {
            setAngle(degrees);
            setMode(name);
          }}>{name}</button>)}</div>
      </section>
    </div>
    <h4>Separated panels</h4>
    <div className={styles.panels}>
      {[...panels].reverse().map(panel => <div key={panel}>
        <div className={styles.thumb}>{face(panel)}</div>
        <div><strong>{names[panel]}</strong>
          <button type="button" disabled={busy || !!jacket} onClick={() => choose(panel)}>{path(panel) ? "Replace" : "Upload"}</button>
        </div>
        {path(panel) && <button type="button" aria-label={"Remove " + names[panel].toLowerCase()} disabled={busy || !!jacket} onClick={() => onChange({ [panel]: "" })}><X size={15} /></button>}
        <input className="a-input" placeholder="Image URL or path" aria-label={names[panel] + " URL"}
          value={path(panel)} disabled={busy || !!jacket} aria-invalid={!validCoverPath(path(panel))}
          onChange={e => onChange({ [panel]: e.target.value.trim() })} />
      </div>)}
    </div>
    <p role="status">{busy ? "Processing artwork…" : jacket ? "Drag the two guides to the spine folds, then apply the panels." : "JPEG, PNG, WebP or GIF up to 5 MB. Only the front cover is required."}</p>
  </div>;
}
