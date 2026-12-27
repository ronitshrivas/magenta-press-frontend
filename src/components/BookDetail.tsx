"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronDown, Heart, Minus, Plus, RotateCw, Share2, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { usdMinor, formatProductPrice, formatMoney } from "@/lib/commerce";
import * as THREE from "three";
import { BOOK_DEPTH, BOOK_HEIGHT, BOOK_WIDTH, SPINE_COLORS, pageTexture, shadowTexture, spineTexture } from "@/components/bookTextures";
import type { Product, ProductSummary } from "@/types";
import { imageUrl, coverUrl } from "@/lib/image-url";

type BookDetailSceneProps = {
  product: ProductSummary;
  opened: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  onUnavailable: () => void;
};

function BookDetailScene(props: BookDetailSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      props.onUnavailable();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.touchAction = "pan-y";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(0, 0.1, 9.6);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xfff7e9, 0x49362f, 1.5));
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.6);
    keyLight.position.set(-3, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdca2b4, 0.65);
    rimLight.position.set(5, 1, -3);
    scene.add(rimLight);

    const shadowMap = shadowTexture();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.8 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.4, -1.42, -0.6);
    scene.add(shadow);

    const product = props.product;
    const index = Number(product.id.replace(/\D/g, "") || "0");
    const root = new THREE.Group();
    const cloth = SPINE_COLORS[index % SPINE_COLORS.length];
    const paperMaterial = new THREE.MeshStandardMaterial({ color: 0xeee5d7, roughness: 0.94 });
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 1 });
    const backMaterial = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.78 });
    const backCoverMaterial = new THREE.MeshBasicMaterial({ color: cloth, toneMapped: false });
    root.add(new THREE.Mesh(
      new THREE.BoxGeometry(BOOK_WIDTH - 0.07, BOOK_HEIGHT - 0.07, BOOK_DEPTH),
      [edgeMaterial, edgeMaterial, paperMaterial, paperMaterial, paperMaterial, paperMaterial]
    ));

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, 0.045),
      [backMaterial, backMaterial, backMaterial, backMaterial, backMaterial, backCoverMaterial]
    );
    back.position.z = -BOOK_DEPTH / 2 - 0.027;
    root.add(back);

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, BOOK_HEIGHT, BOOK_DEPTH + 0.07),
      [new THREE.MeshStandardMaterial({ map: spineTexture(product, cloth), roughness: 0.8 }), backMaterial, backMaterial, backMaterial, backMaterial, backMaterial]
    );
    spine.position.x = -BOOK_WIDTH / 2 + 0.015;
    root.add(spine);

    const leftPage = new THREE.MeshBasicMaterial({ map: pageTexture(product, index, "title"), side: THREE.FrontSide, toneMapped: false });
    const rightPage = new THREE.MeshBasicMaterial({ map: pageTexture(product, index, "description"), side: THREE.FrontSide, toneMapped: false });
    const rightReadingPage = new THREE.Mesh(new THREE.PlaneGeometry(BOOK_WIDTH - 0.1, BOOK_HEIGHT - 0.1), rightPage);
    rightReadingPage.position.z = BOOK_DEPTH / 2 + 0.003;
    root.add(rightReadingPage);

    const hinge = new THREE.Group();
    hinge.position.set(-BOOK_WIDTH / 2, 0, BOOK_DEPTH / 2 + 0.04);
    const coverMaterial = new THREE.MeshBasicMaterial({ color: cloth, toneMapped: false });
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, 0.05),
      [backMaterial, backMaterial, backMaterial, backMaterial, coverMaterial, backMaterial]
    );
    cover.position.x = BOOK_WIDTH / 2;
    hinge.add(cover);
    const leftReadingPage = new THREE.Mesh(new THREE.PlaneGeometry(BOOK_WIDTH - 0.09, BOOK_HEIGHT - 0.09), leftPage);
    leftReadingPage.position.set(BOOK_WIDTH / 2, 0, -0.03);
    leftReadingPage.rotation.y = Math.PI;
    hinge.add(leftReadingPage);
    root.add(hinge);
    scene.add(root);

    const loader = new THREE.TextureLoader();
    loader.load(coverUrl(product), texture => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      coverMaterial.map = texture;
      coverMaterial.color.set(0xffffff);
      coverMaterial.needsUpdate = true;
      const applyBackCover = (backTexture: THREE.Texture, mirror: boolean) => {
        if (disposed) { backTexture.dispose(); return; }
        backTexture.colorSpace = THREE.SRGBColorSpace;
        backTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        if (mirror) {
          backTexture.wrapS = THREE.RepeatWrapping;
          backTexture.repeat.x = -1;
          backTexture.offset.x = 1;
        }
        backCoverMaterial.map = backTexture;
        backCoverMaterial.color.set(0xffffff);
        backCoverMaterial.needsUpdate = true;
      };
      if (product.backImage) {
        loader.load(imageUrl(product.backImage), backTexture => applyBackCover(backTexture, false));
      } else {
        applyBackCover(texture.clone(), true);
      }
    }, undefined, () => {
      // The cloth-colored cover remains as a usable fallback if an image fails.
    });

    let mobile = false;
    let stageAspect = 1;
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      mobile = width < 560;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      stageAspect = camera.aspect;
      camera.position.z = mobile ? 7.6 : 8.5;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    let dragRotation = 0;
    let pointerDown: { id: number; x: number; y: number; lastX: number; dragged: boolean } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, dragged: false };
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pointerDown || pointerDown.id !== event.pointerId) return;
      const totalX = event.clientX - pointerDown.x;
      const totalY = event.clientY - pointerDown.y;
      if (Math.abs(totalX) + Math.abs(totalY) > 7) pointerDown.dragged = true;
      if (pointerDown.dragged && (event.pointerType === "mouse" || Math.abs(totalX) > Math.abs(totalY))) {
        dragRotation += (event.clientX - pointerDown.lastX) * 0.012;
      }
      pointerDown.lastX = event.clientX;
    };
    const endPointer = (event: PointerEvent) => {
      if (!pointerDown || pointerDown.id !== event.pointerId) return;
      pointerDown = null;
      renderer.domElement.style.cursor = "grab";
      if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
    };
    const onContextLost = (event: Event) => { event.preventDefault(); latest.current.onUnavailable(); };
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", endPointer);
    renderer.domElement.addEventListener("pointercancel", endPointer);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    let openAmount = 0;
    let visible = true;
    let frame: number | null = null;
    let previousTime = performance.now();
    const tick = (time: number) => {
      frame = null;
      if (disposed || !visible || document.hidden) return;
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      const state = latest.current;
      const ease = state.reducedMotion ? 1 : 1 - Math.exp(-delta * 6.5);
      openAmount = THREE.MathUtils.lerp(openAmount, state.opened ? 1 : 0, ease);
      hinge.rotation.y = -Math.PI * 0.955 * openAmount;

      const canFloat = !state.reducedMotion;
      const floatPhase = time * 0.00115;
      const floatY = canFloat ? Math.sin(floatPhase) * 0.11 * (1 - openAmount * 0.6) : 0;
      const floatRotation = canFloat ? Math.sin(floatPhase) * 0.12 * (1 - openAmount) : 0;
      const swingPullback = Math.sin(openAmount * Math.PI) * (mobile ? 1.0 : 2.2);
      const targetX = state.opened ? BOOK_WIDTH * 0.44 : 0;
      const targetZ = (state.opened ? 0.55 : 0.3) - swingPullback;
      root.position.x = THREE.MathUtils.lerp(root.position.x, targetX, ease);
      root.position.y = THREE.MathUtils.lerp(root.position.y, (state.opened ? -0.06 : 0) + floatY, ease);
      root.position.z = THREE.MathUtils.lerp(root.position.z, targetZ, ease);
      const scale = THREE.MathUtils.lerp(root.scale.x, state.opened ? Math.min(mobile ? 0.86 : 0.96, stageAspect * 0.57) : Math.min(1.04, stageAspect * 0.9), ease);
      root.scale.setScalar(scale);
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, (state.opened ? 0.06 : -0.24) + floatRotation + dragRotation, ease);
      root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, state.opened ? -0.04 : -0.06, ease);
      root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, canFloat ? Math.sin(floatPhase) * 0.01 : 0, ease);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    const syncPlayback = () => {
      const shouldRun = visible && !document.hidden && !disposed;
      if (shouldRun && frame === null) {
        previousTime = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
    };
    const intersectionObserver = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true;
      syncPlayback();
    }, { rootMargin: "80px" });
    intersectionObserver.observe(host);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();
    props.onReady();

    return () => {
      disposed = true;
      if (frame !== null) cancelAnimationFrame(frame);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", endPointer);
      renderer.domElement.removeEventListener("pointercancel", endPointer);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      const textures = new Set<THREE.Texture>();
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => {
          Object.values(material).forEach(value => { if (value instanceof THREE.Texture) textures.add(value); });
          material.dispose();
        });
      });
      textures.forEach(texture => texture.dispose());
      shadowMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [props.product]);

  return <div ref={hostRef} className="book-detail-canvas" aria-hidden="true" />;
}

