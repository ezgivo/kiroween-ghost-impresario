// Big soft planes that drift sideways. A procedural gradient, so no image files.
import { CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import type { Layer, MoodParams } from './types';

export function fogCount(viewportWidth: number): number {
  if (viewportWidth <= 480) return 2;
  if (viewportWidth <= 900) return 3;
  return 5;
}

// Soft round blob: white centre fading to transparent.
function blobTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null; // jsdom has no 2d context: plain material is fine
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export function createFog(opts: { width?: number } = {}): Layer {
  const n = fogCount(opts.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1280));
  const group = new Group();
  const tex = blobTexture();
  const geo = new PlaneGeometry(9, 4);
  const mats: MeshBasicMaterial[] = [];
  const meshes: Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const mat = new MeshBasicMaterial({
      map: tex ?? undefined,
      color: 0x8a8296,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: DoubleSide,
    });
    const m = new Mesh(geo, mat);
    m.position.set((i - n / 2) * 3, 0.6 + (i % 2) * 0.8, -1.5 + (i % 3) * 0.8);
    mats.push(mat);
    meshes.push(m);
    group.add(m);
  }

  return {
    object: group,
    update(dt: number, _time: number, mood: MoodParams) {
      const speed = 0.25 * (1 - mood.calm * 0.5) * (1 + mood.fogSurge * 3);
      meshes.forEach((m, i) => {
        m.position.x += dt * speed * (i % 2 ? 1 : -1);
        if (m.position.x > 10) m.position.x = -10; // wrap around
        if (m.position.x < -10) m.position.x = 10;
        mats[i].opacity = 0.12 + mood.fogSurge * 0.35; // surge: thicker fog
      });
    },
    dispose() {
      geo.dispose();
      mats.forEach((m) => m.dispose());
      tex?.dispose();
    },
  };
}
