// Dust motes drifting in the light cone. Seeded positions, no Math.random.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import type { Layer, MoodParams } from './types';

export function dustCount(viewportWidth: number): number {
  if (!(viewportWidth > 0)) return 1;
  if (viewportWidth <= 480) return 40;
  if (viewportWidth <= 900) return 90;
  return 160;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDust(opts: { width?: number } = {}): Layer {
  const width = opts.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
  const n = dustCount(width);
  const rnd = seeded(1234);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = -3 + rnd() * 6;
    pos[i * 3 + 1] = rnd() * 8;
    pos[i * 3 + 2] = -2 + rnd() * 4;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(pos, 3));
  const material = new PointsMaterial({
    color: 0xfff0d0,
    size: 0.05,
    transparent: true,
    opacity: 0.6,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const object = new Points(geometry, material);
  return {
    object,
    update(dt: number, time: number, mood: MoodParams) {
      const speed = 0.25 * (1 - mood.calm * 0.5);
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] + speed * dt;
        if (y > 8) y -= 8;
        pos[i * 3 + 1] = y;
        pos[i * 3] += Math.sin(time * 0.5 + i) * 0.002;
      }
      geometry.getAttribute('position').needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