// Complete responsive page. The existing 3D renderer above remains self-contained.
type BookDetailProps = {
  product: Product;
  formatLabel?: string;
  description?: string;
  sampleHref?: string;
  /** Connect your real quantity-aware cart operation to enable the quantity selector. */
  onAddToBag?: (product: ProductSummary, quantity: number) => void | Promise<void>;
};

export default function BookDetail(props: BookDetailProps) {
  return <BookDetailContent key={props.product.id} {...props} />;
}

function BookDetailContent({
  product, formatLabel, description, sampleHref, onAddToBag,
}: BookDetailProps) {
  const { addToCart, toggleWishlist, wishlist, currency, setCurrency } = useStore();
  const id = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const addingRef = useRef(false);
  const [opened, setOpened] = useState(false);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const saved = wishlist.includes(product.id);
  const inStock = product.availability === "available";
  const descriptionIntro = description?.trim().split(/\r?\n+/).map(line => line.trim()).find(line => line && line !== product.title);
  const synopsis = product.shortDescription?.trim() || (descriptionIntro
    ? descriptionIntro.length > 240 ? `${descriptionIntro.slice(0, 237).trimEnd()}…` : descriptionIntro
    : "");
  const meta = [formatLabel, product.language].filter(Boolean);
  const availabilityLabel =
    currency === "USD" && usdMinor(product) == null ? "USD unavailable" : inStock ? "In stock" : product.availability === "preorder" ? "Pre-order" : "Out of stock";

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  async function purchase() {
    if (!inStock || addingRef.current) return;
    addingRef.current = true;
    setAdding(true);
    setCartError("");
    setCartMessage("");
    try {
      if (onAddToBag) await onAddToBag(product, quantity);
      else await addToCart(product);
      setCartMessage("Added to your bag.");
    } catch (error) {
      setCartError(error instanceof Error ? error.message : "Could not add this book. Please try again.");
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }

  async function shareBook() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, text: `Discover ${product.title}`, url });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2000);
      } else {
        window.prompt("Copy the link to this book", url);
      }
    } catch {
      // A dismissed native share sheet does not need an error message.
    }
  }

  const previewAvailable = ready && !unavailable;

  return (
    <main className="mp-book-detail" aria-labelledby={`${id}-title`}>
      <style>{BOOK_DETAIL_CSS}</style>
      <div className="mp-bd-container">
        <nav className="mp-bd-breadcrumb" aria-label="Breadcrumb">
          <Link href="/shop/books"><ArrowLeft size={16} aria-hidden="true" /> Books</Link>
          <span className="mp-bd-breadcrumb-separator" aria-hidden="true">/</span>
          <span className="mp-bd-current" aria-current="page">{product.title}</span>
        </nav>

        <div className="mp-bd-layout">
          <section className="mp-bd-visual" aria-label="Book preview">
            <div className="mp-bd-stage" ref={stageRef}>
              {!unavailable && (
                <div className={`mp-bd-scene ${ready ? "is-ready" : ""}`}>
                  <BookDetailScene
                    product={product}
                    opened={opened}
                    reducedMotion={reducedMotion}
                    onReady={() => setReady(true)}
                    onUnavailable={() => { setUnavailable(true); setOpened(false); }}
                  />
                </div>
              )}
              {(!ready || unavailable) && (
                <div className="mp-bd-fallback">
                  <Image src={coverUrl(product)} alt={`Cover of ${product.title}`}
                    fill sizes="(max-width: 767px) 180px, 300px" priority
                    className="mp-bd-cover-image" />
                </div>
              )}
            </div>
            {previewAvailable && (
              <div className="mp-bd-preview-controls">
                <div className="mp-bd-view-switch" role="group" aria-label="Book view">
                  <button type="button" aria-pressed={!opened} onClick={() => setOpened(false)}>Cover</button>
                  <button type="button" aria-pressed={opened} onClick={() => setOpened(true)}><BookOpen size={16} aria-hidden="true" /> Open book</button>
                </div>
                <span className="mp-bd-drag-hint"><RotateCw size={16} aria-hidden="true" /> Drag to rotate</span>
              </div>
            )}
          </section>

          <section className="mp-bd-info">
            <header className="mp-bd-heading">
              <h1 id={`${id}-title`}>{product.title}</h1>
              {product.author && <p className="mp-bd-author">{product.author}</p>}
              {meta.length > 0 && <p className="mp-bd-meta">{meta.join(" · ")}</p>}
            </header>

            <div className="mp-bd-price-row">
              <span className="mp-bd-price-stack">
                <span className="mp-bd-price">{formatProductPrice(product)}</span>
                {product.mrp != null && product.mrp * 100 > product.priceMinor && <del className="mp-bd-mrp">MRP {formatMoney(Math.round(product.mrp * 100), product.currency)}</del>}
              </span>
              <div className="mp-bd-price-controls">
                <span className={`mp-bd-stock ${inStock ? "is-available" : ""}`}>
                  <span className="mp-bd-stock-dot" aria-hidden="true" />{availabilityLabel}
                </span>
                <div className="mp-bd-currency-toggle" role="group" aria-label="Display price in">
                  <button type="button" aria-pressed={currency === "INR"} onClick={() => setCurrency("INR")}>₹ INR</button>
                  <button type="button" aria-pressed={currency === "USD"} onClick={() => setCurrency("USD")}>$ USD</button>
                </div>
              </div>
            </div>
            {synopsis && <p className="mp-bd-synopsis">{synopsis}</p>}
            {product.shippingNote?.trim() && <p className="mp-bd-shipping-note"><strong>Shipping:</strong> {product.shippingNote.trim()}</p>}

            <div className="mp-bd-purchase">
              {onAddToBag && (
                <div className="mp-bd-quantity" role="group" aria-label="Quantity">
                  <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1 || adding}
                    onClick={() => setQuantity(value => Math.max(1, value - 1))}><Minus size={17} aria-hidden="true" /></button>
                  <output aria-live="polite">{quantity}</output>
                  <button type="button" aria-label="Increase quantity" disabled={adding}
                    onClick={() => setQuantity(value => value + 1)}><Plus size={17} aria-hidden="true" /></button>
                </div>
              )}
              <button type="button" className="mp-bd-primary" disabled={!inStock || adding} onClick={purchase}>
                <ShoppingBag size={19} strokeWidth={1.7} aria-hidden="true" />
                {adding ? "Adding…" : inStock ? "Add to bag" : availabilityLabel}
              </button>
            </div>
            <div className="mp-bd-social-actions">
              <button
                type="button"
                className="mp-bd-secondary mp-bd-action-button"
                onClick={() => void toggleWishlist(product.id)}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
              >
                <Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
                {saved ? "Saved to wishlist" : "Save to wishlist"}
              </button>
              <button type="button" className="mp-bd-secondary mp-bd-action-button" onClick={() => void shareBook()}>
                {shareCopied ? <Check size={18} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
                {shareCopied ? "Link copied" : "Share book"}
              </button>
            </div>
            {cartMessage && <p className="mp-bd-feedback" role="status">{cartMessage}</p>}
            {cartError && <p className="mp-bd-error" role="alert">{cartError}</p>}

            {sampleHref && (
              <Link className="mp-bd-secondary" href={sampleHref}>
                <BookOpen size={19} aria-hidden="true" /> Read a sample
              </Link>
            )}

            <div className="mp-bd-accordions">
              <details>
                <summary>Book details <ChevronDown size={18} aria-hidden="true" /></summary>
                <div className="mp-bd-detail-body">
                  <dl>
                    {product.author && <div><dt>Author</dt><dd>{product.author}</dd></div>}
                    {product.publisher && <div><dt>Publisher</dt><dd>{product.publisher}</dd></div>}
                    {product.language && <div><dt>Language</dt><dd>{product.language}</dd></div>}
                    {formatLabel && <div><dt>Format</dt><dd>{formatLabel}</dd></div>}
                    {product.edition && <div><dt>Edition</dt><dd>{product.edition}</dd></div>}
                    {product.pages != null && <div><dt>Pages</dt><dd>{product.pages}</dd></div>}
                    {product.isbn13 && <div><dt>ISBN-13</dt><dd>{product.isbn13}</dd></div>}
                    {product.isbn10 && <div><dt>ISBN-10</dt><dd>{product.isbn10}</dd></div>}
                    {product.productCode && <div><dt>Product code</dt><dd>{product.productCode}</dd></div>}
                    {product.sku && product.sku !== product.productCode && <div><dt>SKU</dt><dd>{product.sku}</dd></div>}
                    {product.series && <div><dt>Series</dt><dd>{product.series}</dd></div>}
                    {product.seriesCode && <div><dt>Series code</dt><dd>{product.seriesCode}</dd></div>}
                    {product.collection && <div><dt>Collection</dt><dd>{product.collection}</dd></div>}
                  </dl>
                </div>
              </details>
              <details>
                <summary>Shipping &amp; delivery <ChevronDown size={18} aria-hidden="true" /></summary>
                <div className="mp-bd-detail-body">
                  <Link href="/page/shipping-and-delivery-policy">View shipping and delivery policy</Link>
                </div>
              </details>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

const BOOK_DETAIL_CSS = `
.mp-book-detail {
  --bd-bg:var(--bg); --bd-ink:#26211d; --bd-muted:#6a6056;
  --bd-brand:var(--wine); --bd-hover:var(--wine); --bd-line:var(--line);
  --bd-border:var(--border); --bd-success:#39773b;
  background:var(--bd-bg); color:var(--bd-ink);
  font-family:var(--font-sans), system-ui, sans-serif; width:100%;
}
.mp-book-detail *, .mp-book-detail *::before, .mp-book-detail *::after { box-sizing:border-box }
.mp-book-detail a { color:inherit;text-decoration:none }
.mp-book-detail button { font:inherit;cursor:pointer;color:inherit }
.mp-book-detail :is(button,a,summary):focus-visible { outline:2px solid var(--bd-brand);outline-offset:3px }
.mp-bd-container { max-width:1440px;margin:0 auto;padding:24px clamp(24px,4vw,64px) 36px }
.mp-bd-breadcrumb { display:flex;align-items:center;gap:10px;min-width:0;font-size:13px;color:var(--bd-muted);margin-bottom:24px }
.mp-bd-breadcrumb a { display:inline-flex;align-items:center;gap:7px;color:var(--bd-brand);font-weight:600;min-height:44px;flex-shrink:0 }
.mp-bd-breadcrumb a:hover { text-decoration:underline }
.mp-bd-current { overflow:hidden;text-overflow:ellipsis;white-space:nowrap }
.mp-bd-layout { display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:clamp(32px,5vw,80px);align-items:start }
.mp-bd-visual { min-width:0;position:sticky;top:16px;align-self:start }
.mp-bd-stage { position:relative;display:grid;place-items:center;width:100%;height:clamp(250px,53vh,510px);isolation:isolate }
.mp-bd-scene { position:absolute;inset:0;opacity:0 }
.mp-bd-scene.is-ready { opacity:1 }
.mp-bd-scene .book-detail-canvas { width:100%;height:100%;min-height:0;display:block }
.mp-bd-scene canvas { display:block;width:100%!important;height:100%!important;max-width:100% }
.mp-bd-fallback { position:relative;height:82%;width:min(68%,300px);filter:drop-shadow(8px 12px 10px #42332625) }
.mp-bd-cover-image { object-fit:contain;object-position:center }
.mp-bd-preview-controls { display:flex;justify-content:center;align-items:center;gap:16px;flex-wrap:wrap;margin:8px 0 0 }
.mp-bd-view-switch { display:inline-flex;align-items:stretch;border:1px solid var(--bd-border);border-radius:8px;overflow:visible }
.mp-bd-view-switch button { min-height:44px;padding:0 17px;border:0;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:600 }
.mp-bd-view-switch button:first-child { border-radius:7px 0 0 7px }
.mp-bd-view-switch button:last-child { border-radius:0 7px 7px 0 }
.mp-bd-view-switch button[aria-pressed="true"] { background:var(--bd-brand);color:#fff }
.mp-bd-drag-hint { display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--bd-muted);white-space:nowrap }
.mp-bd-info { min-width:0;display:flex;flex-direction:column;gap:16px }
.mp-bd-heading h1 { margin:0;font-family:var(--font-editorial), Georgia, serif;font-weight:400;letter-spacing:-.02em;line-height:1.12;font-size:clamp(28px,3.4vw,48px);overflow-wrap:break-word }
.mp-bd-author { color:var(--bd-brand);font-weight:500;font-size:16px;margin:10px 0 0;line-height:1.4 }
.mp-bd-meta { color:var(--bd-muted);font-size:14px;line-height:1.5;margin:6px 0 0 }
.mp-bd-price-row { border-top:1px solid var(--bd-line);border-bottom:1px solid var(--bd-line);padding:13px 0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap }
.mp-bd-price-controls { display:flex;align-items:center;justify-content:flex-end;gap:12px;min-width:0 }
.mp-bd-currency-toggle { display:inline-flex;align-items:center;gap:2px;padding:3px;border:1px solid var(--bd-line);border-radius:999px;background:transparent;flex:none }
.mp-bd-currency-toggle button { min-height:30px;padding:0 9px;border:0;border-radius:999px;background:transparent;color:var(--bd-muted);font-size:11px;font-weight:600;white-space:nowrap }
.mp-bd-currency-toggle button[aria-pressed="true"] { background:var(--bd-brand);color:#fff }
.mp-bd-price-stack { display:flex;flex-direction:column;align-items:flex-start;gap:3px }
.mp-bd-price { font-family:var(--font-sans), system-ui, sans-serif;font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.15 }
.mp-bd-mrp { color:var(--bd-muted);font-size:12px;font-weight:400;line-height:1.2 }
.mp-bd-stock { display:inline-flex;align-items:center;gap:7px;color:var(--bd-muted);font-size:13px;font-weight:500;border-left:1px solid var(--bd-line);padding-left:18px }
.mp-bd-stock-dot { width:8px;height:8px;border-radius:50%;background:#9b7961;flex:none }
.mp-bd-stock.is-available .mp-bd-stock-dot { background:var(--bd-success) }
.mp-bd-synopsis { margin:0;color:var(--bd-muted);font-size:15px;line-height:1.55;white-space:pre-line }
.mp-bd-shipping-note { margin:-6px 0 0;padding:10px 12px;border-left:2px solid var(--bd-brand);background:rgb(112 27 63 / .05);color:var(--bd-ink);font-size:13px;line-height:1.5;white-space:pre-line }
.mp-bd-purchase { display:flex;align-items:stretch;gap:12px;min-width:0 }
.mp-bd-quantity { flex:0 0 auto;display:flex;align-items:center;border:1px solid var(--bd-border);border-radius:8px;overflow:visible }
.mp-bd-quantity button { width:44px;min-height:46px;display:grid;place-items:center;background:transparent;border:0 }
.mp-bd-quantity button:disabled { opacity:.4;cursor:not-allowed }
.mp-bd-quantity output { min-width:38px;text-align:center;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums }
.mp-bd-primary,.mp-book-detail .mp-bd-secondary { display:flex;align-items:center;justify-content:center;gap:9px;min-height:48px;border-radius:8px;padding:10px 18px;font-size:15px;font-weight:600;line-height:1.3;text-align:center }
.mp-bd-primary { flex:1;min-width:0;background:var(--bd-brand);border:1px solid var(--bd-brand);color:#fff!important }
.mp-bd-primary:hover:not(:disabled) { background:var(--bd-hover) }
.mp-bd-primary:disabled { opacity:.65;cursor:not-allowed }
.mp-book-detail .mp-bd-secondary { border:1px solid var(--bd-brand);color:var(--bd-brand);background:transparent }
.mp-bd-secondary:hover { background:#f0e0e7 }
.mp-bd-social-actions { display:flex;gap:10px;flex-wrap:wrap }
.mp-book-detail .mp-bd-action-button { min-height:44px;flex:1;padding:9px 12px;font-size:13px }
.mp-bd-feedback,.mp-bd-error { font-size:13px;line-height:1.4;margin:0 }
.mp-bd-feedback { color:var(--bd-success) } .mp-bd-error { color:#9b2539 }
.mp-bd-accordions { border-top:1px solid var(--bd-line);margin-top:4px }
.mp-bd-accordions details { border-bottom:1px solid var(--bd-line) }
.mp-bd-accordions summary { display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;min-height:48px;padding:8px 0;list-style:none;font-size:15px;font-weight:600 }
.mp-bd-accordions summary::-webkit-details-marker { display:none }
.mp-bd-accordions details[open] summary svg { transform:rotate(180deg) }
.mp-bd-detail-body { color:var(--bd-muted);font-size:14px;line-height:1.6;padding:0 0 16px;overflow-wrap:anywhere }
.mp-bd-detail-body p { margin:0 0 14px;white-space:pre-line }
.mp-bd-detail-body dl { margin:0;display:grid;gap:8px }
.mp-bd-detail-body dl div { display:grid;grid-template-columns:90px minmax(0,1fr);gap:8px }
.mp-bd-detail-body dt { font-weight:600;color:var(--bd-ink) }
.mp-bd-detail-body dd { margin:0 }
.mp-bd-detail-body a { color:var(--bd-brand);text-decoration:underline;text-underline-offset:3px }
@media(max-width:1023px) and (min-width:768px) {
  .mp-bd-layout {gap:24px}
  .mp-bd-preview-controls {gap:10px}
  .mp-bd-drag-hint {font-size:11px}
}
@media(max-width:767px) {
  .mp-bd-container { padding:8px 20px 22px }
  .mp-bd-breadcrumb { margin-bottom:4px }
  .mp-bd-current,.mp-bd-breadcrumb-separator { display:none }
  .mp-bd-layout { grid-template-columns:minmax(0,1fr);gap:20px }
  .mp-bd-visual { position:static }
  .mp-bd-stage {height:clamp(190px,29svh,255px)}
  .mp-bd-fallback { width:min(50%,175px);height:88% }
  .mp-bd-preview-controls { margin:4px 0 0;gap:10px;justify-content:center }
  .mp-bd-view-switch button { min-height:44px;padding:0 12px;font-size:12px }
  .mp-bd-drag-hint {font-size:11px;gap:4px}
  .mp-bd-info {gap:12px}
  .mp-bd-heading h1 {font-size:var(--type-book-title);line-height:var(--leading-book)}
  .mp-bd-author {font-size:16px;margin-top:8px}
  .mp-bd-meta {font-size:14px;margin-top:4px}
  .mp-bd-price-row {padding:11px 0;gap:14px}
  .mp-bd-price {font-size:24px}
  .mp-bd-stock {padding-left:14px;font-size:13px}
  .mp-bd-synopsis {font-size:16px;line-height:1.58}
  .mp-bd-purchase {gap:8px;flex-wrap:wrap}
  .mp-bd-quantity button {width:40px}
  .mp-bd-quantity output {min-width:30px}
  .mp-bd-primary,.mp-book-detail .mp-bd-secondary {min-height:48px;font-size:var(--type-button);padding-inline:12px}
  .mp-book-detail .mp-bd-action-button {font-size:14px}
  .mp-bd-accordions summary {min-height:48px;font-size:15px}
  .mp-bd-accordions {margin-top:2px}
}
@media(max-width:360px) {
  .mp-bd-container {padding-inline:16px}
  .mp-bd-drag-hint {font-size:11px}
  .mp-bd-view-switch button {padding-inline:9px;font-size:12px}
  .mp-bd-stage {height:200px}
}
@media(min-width:768px) and (max-height:760px) {
  .mp-bd-container {padding-top:12px;padding-bottom:20px}
  .mp-bd-breadcrumb {margin-bottom:12px}
  .mp-bd-info {gap:12px}
  .mp-bd-stage {height:clamp(220px,48vh,390px)}
  .mp-bd-heading h1 {font-size:clamp(30px,3vw,42px)}
  .mp-bd-price-row {padding:10px 0}
}
@media(prefers-reduced-motion:no-preference) {
  .mp-book-detail button,.mp-book-detail a {transition:background-color .15s ease,color .15s ease,border-color .15s ease}
}
`;
