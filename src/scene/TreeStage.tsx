import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GiftItem, PolaroidPhoto, TreeConfig } from '../types';
import { buildArtisanGiftMesh, getGiftDims } from './GiftBuilder';
import { buildPolaroidMesh } from './PolaroidBuilder';
import { buildTreeScene, BuiltTreeResult } from './TreeBuilder';
import { worldPointToTreeCoords } from './treeMath';
import { buildWinterBackdrop } from './WinterBackdrop';

export interface TreeStageHandle {
  /**
   * Raycasts a screen coordinate onto the 3D tree surface and returns (heightRatio, angle).
   * If the pointer misses the tree silhouette, returns a front-facing default spot.
   */
  projectDropPoint: (clientX: number, clientY: number) => { heightRatio: number; angle: number };
  /** Triggers a snowglobe flurry swirl on the 3D snow */
  shakeSnow: (impulseX?: number, impulseY?: number, intensity?: number) => void;
}

export interface HoveredSceneItem {
  kind: 'gift' | 'polaroid';
  id: string;
  label: string;
  from?: string;
  to?: string;
  x: number;
  y: number;
}

interface TreeStageProps {
  config: TreeConfig;
  polaroids: PolaroidPhoto[];
  gifts: GiftItem[];
  selectedPolaroidId: string | null;
  autoRotate: boolean;
  onSelectPolaroid: (id: string) => void;
  onSelectGift: (gift: GiftItem) => void;
  onHoverItem?: (item: HoveredSceneItem | null) => void;
}

