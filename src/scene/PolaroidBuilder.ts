import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FoliageStyle, PolaroidFrameStyle, PolaroidPhoto, SnowStyle } from '../types';
import { createVolumetricBoughGeometry, getSpruceSprayTexture } from './FoliageTextures';
import { getOuterFoliageRadiusAt, TREE_BOTTOM_Y, TREE_HEIGHT } from './treeMath';

let sharedBoughGeo: THREE.BufferGeometry | null = null;
function getSharedBoughGeo(): THREE.BufferGeometry {
  if (!sharedBoughGeo) sharedBoughGeo = createVolumetricBoughGeometry();
  return sharedBoughGeo;
}

const FRAME_COLORS: Record<
  PolaroidFrameStyle,
  { hex: string; roughness: number; metalness: number; textColor: string }
> = {
  classic: { hex: '#fcfbf8', roughness: 0.78, metalness: 0.0, textColor: '#252e29' },
  cream: { hex: '#f2ebdd', roughness: 0.84, metalness: 0.0, textColor: '#3a342c' },
  linen: { hex: '#e4dfd3', roughness: 0.9, metalness: 0.0, textColor: '#252d28' },
  brass: { hex: '#cca862', roughness: 0.28, metalness: 0.82, textColor: '#1a1915' },
};

function createCaptionTexture(caption: string, bgHex: string, textColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (caption.trim()) {
    ctx.fillStyle = textColor;
    ctx.font = 'italic 500 46px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption.trim().slice(0, 26), canvas.width / 2, canvas.height / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates warm, curated Nordic winter sample Polaroid data URLs so the tree showcases
 * the 3D Polaroid frames immediately on load without any external network dependencies.
 */
export function createSamplePolaroidDataUrl(variant: 'cabin' | 'candle'): string {
  const size = 400;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'cabin') {
    // Twilight Nordic alpine sky
    const sky = ctx.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, '#1e3240');
    sky.addColorStop(0.55, '#597480');
    sky.addColorStop(0.82, '#e2be96');
    sky.addColorStop(1, '#f1e4d1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);

    // Distant snowy mountains
    ctx.fillStyle = '#3c5360';
    ctx.beginPath();
    ctx.moveTo(0, 275);
    ctx.lineTo(110, 168);
    ctx.lineTo(225, 250);
    ctx.lineTo(315, 152);
    ctx.lineTo(400, 240);
    ctx.lineTo(400, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fill();

    // Foreground snowy hill
    ctx.fillStyle = '#ebe6dc';
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.quadraticCurveTo(200, 255, 400, 300);
    ctx.lineTo(400, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fill();

    // Cozy timber cabin
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(150, 222, 98, 72);
    ctx.fillStyle = '#f5f2eb';
    ctx.beginPath();
    ctx.moveTo(132, 228);
    ctx.lineTo(199, 175);
    ctx.lineTo(266, 228);
    ctx.closePath();
    ctx.fill();

    // Glowing warm window
    ctx.fillStyle = '#ffd584';
    ctx.shadowColor = '#ffb84d';
    ctx.shadowBlur = 18;
    ctx.fillRect(184, 244, 30, 28);
    ctx.shadowBlur = 0;

    // Pine silhouettes
    ctx.fillStyle = '#183328';
    for (const [px, py, s] of [
      [74, 295, 1.0],
      [112, 305, 0.78],
      [304, 296, 1.05],
      [348, 308, 0.82],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px, py - 84 * s);
      ctx.lineTo(px - 28 * s, py);
      ctx.lineTo(px + 28 * s, py);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Cozy warm Scandinavian candlelit still life
    const bg = ctx.createRadialGradient(200, 165, 18, 200, 200, 260);
    bg.addColorStop(0, '#f3d4a0');
    bg.addColorStop(0.42, '#9a6d4b');
    bg.addColorStop(1, '#261f1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Linen table surface
    ctx.fillStyle = '#d9cfc0';
    ctx.fillRect(0, 282, size, 118);

    // Ceramic mug
    ctx.fillStyle = '#f5f1e8';
    ctx.beginPath();
    ctx.roundRect(102, 214, 74, 78, 12);
    ctx.fill();
    ctx.strokeStyle = '#f5f1e8';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(176, 250, 18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Taper candle in brass holder
    ctx.fillStyle = '#c49b52';
    ctx.fillRect(242, 272, 54, 14);
    ctx.fillRect(261, 248, 16, 28);
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(260, 152, 18, 98);

    // Warm flame glow
    ctx.fillStyle = '#fff4c8';
    ctx.shadowColor = '#ffbe55';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.ellipse(269, 134, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Little spruce sprig on table
    ctx.strokeStyle = '#1b3d2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(185, 326);
    ctx.quadraticCurveTo(235, 314, 295, 330);
    ctx.stroke();
  }

  // Subtle film-photo warm matte vignette
  const vig = ctx.createRadialGradient(200, 200, 110, 200, 200, 280);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(20,16,12,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Builds a tactile, gallery-grade 3D Polaroid photo frame ornament with:
 * - Beveled paper/brass body (RoundedBoxGeometry)
 * - Recessed photo print with glossy clearcoat sheen
 * - Handwritten-style caption on the bottom chin
 * - Miniature brushed-brass clothespin + jute twine hanging loop
 */
export function buildPolaroidMesh(
  photo: PolaroidPhoto,
  textureLoader: THREE.TextureLoader,
  isSelected: boolean,
  foliage: FoliageStyle = 'spruce',
  snow: SnowStyle = 'dusting'
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.userData = { kind: 'polaroid', polaroidId: photo.id };

  const style = FRAME_COLORS[photo.frameStyle] ?? FRAME_COLORS.classic;
  const width = 0.36;
  const height = 0.44;
  const depth = 0.012;

  // Inner hanging group offset downward so the pendulum swings naturally from the top clip
  const cardGroup = new THREE.Group();
  cardGroup.position.set(0, -height * 0.48, 0);
  pivot.add(cardGroup);

  // 1. Slim tactile 3D Polaroid cardstock body
  const frameGeo = new RoundedBoxGeometry(width, height, depth, 3, 0.0035);
  const frameMat = new THREE.MeshStandardMaterial({
    color: style.hex,
    roughness: style.roughness,
    metalness: style.metalness,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.userData = { kind: 'polaroid', polaroidId: photo.id };
  cardGroup.add(frameMesh);

  // Authentic matte dark-charcoal instant-film backing on the reverse side
  const backGeo = new THREE.PlaneGeometry(width - 0.036, height - 0.036);
  const backMat = new THREE.MeshStandardMaterial({
    color: '#2c2f2d',
    roughness: 0.92,
    metalness: 0.0,
  });
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.set(0, 0, -depth / 2 - 0.0012);
  backMesh.userData = { kind: 'polaroid', polaroidId: photo.id };
  cardGroup.add(backMesh);

  // Golden selection rim when selected
  if (isSelected) {
    const rimGeo = new RoundedBoxGeometry(width + 0.022, height + 0.022, depth * 0.74, 3, 0.008);
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#c49d56',
      emissive: '#b69150',
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.82,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.z = -0.002;
    cardGroup.add(rimMesh);
  }

  // 2. Glossy square photo print mounted in a subtle recessed well
  const photoSize = width - 0.052;
  const photoGeo = new THREE.PlaneGeometry(photoSize, photoSize);
  const photoTex = textureLoader.load(photo.dataUrl);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  photoTex.anisotropy = 4;

  const photoMat = new THREE.MeshPhysicalMaterial({
    map: photoTex,
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });
  const photoMesh = new THREE.Mesh(photoGeo, photoMat);
  photoMesh.position.set(0, 0.044, depth / 2 + 0.002);
  photoMesh.userData = { kind: 'polaroid', polaroidId: photo.id };
  cardGroup.add(photoMesh);

  // Recessed shadow hairline around photo print
  const borderGeo = new THREE.PlaneGeometry(photoSize + 0.01, photoSize + 0.01);
  const borderMat = new THREE.MeshBasicMaterial({ color: '#161b18', transparent: true, opacity: 0.16 });
  const borderMesh = new THREE.Mesh(borderGeo, borderMat);
  borderMesh.position.set(0, 0.044, depth / 2 + 0.001);
  cardGroup.add(borderMesh);

  // 3. Handwritten caption strip on the bottom chin
  const chinTex = createCaptionTexture(photo.caption, style.hex, style.textColor);
  const chinGeo = new THREE.PlaneGeometry(width - 0.028, 0.084);
  const chinMat = new THREE.MeshStandardMaterial({
    map: chinTex,
    roughness: style.roughness,
    metalness: style.metalness * 0.4,
  });
  const chinMesh = new THREE.Mesh(chinGeo, chinMat);
  chinMesh.position.set(0, -height / 2 + 0.052, depth / 2 + 0.0018);
  chinMesh.userData = { kind: 'polaroid', polaroidId: photo.id };
  cardGroup.add(chinMesh);

  // 4. Sculpted miniature brushed-brass clothespin + curved golden ornament S-hook wrapping the pine bough
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#cca55c',
    roughness: 0.24,
    metalness: 0.88,
  });
  const clipFront = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.048, 0.007, 2, 0.002), brassMat);
  clipFront.position.set(0, height / 2 + 0.004, depth / 2 + 0.003);

  const clipBack = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.048, 0.007, 2, 0.002), brassMat);
  clipBack.position.set(0, height / 2 + 0.004, -depth / 2 - 0.003);

  const springCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.032, 10), brassMat);
  springCoil.rotation.z = Math.PI / 2;
  springCoil.position.set(0, height / 2 + 0.008, 0);

  // Curved brushed-brass ornament hook arcing smoothly over the spruce twig tip (nothing sticking up awkwardly!)
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, height / 2 + 0.022, 0),
    new THREE.Vector3(0, height / 2 + 0.054, 0.006),
    new THREE.Vector3(0, height / 2 + 0.072, -0.012),
    new THREE.Vector3(0, height / 2 + 0.058, -0.036),
    new THREE.Vector3(0, height / 2 + 0.036, -0.038),
  ]);
  const brassHook = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.0036, 6, false), brassMat);

  cardGroup.add(clipFront, clipBack, springCoil, brassHook);

  const t = Math.max(0.16, Math.min(0.82, photo.heightRatio));
  const scaledHeight = height * photo.scale;
  const topY = TREE_BOTTOM_Y + t * TREE_HEIGHT + scaledHeight * 0.44;
  const topT = Math.min(0.92, (topY - TREE_BOTTOM_Y) / TREE_HEIGHT);
  // Nestled snugly right inside the parted spruce pocket (zero awkward extension!)
  const hangR = getOuterFoliageRadiusAt(topT) - 0.032;

  const posX = Math.cos(photo.angle) * hangR;
  const posZ = Math.sin(photo.angle) * hangR;
  pivot.position.set(posX, topY, posZ);

  // Matching feathered spruce bough spray cradling the top hook seamlessly
  const boughMat = new THREE.MeshStandardMaterial({
    map: getSpruceSprayTexture(foliage, snow),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  });
  const anchorBough = new THREE.Mesh(getSharedBoughGeo(), boughMat);
  anchorBough.position.set(0, 0.06, -0.44);
  anchorBough.rotation.set(0.14, 0, 0);
  anchorBough.scale.set(0.58, 0.58, 0.72);
  pivot.add(anchorBough);

  const outwardAngle = Math.atan2(posX, posZ);
  const naturalHangPitch = -0.24;
  pivot.rotation.order = 'YXZ';
  pivot.rotation.set(0, outwardAngle, 0);
  cardGroup.rotation.set(naturalHangPitch, 0, photo.tilt * 0.45);
  pivot.scale.setScalar(photo.scale);

  pivot.userData.swingTarget = cardGroup;
  pivot.userData.baseRotX = naturalHangPitch;
  pivot.userData.baseRotZ = photo.tilt * 0.45;
  pivot.userData.phase = (photo.angle * 3.1 + photo.heightRatio * 7.7) % (Math.PI * 2);

  return pivot;
}
