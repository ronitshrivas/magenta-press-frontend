"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BOOK_DEPTH, BOOK_HEIGHT, BOOK_WIDTH, SPINE_COLORS, pageTexture, shadowTexture, spineTexture } from "@/components/bookTextures";
import type { ProductSummary } from "@/types";
import { imageUrl } from "@/lib/image-url";

type LivingBookSceneProps = {
  products: ProductSummary[];
  active: number;
  slowConnection: boolean;
  phase: 0 | 1 | 2 | 3;
  opened: boolean;
  playing: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
  onReady: () => void;
  onUnavailable: () => void;
};

type BookRig = {
  root: THREE.Group;
  hinge: THREE.Group;
  coverMaterial: THREE.MeshBasicMaterial;
  backCoverMaterial: THREE.MeshBasicMaterial;
  leftPage: THREE.MeshBasicMaterial;
  rightPage: THREE.MeshBasicMaterial;
  openAmount: number;
  flipSpin: number;
};

export default function LivingBookScene(props: LivingBookSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const rigsRef = useRef<BookRig[]>([]);
  const updatePagesRef = useRef<() => void>(() => {});
  const loadCoverRef = useRef<(index: number) => void>(() => {});
  latest.current = props;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !props.products.length) return;
    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      props.onUnavailable();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.touchAction = "pan-y";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0.08, 8.5);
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
      new THREE.PlaneGeometry(8.5, 3.2),
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.8 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, -1.32, -0.8);
    scene.add(shadow);

    const loader = new THREE.TextureLoader();
    const rigs: BookRig[] = props.products.map((product, index) => {
      const root = new THREE.Group();
      root.userData.bookIndex = index;
      const cloth = SPINE_COLORS[index % SPINE_COLORS.length];
      const paperMaterial = new THREE.MeshStandardMaterial({ color: 0xeee5d7, roughness: 0.94 });
      const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 1 });
      const backMaterial = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.78 });
      const pageBlock = new THREE.Mesh(
        new THREE.BoxGeometry(BOOK_WIDTH - 0.07, BOOK_HEIGHT - 0.07, BOOK_DEPTH),
        [edgeMaterial, edgeMaterial, paperMaterial, paperMaterial, paperMaterial, paperMaterial]
      );
      root.add(pageBlock);

      const backCoverMaterial = new THREE.MeshBasicMaterial({ color: cloth, toneMapped: false });
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, 0.045),
        [backMaterial, backMaterial, backMaterial, backMaterial, backMaterial, backCoverMaterial]
      );
      back.position.z = -BOOK_DEPTH / 2 - 0.027;
      root.add(back);

      const spineMap = spineTexture(product, cloth, () => { hasRendered = false; });
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, BOOK_HEIGHT, BOOK_DEPTH + 0.07),
        [backMaterial, new THREE.MeshStandardMaterial({ map: spineMap, roughness: 0.8 }), backMaterial, backMaterial, backMaterial, backMaterial]
      );
      spine.position.x = -BOOK_WIDTH / 2 + 0.015;
      root.add(spine);

      const leftPage = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide, toneMapped: false });
      const rightPage = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide, toneMapped: false });
      const rightReadingPage = new THREE.Mesh(new THREE.PlaneGeometry(BOOK_WIDTH - 0.1, BOOK_HEIGHT - 0.1), rightPage);
      rightReadingPage.position.z = BOOK_DEPTH / 2 + 0.003;
      root.add(rightReadingPage);

      const hinge = new THREE.Group();
      hinge.position.set(-BOOK_WIDTH / 2, 0, BOOK_DEPTH / 2 + 0.04);
      const coverMaterial = new THREE.MeshBasicMaterial({ color: cloth, toneMapped: false });
      const cover = new THREE.Mesh(new THREE.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, 0.05), backMaterial);
      cover.position.x = BOOK_WIDTH / 2;
      hinge.add(cover);
      const coverArtwork = new THREE.Mesh(new THREE.PlaneGeometry(BOOK_WIDTH - 0.035, BOOK_HEIGHT - 0.035), coverMaterial);
      coverArtwork.position.set(BOOK_WIDTH / 2, 0, 0.026);
      hinge.add(coverArtwork);
      const leftReadingPage = new THREE.Mesh(new THREE.PlaneGeometry(BOOK_WIDTH - 0.09, BOOK_HEIGHT - 0.09), leftPage);
      leftReadingPage.position.set(BOOK_WIDTH / 2, 0, -0.03);
      leftReadingPage.rotation.y = Math.PI;
      hinge.add(leftReadingPage);
      root.add(hinge);
      scene.add(root);

      return { root, hinge, coverMaterial, backCoverMaterial, leftPage, rightPage, openAmount: 0, flipSpin: 0 };
    });
    rigsRef.current = rigs;

    const loadedCovers = new Set<number>();
    const coverQueue: number[] = [];
    let loadingCover: number | null = null;
    let processCoverQueue = () => {};
    const queueCover = (index: number) => {
      if (disposed || index < 0 || index >= props.products.length || loadedCovers.has(index) || loadingCover === index || coverQueue.includes(index)) return;
      coverQueue.push(index);
      processCoverQueue();
    };
    processCoverQueue = () => {
      if (disposed || loadingCover !== null) return;
      const index = coverQueue.shift();
      if (index === undefined) return;
      loadingCover = index;
      const product = props.products[index];
      loader.load(imageUrl(product.image), texture => {
        loadingCover = null;
        if (disposed) { texture.dispose(); return; }
        loadedCovers.add(index);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        rigs[index].coverMaterial.map = texture;
        rigs[index].coverMaterial.color.set(0xffffff);
        rigs[index].coverMaterial.needsUpdate = true;
        const applyBackCover = (backTexture: THREE.Texture, mirror: boolean) => {
          if (disposed) { backTexture.dispose(); return; }
          backTexture.colorSpace = THREE.SRGBColorSpace;
          backTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          if (mirror) {
            backTexture.wrapS = THREE.RepeatWrapping;
            backTexture.repeat.x = -1;
            backTexture.offset.x = 1;
          }
          rigs[index].backCoverMaterial.map = backTexture;
          rigs[index].backCoverMaterial.color.set(0xffffff);
          rigs[index].backCoverMaterial.needsUpdate = true;
        };
        if (product.backImage) {
          loader.load(imageUrl(product.backImage), backTexture => applyBackCover(backTexture, false));
        } else {
          applyBackCover(texture.clone(), true);
        }
        if (latest.current.active === index) latest.current.onReady();
        processCoverQueue();
      }, undefined, () => {
        loadingCover = null;
        if (latest.current.active === index) {
          coverQueue.length = 0;
          latest.current.onUnavailable();
          return;
        }
        processCoverQueue();
      });
    };
    const loadVisibleCovers = (active: number) => {
      coverQueue.length = 0;
      queueCover(active);
      if (!latest.current.slowConnection && props.products.length > 1) {
        queueCover((active - 1 + props.products.length) % props.products.length);
        queueCover((active + 1) % props.products.length);
      }
    };
    loadCoverRef.current = loadVisibleCovers;
    loadVisibleCovers(props.active);

    updatePagesRef.current = () => {
      const state = latest.current;
      const rig = rigs[state.active];
      const product = state.products[state.active];
      if (!rig || !product) return;
      const oldLeft = rig.leftPage.map;
      const oldRight = rig.rightPage.map;
      rig.leftPage.map = pageTexture(product, state.active, "title");
      rig.rightPage.map = pageTexture(product, state.active, "description");
      rig.leftPage.needsUpdate = true;
      rig.rightPage.needsUpdate = true;
      oldLeft?.dispose();
      oldRight?.dispose();
    };
    updatePagesRef.current();

    let mobile = false;
    let sizeMultiplier = 1.75;
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      mobile = window.innerWidth < 800;
      sizeMultiplier = mobile ? 1.12 : 1.75;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = mobile ? 8.8 : 10.3;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { id: number; x: number; y: number; lastX: number; lastY: number; dragged: boolean } | null = null;
    let dragRotation = 0;
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, dragged: false };
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pointerDown || pointerDown.id !== event.pointerId) return;
      const totalX = event.clientX - pointerDown.x;
      const totalY = event.clientY - pointerDown.y;
      if (Math.abs(totalX) + Math.abs(totalY) > 7) pointerDown.dragged = true;
      if (pointerDown.dragged && (event.pointerType === "mouse" || Math.abs(totalX) > Math.abs(totalY))) {
        dragRotation += (event.clientX - pointerDown.lastX) * 0.009;
      }
      pointerDown.lastX = event.clientX;
      pointerDown.lastY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!pointerDown || pointerDown.id !== event.pointerId) return;
      const wasDragged = pointerDown.dragged;
      pointerDown = null;
      renderer.domElement.style.cursor = "grab";
      if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
      if (wasDragged) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(rigs.map(rig => rig.root), true)[0];
      if (!hit) return;
      let object: THREE.Object3D | null = hit.object;
      while (object && typeof object.userData.bookIndex !== "number") object = object.parent;
      if (object) latest.current.onSelect(object.userData.bookIndex);
    };
    const onPointerCancel = () => { pointerDown = null; renderer.domElement.style.cursor = "grab"; };
    const onContextLost = (event: Event) => { event.preventDefault(); latest.current.onUnavailable(); };
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerCancel);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    let visible = true;
    let frame: number | null = null;
    let previousTime = performance.now();
    let previousActive = latest.current.active;
    let hasRendered = false;
    const tick = (time: number) => {
      frame = null;
      if (disposed || !visible || document.hidden) return;
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      const state = latest.current;
      if (state.active !== previousActive) {
        previousActive = state.active;
        dragRotation = 0;
        const incoming = rigs[state.active];
        if (incoming && !state.reducedMotion) {
          // Queue one full 360 turn that the tick loop eases back to rest.
          incoming.flipSpin = Math.PI * 2;
        }
      }
      const positionEase = state.reducedMotion ? 1 : 1 - Math.exp(-delta * 7);
      const openEase = state.reducedMotion ? 1 : 1 - Math.exp(-delta * 7.5);
      const flipEase = state.reducedMotion ? 1 : 1 - Math.exp(-delta * 4.2);
      const canFloat = state.playing && !state.reducedMotion && !state.opened;
      const count = state.products.length;
      const half = count / 2;
      // Track whether anything moved enough to be worth a redraw this frame.
      let moved = false;
      for (let index = 0; index < rigs.length; index++) {
        const rig = rigs[index];
        let offset = index - state.active;
        if (offset > half) offset -= count;
        if (offset < -half) offset += count;
        const distance = Math.abs(offset);
        const isActive = offset === 0;
        const isOpen = isActive && state.opened;
        let targetX = offset * BOOK_WIDTH * 1.08 * sizeMultiplier;
        let targetY = -distance * 0.12 * sizeMultiplier;
        let targetZ = -distance * 0.9;
        let targetScale = Math.max(0.5, 1 - distance * 0.2) * sizeMultiplier;
        if (isActive) {
          const swingPullback = Math.sin(rig.openAmount * Math.PI) * (mobile ? 1.1 : 2.7);
          targetX = isOpen ? BOOK_WIDTH * 0.46 * sizeMultiplier : 0;
          targetY = isOpen ? -0.08 * sizeMultiplier : (state.phase === 1 ? 0.09 * sizeMultiplier : 0);
          targetZ = (isOpen ? 0.9 : 0.6) - swingPullback;
          targetScale = (isOpen ? (mobile ? 0.85 : 1) : (state.phase === 3 ? 0.92 : 1.09)) * sizeMultiplier;
        }
        rig.root.visible = !state.opened || isActive;
        const floatPhase = time * 0.00115 + index * 0.65;
        const floatY = canFloat ? Math.sin(floatPhase) * (isActive ? (mobile ? 0.22 : 0.14) : (mobile ? 0.12 : 0.075)) * sizeMultiplier : 0;
        const floatRotation = canFloat ? Math.sin(floatPhase) * (isActive ? (mobile ? 0.21 : 0.165) : 0.065) : 0;

        const prevX = rig.root.position.x;
        const prevY = rig.root.position.y;
        const prevZ = rig.root.position.z;
        const prevScale = rig.root.scale.x;
        const prevRotY = rig.root.rotation.y;
        const prevOpen = rig.openAmount;

        rig.root.position.x = THREE.MathUtils.lerp(prevX, targetX, positionEase);
        rig.root.position.y = THREE.MathUtils.lerp(prevY, targetY + floatY, positionEase);
        rig.root.position.z = THREE.MathUtils.lerp(prevZ, targetZ, positionEase);
        const scale = THREE.MathUtils.lerp(prevScale, targetScale, positionEase);
        rig.root.scale.setScalar(scale);
        // Ease any queued 360 flip back to rest; only the active, closed book spins.
        if (isActive && !isOpen && rig.flipSpin !== 0) {
          rig.flipSpin = THREE.MathUtils.lerp(rig.flipSpin, 0, flipEase);
          if (Math.abs(rig.flipSpin) < 0.002) rig.flipSpin = 0;
        } else if (!isActive || isOpen) {
          rig.flipSpin = 0;
        }
        const closedRotation = state.products[index].spineImage ? 0.34 : canFloat ? 0.04 : -0.28;
        const baseRotation = isActive ? (isOpen ? 0.06 : closedRotation) : -offset * 0.19;
        const targetRotation = baseRotation + floatRotation + (isActive ? dragRotation : 0) + rig.flipSpin;
        rig.root.rotation.y = THREE.MathUtils.lerp(prevRotY, targetRotation, positionEase);
        rig.root.rotation.x = THREE.MathUtils.lerp(rig.root.rotation.x, isOpen ? -0.04 : -0.07, positionEase);
        rig.root.rotation.z = THREE.MathUtils.lerp(rig.root.rotation.z, canFloat ? Math.sin(floatPhase) * (isActive ? 0.013 : 0.007) : 0, positionEase);
        rig.openAmount = THREE.MathUtils.lerp(prevOpen, isOpen ? 1 : 0, openEase);
        rig.hinge.rotation.y = -Math.PI * 0.955 * rig.openAmount;

        if (!moved && (
          Math.abs(rig.root.position.x - prevX) > 1e-4 ||
          Math.abs(rig.root.position.y - prevY) > 1e-4 ||
          Math.abs(rig.root.position.z - prevZ) > 1e-4 ||
          Math.abs(rig.root.scale.x - prevScale) > 1e-4 ||
          Math.abs(rig.root.rotation.y - prevRotY) > 1e-4 ||
          Math.abs(rig.openAmount - prevOpen) > 1e-4
        )) moved = true;
      }
      // Float animation keeps the scene alive while playing; otherwise render only on change.
      if (moved || canFloat || pointerDown || !hasRendered) {
        renderer.render(scene, camera);
        hasRendered = true;
      }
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

    return () => {
      disposed = true;
      rigsRef.current = [];
      updatePagesRef.current = () => {};
      loadCoverRef.current = () => {};
      if (frame !== null) cancelAnimationFrame(frame);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerCancel);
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
  }, [props.products]);

  useEffect(() => { updatePagesRef.current(); loadCoverRef.current(props.active); }, [props.active, props.products, props.slowConnection]);

  return <div ref={hostRef} className="living-book-canvas" aria-hidden="true" />;
}
