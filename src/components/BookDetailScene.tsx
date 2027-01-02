"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BOOK_DEPTH, BOOK_HEIGHT, BOOK_WIDTH, SPINE_COLORS, pageTexture, shadowTexture, spineTexture } from "@/components/bookTextures";
import type { ProductSummary } from "@/types";
import { imageUrl } from "@/lib/image-url";

type BookDetailSceneProps = {
  product: ProductSummary;
  opened: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  onUnavailable: () => void;
};

export default function BookDetailScene(props: BookDetailSceneProps) {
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
    root.add(new THREE.Mesh(
      new THREE.BoxGeometry(BOOK_WIDTH - 0.07, BOOK_HEIGHT - 0.07, BOOK_DEPTH),
      [edgeMaterial, edgeMaterial, paperMaterial, paperMaterial, paperMaterial, paperMaterial]
    ));

    const back = new THREE.Mesh(new THREE.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, 0.045), backMaterial);
    back.position.z = -BOOK_DEPTH / 2 - 0.027;
    root.add(back);

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, BOOK_HEIGHT, BOOK_DEPTH + 0.07),
      [backMaterial, new THREE.MeshStandardMaterial({ map: spineTexture(product, cloth), roughness: 0.8 }), backMaterial, backMaterial, backMaterial, backMaterial]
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
    loader.load(imageUrl(product.image), texture => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      coverMaterial.map = texture;
      coverMaterial.color.set(0xffffff);
      coverMaterial.needsUpdate = true;
    }, undefined, () => {
      // The cloth-colored cover remains as a usable fallback if an image fails.
    });

    let mobile = false;
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      mobile = width < 560;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = mobile ? 8.6 : 9.6;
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
        dragRotation = THREE.MathUtils.clamp(dragRotation + (event.clientX - pointerDown.lastX) * 0.006, -0.8, 0.8);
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
      const scale = THREE.MathUtils.lerp(root.scale.x, state.opened ? (mobile ? 0.82 : 0.95) : 1.04, ease);
      root.scale.setScalar(scale);
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, (state.opened ? 0.06 : product.spineImage ? 0.34 : -0.24) + floatRotation + dragRotation, ease);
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
