import { createSamplePolaroidDataUrl } from './sampleArt';
import { DEFAULT_TREE_CONFIG, GiftItem, GiftRibbon, GiftShape, GiftWrap, PolaroidPhoto, TreeRecord } from './types';

const STORAGE_KEY = 'noel_trees_v1';

const SAMPLE_GIFTS: GiftItem[] = [
  {
    id: 'gift-seed-1',
    from: 'Camila',
    to: 'Lucía',
    message: 'Gracias por un año increíble. Que el 2027 venga lleno de viajes, café rico y proyectos bonitos.',
    wrap: 'linen',
    ribbon: 'crimson',
    shape: 'wide',
    createdAt: Date.now() - 86400000 * 2,
    angle: 0.68,
    radius: 1.42,
  },
  {
    id: 'gift-seed-2',
    from: 'Mateo',
    to: 'Lucía',
    message: '¡Feliz Navidad! Aquí te dejo un abrazo enorme y un brindis pendiente en enero.',
    wrap: 'spruce',
    ribbon: 'brass',
    shape: 'tall',
    createdAt: Date.now() - 86400000,
    angle: 2.42,
    radius: 1.44,
  },
  {
    id: 'gift-seed-3',
    from: 'Valeria',
    to: 'Sofía',
    message: 'Me encantó tu árbol. Prometo llevar galletas la próxima vez que nos veamos.',
    wrap: 'kraft',
    ribbon: 'crimson',
    shape: 'cube',
    createdAt: Date.now() - 3600000 * 6,
    angle: 1.56,
    radius: 1.54,
  },
  {
    id: 'gift-seed-4',
    from: 'Diego',
    to: 'Elena',
    message: 'Que nunca falte buena música, buena compañía y muchas razones para celebrar.',
    wrap: 'crimson',
    ribbon: 'cream',
    shape: 'cube',
    createdAt: Date.now() - 3600000 * 2,
    angle: 3.16,
    radius: 1.42,
  },
  {
    id: 'gift-seed-5',
    from: 'Elena',
    to: 'Mateo',
    message: 'Un pequeño detalle lleno de cariño para abrir el 25 con café caliente.',
    wrap: 'brass',
    ribbon: 'spruce',
    shape: 'wide',
    createdAt: Date.now() - 3600000,
    angle: 5.55,
    radius: 1.46,
  },
];

function readMap(): Record<string, TreeRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TreeRecord>;
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, TreeRecord>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateTreeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `NOEL-${suffix}`;
}

export function generateDemoGifts(count: number): GiftItem[] {
  const wraps: GiftWrap[] = ['linen', 'kraft', 'spruce', 'crimson', 'brass'];
  const ribbons: GiftRibbon[] = ['crimson', 'brass', 'cream', 'spruce'];
  const shapes: GiftShape[] = ['cube', 'wide', 'tall'];
  const names = [
    'Camila', 'Mateo', 'Valeria', 'Diego', 'Elena', 'Sofía', 'Lucas', 'Martina',
    'Andrés', 'Lucía', 'Gabriel', 'Renata', 'Sebastián', 'Paula', 'Nicolás', 'Clara',
  ];

  const items: GiftItem[] = [];
  for (let i = 0; i < count; i++) {
    const wrap = wraps[i % wraps.length];
    let ribbon = ribbons[(i * 3 + 1) % ribbons.length];
    if ((wrap === 'crimson' && ribbon === 'crimson') || (wrap === 'spruce' && ribbon === 'spruce')) {
      ribbon = 'brass';
    }
    items.push({
      id: `gift-demo-${i + 1}`,
      from: names[i % names.length],
      to: names[(i + 5) % names.length],
      message: `Regalo #${i + 1}: ¡Feliz Navidad! Que este año te traiga muchísima alegría y grandes momentos.`,
      wrap,
      ribbon,
      shape: shapes[i % shapes.length],
      createdAt: Date.now() - i * 60000,
      angle: (i * 2.39996) % (Math.PI * 2),
      radius: 1.44 + (i % 5) * 0.14,
    });
  }
  return items;
}

export function createDemoTree(demoGiftCount?: number): TreeRecord {
  const samplePolaroids: PolaroidPhoto[] =
    typeof document !== 'undefined'
      ? [
          {
            id: 'pol-seed-1',
            dataUrl: createSamplePolaroidDataUrl('cabin'),
            caption: 'Invierno en el norte',
            frameStyle: 'classic',
            heightRatio: 0.44,
            angle: 1.24,
            tilt: -0.09,
            scale: 1.0,
          },
          {
            id: 'pol-seed-2',
            dataUrl: createSamplePolaroidDataUrl('candle'),
            caption: 'Nochebuena 2026',
            frameStyle: 'cream',
            heightRatio: 0.28,
            angle: 1.88,
            tilt: 0.08,
            scale: 0.96,
          },
        ]
      : [];

  return {
    code: 'NOEL-2026',
    name: 'Lucía',
    config: { ...DEFAULT_TREE_CONFIG },
    polaroids: samplePolaroids,
    gifts: demoGiftCount && demoGiftCount > 0 ? generateDemoGifts(demoGiftCount) : SAMPLE_GIFTS,
  };
}

export function loadTree(code: string): TreeRecord | null {
  const normalized = code.trim().toUpperCase();
  const map = readMap();
  return map[normalized] ?? null;
}

export function saveTree(record: TreeRecord): void {
  const map = readMap();
  map[record.code.toUpperCase()] = record;
  writeMap(map);
}

/**
 * Produces both:
 * - `thumbDataUrl`: crisp 640×640 square JPEG for the 3D Polaroid frame texture
 * - `fullDataUrl`: full-resolution original-aspect-ratio JPEG (up to 1920px) for lightbox zoom viewing
 */
export function processImageFile(file: File): Promise<{ dataUrl: string; fullDataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const rawUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        // 1. Square-cropped 640px texture for the 3D Polaroid ornament
        const maxSide = 640;
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        const target = Math.min(size, maxSide);

        const sqCanvas = document.createElement('canvas');
        sqCanvas.width = target;
        sqCanvas.height = target;
        const sqCtx = sqCanvas.getContext('2d');
        const dataUrl = sqCtx
          ? (sqCtx.drawImage(img, sx, sy, size, size, 0, 0, target, target), sqCanvas.toDataURL('image/jpeg', 0.9))
          : rawUrl;

        // 2. Full-resolution original-aspect-ratio image (capped gently at 1920px so storage stays fast)
        const maxFull = 1920;
        const scale = Math.min(1, maxFull / Math.max(img.width, img.height));
        const fw = Math.round(img.width * scale);
        const fh = Math.round(img.height * scale);
        const fullCanvas = document.createElement('canvas');
        fullCanvas.width = fw;
        fullCanvas.height = fh;
        const fullCtx = fullCanvas.getContext('2d');
        const fullDataUrl = fullCtx
          ? (fullCtx.drawImage(img, 0, 0, fw, fh), fullCanvas.toDataURL('image/jpeg', 0.94))
          : rawUrl;

        resolve({ dataUrl, fullDataUrl });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function getDaysUntilChristmas(): number {
  const now = new Date();
  const year = now.getFullYear();
  const christmas = new Date(year, 11, 25, 0, 0, 0);
  const diff = christmas.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