export const TreeStage = forwardRef<TreeStageHandle, TreeStageProps>(function TreeStage(
  { config, polaroids, gifts, selectedPolaroidId, autoRotate, onSelectPolaroid, onSelectGift, onHoverItem },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const treeAnchorRef = useRef<THREE.Group | null>(null);
  const polaroidsAnchorRef = useRef<THREE.Group | null>(null);
  const giftsAnchorRef = useRef<THREE.Group | null>(null);

  const builtTreeRef = useRef<BuiltTreeResult | null>(null);
  const backdropShakeRef = useRef<((ix?: number, iy?: number, intensity?: number) => void) | null>(null);
  const textureLoaderRef = useRef<THREE.TextureLoader>(new THREE.TextureLoader());

  const callbacksRef = useRef({ onSelectPolaroid, onSelectGift, onHoverItem, gifts, polaroids });
  callbacksRef.current = { onSelectPolaroid, onSelectGift, onHoverItem, gifts, polaroids };

  const hoveredIdRef = useRef<{ kind: 'gift' | 'polaroid'; id: string } | null>(null);

  const lightsStyleRef = useRef(config.lights);
  lightsStyleRef.current = config.lights;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useImperativeHandle(ref, () => ({
    projectDropPoint(clientX: number, clientY: number) {
      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      const hitMesh = builtTreeRef.current?.hitMesh;

      if (renderer && camera && hitMesh) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(hitMesh, false);
        if (hits.length > 0) {
          return worldPointToTreeCoords(hits[0].point);
        }
      }

      // Fallback: place on the camera-facing front side of the tree
      const cam = cameraRef.current;
      const frontAngle = cam ? Math.atan2(cam.position.z, cam.position.x) : Math.PI / 2;
      const jitter = (Math.random() - 0.5) * 0.7;
      return {
        heightRatio: 0.34 + Math.random() * 0.34,
        angle: frontAngle + jitter,
      };
    },
    shakeSnow(impulseX = 0, impulseY = 1, intensity = 1.2) {
      backdropShakeRef.current?.(impulseX, impulseY, intensity);
    },
  }));

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const isMobile = window.innerWidth < 768;
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const getFramedDistance = (a: number) => (a < 0.75 ? 14.6 : a < 1.0 ? 13.0 : 11.8);
    const camPreset = new URLSearchParams(window.location.search).get('cam');

    const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 65);
    if (camPreset === 'polaroid') {
      camera.position.set(3.2, 2.15, 0.9);
    } else {
      camera.position.set(0.35, 2.48, getFramedDistance(aspect));
    }
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Minimal falling snow with multi-depth parallax & snowglobe shake physics
    const backdrop = buildWinterBackdrop();
    backdropShakeRef.current = backdrop.shake;
    scene.add(backdrop.group);

    // Phone shake detector via DeviceMotionEvent (accelerometers on mobile)
    let lastAcc: { x: number; y: number; z: number } | null = null;
    let lastShakeMs = 0;
    const onDeviceMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration ?? e.accelerationIncludingGravity;
      if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;
      const ax = acc.x ?? 0;
      const ay = acc.y ?? 0;
      const az = acc.z ?? 0;

      if (lastAcc) {
        const delta = Math.abs(ax - lastAcc.x) + Math.abs(ay - lastAcc.y) + Math.abs(az - lastAcc.z);
        const now = performance.now();
        if (delta > 11.5 && now - lastShakeMs > 260) {
          lastShakeMs = now;
          const intensity = Math.min(2.2, (delta - 8) / 14);
          backdrop.shake(Math.max(-2, Math.min(2, ax * 0.25)), Math.max(-2, Math.min(2, ay * 0.25)), intensity);
        }
      }
      lastAcc = { x: ax, y: ay, z: az };
    };
    window.addEventListener('devicemotion', onDeviceMotion, { passive: true });

    // Soft studio reflection environment on desktop (skipped on mobile to keep GPU/TBT snappy)
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    if (!isMobile) {
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.66;
    }

    // Clean Dark Studio Lighting: warm golden key + cool rim following camera azimuth
    const hemi = new THREE.HemisphereLight('#e8f0f6', '#16211e', 0.94);
    scene.add(hemi);

    const lightRig = new THREE.Group();
    const keyLight = new THREE.DirectionalLight('#ffebc9', 1.75);
    keyLight.position.set(4.5, 8.0, 5.4);
    lightRig.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#c5d8e6', 0.58);
    fillLight.position.set(-4.8, 3.8, 3.2);
    lightRig.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#d4e6f2', 0.85);
    rimLight.position.set(-3.2, 5.6, -5.2);
    lightRig.add(rimLight);
    scene.add(lightRig);

    // Warm golden underglow + soft feathered contact shadow on the snow beneath the tree
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 512;
    aoCanvas.height = 512;
    const aoCtx = aoCanvas.getContext('2d')!;
    const aoGrad = aoCtx.createRadialGradient(256, 256, 18, 256, 256, 248);
    aoGrad.addColorStop(0, 'rgba(6, 12, 18, 0.52)');
    aoGrad.addColorStop(0.32, 'rgba(8, 16, 24, 0.32)');
    aoGrad.addColorStop(0.62, 'rgba(10, 20, 30, 0.12)');
    aoGrad.addColorStop(1, 'rgba(10, 20, 30, 0)');
    aoCtx.fillStyle = aoGrad;
    aoCtx.fillRect(0, 0, 512, 512);
    const aoTex = new THREE.CanvasTexture(aoCanvas);

    const aoFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 4.8),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
    );
    aoFloor.rotation.x = -Math.PI / 2;
    aoFloor.position.y = 0.001;
    scene.add(aoFloor);

    // Subtle warm golden light pool on the snow around the gifts
    const warmPool = new THREE.PointLight('#ffca78', 1.6, 5.8, 1.5);
    warmPool.position.set(0, 1.4, 0.8);
    scene.add(warmPool);

    const plinthRing = new THREE.Mesh(
      new THREE.RingGeometry(1.94, 1.96, 96),
      new THREE.MeshBasicMaterial({ color: '#e8d8b4', transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = 0.003;
    scene.add(plinthRing);

    // Track normalized pointer coordinates for parallax + live 3D hover cue on gifts & Polaroids
    const pointer = { x: 0, y: 0 };
    const hoverRaycaster = new THREE.Raycaster();
    let isPointerDown = false;

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

      if (isPointerDown) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }

      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      hoverRaycaster.setFromCamera(ndc, camera);

      const pHits = hoverRaycaster.intersectObjects(polaroidsAnchor.children, true);
      if (pHits.length > 0) {
        const pid = pHits[0].object.userData?.polaroidId as string | undefined;
        if (pid) {
          const found = callbacksRef.current.polaroids.find((p) => p.id === pid);
          hoveredIdRef.current = { kind: 'polaroid', id: pid };
          renderer.domElement.style.cursor = 'pointer';
          callbacksRef.current.onHoverItem?.({
            kind: 'polaroid',
            id: pid,
            label: found?.caption || 'Polaroid 3D',
            x: e.clientX,
            y: e.clientY,
          });
          return;
        }
      }

      const gHits = hoverRaycaster.intersectObjects(giftsAnchor.children, true);
      if (gHits.length > 0) {
        const gid = gHits[0].object.userData?.giftId as string | undefined;
        if (gid) {
          const found = callbacksRef.current.gifts.find((g) => g.id === gid);
          hoveredIdRef.current = { kind: 'gift', id: gid };
          renderer.domElement.style.cursor = 'pointer';
          callbacksRef.current.onHoverItem?.({
            kind: 'gift',
            id: gid,
            label: found?.from || 'Regalo',
            from: found?.from || 'Amigo',
            to: found?.to || '',
            x: e.clientX,
            y: e.clientY,
          });
          return;
        }
      }

      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        renderer.domElement.style.cursor = 'grab';
        callbacksRef.current.onHoverItem?.(null);
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Subtle sunlit floating dust motes in the conservatory air
    const moteCount = 48;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2 * 3.1;
      const rad = 1.4 + (i % 7) * 0.36;
      motePositions[i * 3] = Math.cos(a) * rad;
      motePositions[i * 3 + 1] = 0.4 + ((i * 0.37) % 3.6);
      motePositions[i * 3 + 2] = Math.sin(a) * rad;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: '#d8b774',
      size: 0.032,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Anchors
    const treeAnchor = new THREE.Group();
    const polaroidsAnchor = new THREE.Group();
    const giftsAnchor = new THREE.Group();
    scene.add(treeAnchor, polaroidsAnchor, giftsAnchor);
    treeAnchorRef.current = treeAnchor;
    polaroidsAnchorRef.current = polaroidsAnchor;
    giftsAnchorRef.current = giftsAnchor;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 16.5;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.485;
    if (camPreset === 'polaroid') {
      controls.target.set(0.28, 1.98, 0.65);
      controls.autoRotate = false;
    } else {
      controls.target.set(0, aspect < 0.75 ? 1.92 : 2.02, 0);
      controls.autoRotate = autoRotateRef.current;
    }
    controls.autoRotateSpeed = 0.45;
    controls.update();
    controlsRef.current = controls;

    // Click detection (distinguish click vs orbit drag)
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      isPointerDown = false;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);

      // Priority 1: Polaroids
      const pHits = raycaster.intersectObjects(polaroidsAnchor.children, true);
      if (pHits.length > 0) {
        const hitObj = pHits[0].object;
        const pid = hitObj.userData?.polaroidId as string | undefined;
        if (pid) {
          callbacksRef.current.onSelectPolaroid(pid);
          return;
        }
      }

      // Priority 2: Gifts
      const gHits = raycaster.intersectObjects(giftsAnchor.children, true);
      if (gHits.length > 0) {
        const hitObj = gHits[0].object;
        const gid = hitObj.userData?.giftId as string | undefined;
        if (gid) {
          const found = callbacksRef.current.gifts.find((g) => g.id === gid);
          if (found) callbacksRef.current.onSelectGift(found);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer with responsive portrait/landscape camera framing
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const nextAspect = w / h;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      controls.autoRotate = camPreset === 'polaroid' ? false : autoRotateRef.current;
      controls.update();

      // Keep the 3-point light rig aligned gently with the camera azimuth
      lightRig.rotation.y = Math.atan2(camera.position.x, camera.position.z);

      // Update multi-layer winter night parallax (stars, moon, mountains, village, falling snow)
      backdrop.update(t, pointer.x, pointer.y);

      motes.rotation.y = t * 0.04;
      motes.position.y = Math.sin(t * 0.45) * 0.08;

      // Gentle fairy-light twinkle / candle breath
      const built = builtTreeRef.current;
      if (built) {
        const mode = lightsStyleRef.current;
        for (const item of built.lightSprites) {
          const speed = mode === 'twinkle' ? 3.4 : mode === 'candle' ? 2.1 : 1.3;
          const amp = mode === 'twinkle' ? 0.38 : mode === 'candle' ? 0.24 : 0.14;
          const wave = Math.sin(t * speed + item.phase);
          item.sprite.scale.setScalar(item.baseScale * (1 + wave * amp));
          (item.sprite.material as THREE.SpriteMaterial).opacity = Math.max(
            0.2,
            item.baseOpacity * (0.85 + wave * amp)
          );
        }

        // Subtle topper rotation
        built.topperGroup.rotation.y = Math.sin(t * 0.5) * 0.14;
      }

      // Gentle pendulum sway on hanging 3D Polaroid card (supporting branch stays anchored to tree)
      for (const child of polaroidsAnchor.children) {
        const phase = (child.userData.phase as number) ?? 0;
        const baseScale = (child.userData.baseScale as number) ?? child.scale.x;
        child.userData.baseScale = baseScale;
        const isHovered =
          hoveredIdRef.current?.kind === 'polaroid' &&
          hoveredIdRef.current.id === child.userData.polaroidId;
        const targetScale = baseScale * (isHovered ? 1.1 : 1.0);
        child.scale.setScalar(THREE.MathUtils.lerp(child.scale.x, targetScale, 0.16));

        const swingTarget = (child.userData.swingTarget as THREE.Object3D | undefined) ?? child;
        const baseX = (child.userData.baseRotX as number) ?? -0.22;
        const baseZ = (child.userData.baseRotZ as number) ?? 0;
        swingTarget.rotation.z = baseZ + Math.sin(t * 1.15 + phase) * 0.028;
        swingTarget.rotation.x = baseX + Math.cos(t * 0.85 + phase) * 0.012;
      }

      // Smooth hover lift & scale cue on 3D gift boxes
      for (const child of giftsAnchor.children) {
        if (child.userData.baseY === undefined) child.userData.baseY = child.position.y;
        if (child.userData.baseScale === undefined) child.userData.baseScale = child.scale.x;
        const baseY = child.userData.baseY as number;
        const baseScale = child.userData.baseScale as number;
        const isHovered =
          hoveredIdRef.current?.kind === 'gift' && hoveredIdRef.current.id === child.userData.giftId;
        const targetScale = baseScale * (isHovered ? 1.11 : 1.0);
        const targetY = baseY + (isHovered ? 0.055 : 0);
        child.scale.setScalar(THREE.MathUtils.lerp(child.scale.x, targetScale, 0.18));
        child.position.y = THREE.MathUtils.lerp(child.position.y, targetY, 0.18);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('devicemotion', onDeviceMotion);
      backdropShakeRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      backdrop.dispose();
      aoTex.dispose();
      envTex?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild sculpted tree whenever TreeConfig or Polaroid positions change (so ornaments avoid Polaroid zones)
  useEffect(() => {
    const anchor = treeAnchorRef.current;
    if (!anchor) return;
    anchor.clear();
    const built = buildTreeScene(config, polaroids);
    builtTreeRef.current = built;
    anchor.add(built.group);
  }, [config, polaroids]);

  // Rebuild 3D Polaroids whenever photos, foliage style, or selection change
  useEffect(() => {
    const anchor = polaroidsAnchorRef.current;
    if (!anchor) return;
    anchor.clear();
    for (const photo of polaroids) {
      const mesh = buildPolaroidMesh(
        photo,
        textureLoaderRef.current,
        photo.id === selectedPolaroidId,
        config.foliage,
        config.snow
      );
      anchor.add(mesh);
    }
  }, [polaroids, selectedPolaroidId, config.foliage, config.snow]);

  // Rebuild wrapped gifts under the tree with collision-free concentric rings + natural second-tier stacking
  useEffect(() => {
    const anchor = giftsAnchorRef.current;
    if (!anchor) return;
    anchor.clear();

    interface PlacedGift {
      x: number;
      y: number;
      z: number;
      rad: number;
      topY: number;
      hasStack: boolean;
    }

    const groundPlaced: PlacedGift[] = [];
    const upperPlaced: PlacedGift[] = [];

    // Slight scale adjustment when there are dozens of gifts so 100+ gifts form a lush, readable pile
    const crowdScale = gifts.length > 35 ? 0.78 : gifts.length > 16 ? 0.88 : 1.0;

    for (let idx = 0; idx < gifts.length; idx++) {
      const gift = gifts[idx];
      const dims = getGiftDims(gift.shape);
      const footprint = dims.footprint * crowdScale;
      const height = dims.h * crowdScale;

      // For large gift piles (> 14), stack roughly 1 in 3 new gifts cleanly on top of an unoccupied ground gift
      let stacked = false;
      if (gifts.length > 14 && idx >= 12 && idx % 3 === 0) {
        const support = groundPlaced.find((g) => !g.hasStack && g.rad >= footprint * 0.92);
        if (support) {
          const stackScale = crowdScale * 0.82;
          const stackRad = dims.footprint * stackScale;
          const overlapsUpper = upperPlaced.some(
            (u) => Math.hypot(u.x - support.x, u.z - support.z) < u.rad + stackRad + 0.04
          );
          if (!overlapsUpper) {
            support.hasStack = true;
            const rotY = -gift.angle + 0.78;
            const entry: PlacedGift = {
              x: support.x,
              y: support.topY + 0.004,
              z: support.z,
              rad: stackRad,
              topY: support.topY + dims.h * stackScale,
              hasStack: true,
            };
            upperPlaced.push(entry);
            anchor.add(
              buildArtisanGiftMesh(gift, {
                x: entry.x,
                y: entry.y,
                z: entry.z,
                rotY,
                scale: stackScale,
              })
            );
            stacked = true;
          }
        }
      }
      if (stacked) continue;

      // Ground placement: pack cleanly in collision-free spiral rings around the tree base
      let angle = gift.angle;
      let radius = Math.max(1.42, gift.radius);
      let placed = false;

      for (let attempt = 0; attempt < 220; attempt++) {
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const collides = groundPlaced.some(
          (p) => Math.hypot(p.x - x, p.z - z) < p.rad + footprint + 0.045
        );
        if (!collides) {
          const entry: PlacedGift = {
            x,
            y: 0,
            z,
            rad: footprint,
            topY: height,
            hasStack: false,
          };
          groundPlaced.push(entry);
          anchor.add(
            buildArtisanGiftMesh(gift, {
              x,
              y: 0,
              z,
              rotY: -angle + 0.45 + (idx % 5) * 0.14,
              scale: crowdScale,
            })
          );
          placed = true;
          break;
        }
        // Step tangentially along the current ring, then expand outward to the next ring
        const angularStep = (footprint * 2 + 0.06) / Math.max(1.2, radius);
        angle += angularStep;
        if (attempt > 0 && attempt % 14 === 0) {
          radius += footprint * 1.45;
        }
      }

      if (!placed) {
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        anchor.add(buildArtisanGiftMesh(gift, { x, y: 0, z, rotY: -angle, scale: crowdScale }));
      }
    }
  }, [gifts]);

  return <div ref={containerRef} className="stage-wrap" />;
});

export default TreeStage;
