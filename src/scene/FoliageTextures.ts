import * as THREE from 'three';
import { FoliageStyle, SnowStyle } from '../types';

const FOLIAGE_COLORS: Record<FoliageStyle, { deep: string; mid: string; tip: string; stem: string }> = {
  spruce: { deep: '#0b2017', mid: '#163a2b', tip: '#2a5943', stem: '#3b2b1e' },
  alpine: { deep: '#0f281d', mid: '#1e4a35', tip: '#386f52', stem: '#403022' },
  frosted: { deep: '#162f2b', mid: '#294e47', tip: '#588078', stem: '#3e332a' },
  cedar: { deep: '#0a1a13', mid: '#142e22', tip: '#254736', stem: '#36271c' },
};

const textureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a high-detail botanical spruce bough spray texture (feathered sub-twigs & hundreds of fine pine needles)
 * with transparent alpha cutout and optional soft snow dusting on needle tips.
 */
export function getSpruceSprayTexture(foliage: FoliageStyle, snow: SnowStyle): THREE.CanvasTexture {
  const key = `${foliage}-${snow}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const pal = FOLIAGE_COLORS[foliage];

  const drawTwig = (
    x0: number,
    y0: number,
    length: number,
    angle: number,
    needleLen: number,
    density: number,
    seed: number
  ) => {
    let s = seed;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x1 = x0 + cos * length;
    const y1 = y0 + sin * length;

    // Woody inner stem
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = Math.max(2, needleLen * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Fine layered pine needles radiating along both sides + center tuft
    for (let i = 0; i < density; i++) {
      const t = i / density;
      const bx = x0 + cos * length * t;
      const by = y0 + sin * length * t;
      const taper = Math.sin(t * Math.PI * 0.85 + 0.25);
      const nLen = needleLen * (0.48 + 0.62 * taper) * (0.85 + rand() * 0.3);

      for (const side of [-1, 1]) {
        const spread = (0.42 + (1 - t) * 0.36 + (rand() - 0.5) * 0.18) * side;
        const na = angle + spread;
        const nx = bx + Math.cos(na) * nLen;
        const ny = by + Math.sin(na) * nLen;

        const rPick = rand();
        ctx.strokeStyle = t > 0.72 || rPick > 0.68 ? pal.tip : rPick > 0.28 ? pal.mid : pal.deep;
        ctx.lineWidth = 2.6 + rand() * 2.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Delicate snow dusting on the very outer tips so rich deep spruce stays vivid
        if (snow !== 'none') {
          const snowChance = snow === 'flocked' ? 0.56 : 0.16;
          if (t > 0.58 && rand() < snowChance) {
            const sx = bx + Math.cos(na) * nLen * 0.68;
            const sy = by + Math.sin(na) * nLen * 0.68;
            ctx.strokeStyle = snow === 'flocked' ? 'rgba(249, 248, 244, 0.88)' : 'rgba(247, 246, 241, 0.55)';
            ctx.lineWidth = snow === 'flocked' ? 3.0 : 1.8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }
        }
      }
    }
  };

  // Central main spray (bottom-center growing upward to top-center)
  drawTwig(256, 478, 415, -Math.PI / 2, 74, 88, 101);

  // Feathered lateral sub-twigs branching gracefully outward
  const branches: [number, number, number, number, number, number, number][] = [
    [256, 420, 210, -Math.PI / 2 - 0.62, 54, 46, 202],
    [256, 420, 210, -Math.PI / 2 + 0.62, 54, 46, 303],
    [256, 350, 195, -Math.PI / 2 - 0.54, 50, 42, 404],
    [256, 350, 195, -Math.PI / 2 + 0.54, 50, 42, 505],
    [256, 275, 165, -Math.PI / 2 - 0.46, 44, 36, 606],
    [256, 275, 165, -Math.PI / 2 + 0.46, 44, 36, 707],
    [256, 205, 128, -Math.PI / 2 - 0.38, 38, 28, 808],
    [256, 205, 128, -Math.PI / 2 + 0.38, 38, 28, 909],
    [256, 145, 86, -Math.PI / 2 - 0.3, 30, 20, 1010],
    [256, 145, 86, -Math.PI / 2 + 0.3, 30, 20, 1111],
  ];

  for (const b of branches) {
    drawTwig(...b);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Creates a volumetric 3D arched bough spray geometry (2 intersecting slightly curved cards)
 * so every single instanced pine bough has real 3D fullness from every viewing angle.
 */
export function createVolumetricBoughGeometry(): THREE.BufferGeometry {
  const makeCard = (rotZ: number, archY: number) => {
    const geo = new THREE.PlaneGeometry(0.62, 0.72, 3, 5);
    // Shift pivot to base of twig (y = 0 -> 0.72), then rotate to extend along +Z
    geo.translate(0, 0.34, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const frac = y / 0.72;
      // Graceful botanical droop along the bough + subtle cup curvature across width
      const z = -Math.sin(frac * Math.PI) * archY - Math.abs(x) * 0.14;
      pos.setZ(i, z);
    }
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(rotZ);
    geo.computeVertexNormals();
    return geo;
  };

  const g1 = makeCard(0.24, 0.06);
  const g2 = makeCard(-0.24, 0.06);
  const g3 = makeCard(0, 0.09);
  g3.rotateY(0.05);

  // Merge the 3 arched cards into one single draw-call geometry
  const geos = [g1, g2, g3];
  const totalVerts = geos.reduce((acc, g) => acc + g.attributes.position.count, 0);
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  let vOffset = 0;
  for (const g of geos) {
    positions.set(g.attributes.position.array as Float32Array, vOffset * 3);
    normals.set(g.attributes.normal.array as Float32Array, vOffset * 3);
    uvs.set(g.attributes.uv.array as Float32Array, vOffset * 2);
    const idx = g.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + vOffset);
      }
    }
    vOffset += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}
