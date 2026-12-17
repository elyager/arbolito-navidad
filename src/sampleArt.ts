/**
 * Zero-dependency Canvas art generator for the two default winter sample Polaroids.
 * Kept separate from Three.js modules so the main bundle stays tiny and fast.
 */
export function createSamplePolaroidDataUrl(variant: 'cabin' | 'candle'): string {
  const size = 400;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'cabin') {
    const sky = ctx.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, '#1e3240');
    sky.addColorStop(0.55, '#597480');
    sky.addColorStop(0.82, '#e2be96');
    sky.addColorStop(1, '#f1e4d1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);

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

    ctx.fillStyle = '#ebe6dc';
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.quadraticCurveTo(200, 255, 400, 300);
    ctx.lineTo(400, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4a3428';
    ctx.fillRect(150, 222, 98, 72);
    ctx.fillStyle = '#f5f2eb';
    ctx.beginPath();
    ctx.moveTo(132, 228);
    ctx.lineTo(199, 175);
    ctx.lineTo(266, 228);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd584';
    ctx.shadowColor = '#ffb84d';
    ctx.shadowBlur = 18;
    ctx.fillRect(184, 244, 30, 28);
    ctx.shadowBlur = 0;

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
    const bg = ctx.createRadialGradient(200, 165, 18, 200, 200, 260);
    bg.addColorStop(0, '#f3d4a0');
    bg.addColorStop(0.42, '#9a6d4b');
    bg.addColorStop(1, '#261f1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#d9cfc0';
    ctx.fillRect(0, 282, size, 118);

    ctx.fillStyle = '#f5f1e8';
    ctx.beginPath();
    ctx.roundRect(102, 214, 74, 78, 12);
    ctx.fill();
    ctx.strokeStyle = '#f5f1e8';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(176, 250, 18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.fillStyle = '#c49b52';
    ctx.fillRect(242, 272, 54, 14);
    ctx.fillRect(261, 248, 16, 28);
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(260, 152, 18, 98);

    ctx.fillStyle = '#fff4c8';
    ctx.shadowColor = '#ffbe55';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.ellipse(269, 134, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#1b3d2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(185, 326);
    ctx.quadraticCurveTo(235, 314, 295, 330);
    ctx.stroke();
  }

  const vig = ctx.createRadialGradient(200, 200, 110, 200, 200, 280);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(20,16,12,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  return canvas.toDataURL('image/jpeg', 0.9);
}
