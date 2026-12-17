import * as THREE from 'three';

/**
 * Tree vertical geometry constants (world units).
 * Base of planter sits at y = 0.
 * Foliage spans from TREE_BOTTOM_Y to TREE_TOP_Y.
 */
export const TREE_BOTTOM_Y = 0.72;
export const TREE_TOP_Y = 3.62;
export const TREE_HEIGHT = TREE_TOP_Y - TREE_BOTTOM_Y;
export const TREE_BASE_RADIUS = 1.24;

/**
 * Core silhouette radius at normalized height t in [0, 1].
 */
export function getTreeRadiusAt(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return TREE_BASE_RADIUS * Math.pow(1 - clamped * 0.94, 1.06) + 0.06;
}

/**
 * Guaranteed outer needle-tip envelope radius at normalized height t in [0, 1].
 * All foliage boughs are strictly clamped inside this radius so ornaments,
 * garlands, and 3D Polaroids placed outside it never clip through needles.
 */
export function getOuterFoliageRadiusAt(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return getTreeRadiusAt(clamped) + 0.19 * (1 - clamped * 0.42);
}

/**
 * Returns the outward pitch angle (radians, negative tilts top inward / bottom outward)
 * matching the natural slope of the spruce cone at height t.
 */
export function getTreeSlopePitch(t: number): number {
  const dt = 0.05;
  const r0 = getOuterFoliageRadiusAt(Math.max(0, t - dt));
  const r1 = getOuterFoliageRadiusAt(Math.min(1, t + dt));
  const dy = dt * 2 * TREE_HEIGHT;
  return -Math.atan2(r0 - r1, dy);
}

/**
 * Converts (heightRatio, angle) into a 3D surface position and outward normal
 * cleanly outside the guaranteed outer foliage envelope.
 */
export function getTreeSurfacePoint(
  heightRatio: number,
  angle: number,
  clearance = 0.08
): { position: THREE.Vector3; normal: THREE.Vector3 } {
  const t = Math.max(0.1, Math.min(0.88, heightRatio));
  const y = TREE_BOTTOM_Y + t * TREE_HEIGHT;
  const r = getOuterFoliageRadiusAt(t) + clearance;

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const position = new THREE.Vector3(cos * r, y, sin * r);
  const normal = new THREE.Vector3(cos, 0.36, sin).normalize();
  return { position, normal };
}

/**
 * Converts a 3D hit point on the tree envelope back into (heightRatio, angle).
 */
export function worldPointToTreeCoords(point: THREE.Vector3): {
  heightRatio: number;
  angle: number;
} {
  const rawT = (point.y - TREE_BOTTOM_Y) / TREE_HEIGHT;
  const heightRatio = Math.max(0.16, Math.min(0.82, rawT));
  const angle = Math.atan2(point.z, point.x);
  return { heightRatio, angle };
}
