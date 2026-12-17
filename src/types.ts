export type Locale = 'es' | 'en' | 'pt';

export type FoliageStyle = 'spruce' | 'alpine' | 'frosted' | 'cedar';
export type SnowStyle = 'none' | 'dusting' | 'flocked';
export type TopperStyle = 'star' | 'finial' | 'bow' | 'halo' | 'none';
export type LightsStyle = 'warm' | 'candle' | 'twinkle' | 'off';
export type OrnamentsStyle = 'atelier' | 'brass' | 'crimson' | 'ceramic' | 'none';
export type GarlandStyle = 'brass-beads' | 'ribbon' | 'none';
export type PotStyle = 'linen' | 'terracotta' | 'brass';
export type PolaroidFrameStyle = 'classic' | 'cream' | 'linen' | 'brass';

export interface TreeConfig {
  foliage: FoliageStyle;
  snow: SnowStyle;
  topper: TopperStyle;
  lights: LightsStyle;
  ornaments: OrnamentsStyle;
  garland: GarlandStyle;
  pot: PotStyle;
}

export interface PolaroidPhoto {
  id: string;
  /** Square-cropped texture for crisp 3D Polaroid rendering */
  dataUrl: string;
  /** Full-resolution original aspect-ratio image for zoom-in lightbox viewing */
  fullDataUrl?: string;
  caption: string;
  frameStyle: PolaroidFrameStyle;
  /** Vertical placement along tree foliage (0.14 bottom -> 0.84 top) */
  heightRatio: number;
  /** Horizontal angle around the tree in radians */
  angle: number;
  /** Slight natural hanging tilt in radians */
  tilt: number;
  /** Size multiplier (0.85 -> 1.25) */
  scale: number;
}

export type GiftWrap = 'linen' | 'kraft' | 'spruce' | 'crimson' | 'brass';
export type GiftRibbon = 'crimson' | 'brass' | 'cream' | 'spruce';
export type GiftShape = 'cube' | 'tall' | 'wide';

export interface GiftItem {
  id: string;
  from: string;
  to: string;
  message: string;
  wrap: GiftWrap;
  ribbon: GiftRibbon;
  shape: GiftShape;
  createdAt: number;
  angle: number;
  radius: number;
}

export interface TreeRecord {
  code: string;
  name: string;
  config: TreeConfig;
  polaroids: PolaroidPhoto[];
  gifts: GiftItem[];
}

export const DEFAULT_TREE_CONFIG: TreeConfig = {
  foliage: 'spruce',
  snow: 'dusting',
  topper: 'star',
  lights: 'warm',
  ornaments: 'atelier',
  garland: 'brass-beads',
  pot: 'linen',
};
