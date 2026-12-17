import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GiftItem, GiftRibbon, GiftWrap } from '../types';

const WRAP_STYLES: Record<
  GiftWrap,
  { base: string; grain: string; roughness: number; metalness: number }
> = {
  linen: { base: '#ece7db', grain: '#d7d0c0', roughness: 0.9, metalness: 0.0 },
  kraft: { base: '#c5ab8b', grain: '#ab8e6c', roughness: 0.93, metalness: 0.0 },
  spruce: { base: '#1c3c2f', grain: '#132a20', roughness: 0.82, metalness: 0.04 },
  crimson: { base: '#9b3327', grain: '#7b251c', roughness: 0.76, metalness: 0.05 },
  brass: { base: '#c7a25c', grain: '#aa8542', roughness: 0.34, metalness: 0.76 },
};

const RIBBON_STYLES: Record<GiftRibbon, { hex: string; roughness: number; metalness: number }> = {
  crimson: { hex: '#9e3326', roughness: 0.42, metalness: 0.14 },
  brass: { hex: '#c8a158', roughness: 0.28, metalness: 0.82 },
  cream: { hex: '#f4efe4', roughness: 0.52, metalness: 0.05 },
  spruce: { hex: '#19372a', roughness: 0.48, metalness: 0.1 },
};

const paperTexCache = new Map<string, THREE.CanvasTexture>();
let giftShadowTex: THREE.CanvasTexture | null = null;

function getGiftShadowTexture(): THREE.CanvasTexture {
  if (giftShadowTex) return giftShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, 'rgba(22, 26, 22, 0.34)');
  g.addColorStop(0.55, 'rgba(22, 26, 22, 0.14)');
  g.addColorStop(1, 'rgba(22, 26, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  giftShadowTex = new THREE.CanvasTexture(canvas);
  return giftShadowTex;
}

function getPaperTexture(wrap: GiftWrap): THREE.CanvasTexture {
  const cached = paperTexCache.get(wrap);
  if (cached) return cached;

  const s = WRAP_STYLES[wrap];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = s.base;
  ctx.fillRect(0, 0, size, size);

  // Subtle ribbed/linen paper texture
  ctx.strokeStyle = s.grain;
  for (let i = 0; i < size; i += 4) {
    ctx.globalAlpha = i % 8 === 0 ? 0.22 : 0.1;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  for (let i = 0; i < size; i += 7) {
    ctx.globalAlpha = 0.09;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  paperTexCache.set(wrap, tex);
  return tex;
}

/**
 * Creates a sculpted 3D pleated satin bow (4 graceful arched ribbon loops + 2 flowing tails + knot + wax seal).
 */
function buildSculptedBow(ribMat: THREE.Material, widthScale: number): THREE.Group {
  const bow = new THREE.Group();

  const makeRibbonLoop = (angleY: number, length: number, height: number, tiltZ: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.005, 0),
      new THREE.Vector3(length * 0.48, height * 1.05, 0.015),
      new THREE.Vector3(length, height * 0.52, 0),
      new THREE.Vector3(length * 0.55, 0.01, -0.015),
      new THREE.Vector3(0, 0.004, 0),
    ]);
    const tube = new THREE.TubeGeometry(curve, 24, 0.018 * widthScale, 8, false);
    tube.scale(1, 0.48, 1.85);
    const mesh = new THREE.Mesh(tube, ribMat);
    mesh.rotation.y = angleY;
    mesh.rotation.z = tiltZ;
    mesh.castShadow = true;
    return mesh;
  };

  // 4 layered satin bow loops
  bow.add(makeRibbonLoop(0.18, 0.125 * widthScale, 0.072 * widthScale, 0.08));
  bow.add(makeRibbonLoop(Math.PI - 0.18, 0.125 * widthScale, 0.072 * widthScale, -0.08));
  bow.add(makeRibbonLoop(-0.55, 0.105 * widthScale, 0.056 * widthScale, 0.05));
  bow.add(makeRibbonLoop(Math.PI + 0.55, 0.105 * widthScale, 0.056 * widthScale, -0.05));

  // 2 draped satin tails cascading gently across the lid
  const makeTail = (dirX: number, dirZ: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.012, 0),
      new THREE.Vector3(dirX * 0.06, 0.022, dirZ * 0.06),
      new THREE.Vector3(dirX * 0.14, 0.006, dirZ * 0.12),
    ]);
    const geo = new THREE.TubeGeometry(curve, 14, 0.015 * widthScale, 6, false);
    geo.scale(1, 0.28, 1.5);
    const tail = new THREE.Mesh(geo, ribMat);
    tail.castShadow = true;
    return tail;
  };
  bow.add(makeTail(0.85, 0.72), makeTail(-0.78, 0.8));

  // Center knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026 * widthScale, 14, 14), ribMat);
  knot.scale.set(1.15, 0.72, 1.15);
  knot.position.y = 0.015;
  bow.add(knot);

  // Embossed wax seal stamped right beside the knot
  const sealMat = new THREE.MeshStandardMaterial({
    color: '#9e3326',
    roughness: 0.38,
    metalness: 0.12,
  });
  const sealDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.029, 0.01, 20), sealMat);
  sealDisc.position.set(0.042 * widthScale, 0.006, 0.042 * widthScale);
  const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 8, 20), sealMat);
  sealRim.rotation.x = Math.PI / 2;
  sealRim.position.set(0.042 * widthScale, 0.011, 0.042 * widthScale);
  bow.add(sealDisc, sealRim);

  return bow;
}

