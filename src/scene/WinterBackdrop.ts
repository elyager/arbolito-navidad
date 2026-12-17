import * as THREE from 'three';

export interface WinterBackdropResult {
  group: THREE.Group;
  update: (elapsedTime: number, pointerX: number, pointerY: number) => void;
  /** Injects a snowglobe-like turbulent burst & swirl into all falling snow layers */
  shake: (impulseX?: number, impulseY?: number, intensity?: number) => void;
  dispose: () => void;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.42, 'rgba(236, 244, 252, 0.72)');
  grad.addColorStop(1, 'rgba(220, 235, 250, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Minimal dark studio backdrop with multi-depth 3D falling snow, pointer parallax,
 * and reactive snowglobe shake physics (DeviceMotion / manual flurry).
 */
export function buildWinterBackdrop(): WinterBackdropResult {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const flakeTex = createSnowflakeTexture();
  disposables.push(flakeTex);

  let seed = 1225;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  interface SnowLayer {
    points: THREE.Points;
    geo: THREE.BufferGeometry;
    speeds: Float32Array;
    phases: Float32Array;
    vx: Float32Array;
    vy: Float32Array;
    vz: Float32Array;
    count: number;
    parallax: number;
  }

  const makeSnowLayer = (
    count: number,
    minR: number,
    maxR: number,
    size: number,
    opacity: number,
    speedBase: number,
    parallax: number
  ): SnowLayer => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    const vz = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const rad = minR + rand() * (maxR - minR);
      positions[i * 3] = Math.cos(a) * rad;
      positions[i * 3 + 1] = rand() * 10.5 - 0.5;
      positions[i * 3 + 2] = Math.sin(a) * rad;
      speeds[i] = speedBase * (0.7 + rand() * 0.65);
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: flakeTex,
      color: '#f4f8ff',
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    group.add(points);
    disposables.push(geo, mat);

    return { points, geo, speeds, phases, vx, vy, vz, count, parallax };
  };

  // 3 clean depth layers of falling snow for natural parallax
  const layers: SnowLayer[] = [
    makeSnowLayer(160, 2.2, 6.2, 0.17, 0.85, 0.52, 0.14),
    makeSnowLayer(260, 5.5, 11.5, 0.11, 0.72, 0.38, 0.08),
    makeSnowLayer(240, 10.5, 18.0, 0.07, 0.48, 0.26, 0.035),
  ];

  let swirlEnergy = 0;

  const shake = (impulseX = 0, impulseY = 1, intensity = 1.0) => {
    const clamped = Math.max(0.35, Math.min(2.4, intensity));
    swirlEnergy = Math.min(2.8, swirlEnergy + clamped * 1.15);

    for (const layer of layers) {
      const posAttr = layer.geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < layer.count; i++) {
        const idx = i * 3;
        const x = arr[idx];
        const z = arr[idx + 2];
        const dist = Math.max(0.5, Math.hypot(x, z));
        // Tangential vortex swirl + directional phone-shake gust + upward snowglobe lift
        const tangX = -z / dist;
        const tangZ = x / dist;
        const jitter = 0.55 + ((i * 37) % 100) / 100;

        layer.vx[i] += (tangX * 2.4 + impulseX * 1.6 + (Math.sin(i * 1.7) * 0.9)) * clamped * jitter;
        layer.vy[i] += (1.85 + Math.abs(impulseY) * 1.2 + (Math.cos(i * 2.3) * 0.6)) * clamped * jitter;
        layer.vz[i] += (tangZ * 2.4 + (Math.sin(i * 2.9) * 0.9)) * clamped * jitter;
      }
    }
  };

  let prevTime = 0;

  const update = (elapsedTime: number, pointerX: number, pointerY: number) => {
    const dt = Math.min(0.05, Math.max(0.001, elapsedTime - prevTime));
    prevTime = elapsedTime;

    swirlEnergy *= Math.pow(0.45, dt);
    const drag = Math.pow(0.18, dt);

    for (const layer of layers) {
      layer.points.rotation.y =
        THREE.MathUtils.lerp(layer.points.rotation.y, pointerX * layer.parallax, 0.05) +
        swirlEnergy * 0.24 * dt;
      layer.points.position.y = THREE.MathUtils.lerp(
        layer.points.position.y,
        pointerY * layer.parallax * 1.4,
        0.05
      );

      const posAttr = layer.geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < layer.count; i++) {
        const idx = i * 3;
        // Apply shake impulse velocities with smooth snowglobe air drag
        layer.vx[i] *= drag;
        layer.vy[i] *= drag;
        layer.vz[i] *= drag;

        arr[idx] += Math.sin(elapsedTime * 0.75 + layer.phases[i]) * 0.0032 + layer.vx[i] * dt;
        arr[idx + 1] += -layer.speeds[i] * dt + layer.vy[i] * dt;
        arr[idx + 2] += Math.cos(elapsedTime * 0.55 + layer.phases[i]) * 0.0024 + layer.vz[i] * dt;

        // Wrap vertically within the snowglobe volume
        if (arr[idx + 1] < -0.5) {
          arr[idx + 1] = 10.0;
        } else if (arr[idx + 1] > 10.6) {
          arr[idx + 1] = 0.1;
        }
      }
      posAttr.needsUpdate = true;
    }
  };

  return {
    group,
    update,
    shake,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