export function getGiftDims(shape: GiftItem['shape']): { w: number; h: number; d: number; footprint: number } {
  if (shape === 'tall') return { w: 0.32, h: 0.44, d: 0.32, footprint: 0.25 };
  if (shape === 'wide') return { w: 0.48, h: 0.24, d: 0.36, footprint: 0.31 };
  return { w: 0.38, h: 0.32, d: 0.38, footprint: 0.28 };
}

/**
 * Builds an artisan beveled gift box with textured linen/kraft paper,
 * crisp overlapping lid, satin cross-ribbons, sculpted multi-loop bow, wax seal, and paper tag.
 */
export function buildArtisanGiftMesh(
  gift: GiftItem,
  placement?: { x: number; y: number; z: number; rotY: number; scale?: number }
): THREE.Group {
  const group = new THREE.Group();
  group.userData = { kind: 'gift', giftId: gift.id };

  const dims = getGiftDims(gift.shape);

  const wrapStyle = WRAP_STYLES[gift.wrap] ?? WRAP_STYLES.linen;
  const ribbonStyle = RIBBON_STYLES[gift.ribbon] ?? RIBBON_STYLES.crimson;
  const paperTex = getPaperTexture(gift.wrap);

  const boxMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    bumpMap: paperTex,
    bumpScale: 0.006,
    roughness: wrapStyle.roughness,
    metalness: wrapStyle.metalness,
  });

  const ribMat = new THREE.MeshPhysicalMaterial({
    color: ribbonStyle.hex,
    roughness: ribbonStyle.roughness,
    metalness: ribbonStyle.metalness,
    clearcoat: 0.22,
    clearcoatRoughness: 0.35,
  });

  // Beveled main box body
  const bodyH = dims.h - 0.055;
  const bodyGeo = new RoundedBoxGeometry(dims.w, bodyH, dims.d, 4, 0.018);
  const body = new THREE.Mesh(bodyGeo, boxMat);
  body.position.y = bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData = { kind: 'gift', giftId: gift.id };
  group.add(body);

  // Separate crisp overhanging beveled lid
  const lidH = 0.072;
  const lidGeo = new RoundedBoxGeometry(dims.w + 0.024, lidH, dims.d + 0.024, 4, 0.016);
  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = dims.h - lidH / 2;
  lid.castShadow = true;
  lid.receiveShadow = true;
  lid.userData = { kind: 'gift', giftId: gift.id };
  group.add(lid);

  // Subtle dark shadow groove under the lid lip
  const groove = new THREE.Mesh(
    new THREE.BoxGeometry(dims.w + 0.006, 0.008, dims.d + 0.006),
    new THREE.MeshBasicMaterial({ color: '#161e19', transparent: true, opacity: 0.14 })
  );
  groove.position.y = dims.h - lidH - 0.002;
  group.add(groove);

  // Crisp flat satin cross-ribbons hugging the box
  const ribW = 0.044;
  const r1 = new THREE.Mesh(
    new RoundedBoxGeometry(dims.w + 0.032, dims.h + 0.01, ribW, 2, 0.005),
    ribMat
  );
  r1.position.y = dims.h / 2 + 0.002;
  r1.castShadow = true;
  r1.userData = { kind: 'gift', giftId: gift.id };

  const r2 = new THREE.Mesh(
    new RoundedBoxGeometry(ribW, dims.h + 0.01, dims.d + 0.032, 2, 0.005),
    ribMat
  );
  r2.position.y = dims.h / 2 + 0.002;
  r2.castShadow = true;
  r2.userData = { kind: 'gift', giftId: gift.id };
  group.add(r1, r2);

  // Sculpted 3D pleated bow on top
  const bow = buildSculptedBow(ribMat, Math.min(1.15, (dims.w + dims.d) * 1.25));
  bow.position.y = dims.h + 0.005;
  group.add(bow);

  // Tiny cream paper gift tag resting diagonally on the lid
  const tag = new THREE.Mesh(
    new RoundedBoxGeometry(0.085, 0.005, 0.052, 2, 0.002),
    new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.88 })
  );
  tag.position.set(-dims.w * 0.24, dims.h + 0.008, dims.d * 0.22);
  tag.rotation.y = 0.42;
  group.add(tag);

  // Soft feathered contact shadow directly under ground-level gift boxes
  if (!placement || placement.y <= 0.01) {
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(dims.w * 1.9, dims.d * 1.9),
      new THREE.MeshBasicMaterial({
        map: getGiftShadowTexture(),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    group.add(contactShadow);
  }

  // Place naturally around the base (or stacked cleanly on top of a supporting gift)
  if (placement) {
    group.position.set(placement.x, placement.y, placement.z);
    group.rotation.y = placement.rotY;
    if (placement.scale) group.scale.setScalar(placement.scale);
  } else {
    group.position.set(Math.cos(gift.angle) * gift.radius, 0, Math.sin(gift.angle) * gift.radius);
    group.rotation.y = -gift.angle + 0.45;
  }

  return group;
}
