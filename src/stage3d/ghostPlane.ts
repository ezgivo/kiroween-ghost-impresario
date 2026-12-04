// The ghost as a plane on the 3D stage. Additive blending makes the black PNG background vanish.
import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TextureLoader,
  type Texture,
} from 'three';
import type { Reaction } from '../engine/types';
import { REACTIONS } from '../ui/ghost';
import type { Layer } from './types';

export interface GhostPlaneOptions {
  loadTexture?: (url: string) => Texture;
  baseUrl?: string;
}

export type GhostPlane = Layer & {
  setReaction(r: Reaction): void;
  readonly currentImage: string;
  lookAt(x: number, y: number): void;
};

// Fixed spots the ghost drifts between (x, y in world units).
const POINTS: ReadonlyArray<[number, number]> = [
  [0, 0],
  [-1.6, 0.3],
  [1.5, 0.1],
  [0.4, 0.6],
];
const WANDER_SECONDS = 7;

// Soft radial glow, used when the image is missing.
function glowTexture(): Texture | null {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(210,200,255,0.9)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  } catch {
    return null; // no canvas support: plain tinted circle-less plane below
  }
}

// Edge mask: fades the plane's border to nothing, so the PNG's not-quite-black box never shows.
function edgeMask(): Texture | null {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    const grad = g.createRadialGradient(64, 60, 30, 64, 64, 66);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, '#000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  } catch {
    return null;
  }
}

export function createGhostPlane(opts: GhostPlaneOptions = {}): GhostPlane {
  const baseUrl = opts.baseUrl ?? import.meta.env.BASE_URL;
  const loader = opts.loadTexture ? null : new TextureLoader();
  const group = new Group();
  const material = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    depthTest: false, // the floor and fog never cut him
    color: 0xffffff,
  });
  const mask = edgeMask();
  if (mask) material.alphaMap = mask; // alpha scales the additive glow
  const geometry = new PlaneGeometry(3.6, 4.8) // same 3:4 shape as the PNG;
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 10; // drawn after the room
  const BASE_Y = 2.6; // feet just above the stage floor
  group.add(mesh);

  let image: string = REACTIONS.WAITING.image;
  let token = 0;
  let disposed = false;
  let glow: Texture | null | undefined;
  const owned: Texture[] = [];
  let look = { x: 0, y: 0 };
  let leanX = 0;
  let leanY = 0;

  const showGlow = () => {
    if (disposed) return;
    if (glow === undefined) glow = glowTexture();
    material.map = glow ?? null;
    material.color.set(glow ? 0xffffff : 0x6a5f9a);
    material.needsUpdate = true;
  };

  const show = (tex: Texture) => {
    if (disposed) return;
    material.map = tex;
    material.color.set(0xffffff);
    material.needsUpdate = true;
  };

  function load(file: string) {
    const my = ++token;
    const url = baseUrl + 'assets/images/' + file;
    try {
      if (opts.loadTexture) {
        const tex = opts.loadTexture(url);
        if (!tex) return showGlow();
        owned.push(tex);
        show(tex);
      } else {
        const tex = loader!.load(
          url,
          () => {
            if (my === token) show(tex);
          },
          undefined,
          () => {
            if (my === token) showGlow();
          },
        );
        owned.push(tex);
      }
    } catch {
      showGlow();
    }
  }

  showGlow();
  load(image);

  return {
    object: group,
    get currentImage() {
      return image;
    },
    setReaction(r) {
      const next = REACTIONS[r]?.image;
      if (!next || next === image) return;
      image = next;
      load(image);
    },
    lookAt(x, y) {
      look = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    },
    update(dt, time, mood) {
      if (disposed) return;
      const calm = 1 - 0.6 * mood.calm;
      const phase = (time / WANDER_SECONDS) * calm;
      const i = Math.floor(phase);
      const n = POINTS.length;
      const a = POINTS[((i % n) + n) % n];
      const b = POINTS[(((i + 1) % n) + n) % n];
      const f = phase - i;
      const s = f * f * (3 - 2 * f);
      const bob = Math.sin(time * 1.3 * calm) * 0.12;
      group.position.set(a[0] + (b[0] - a[0]) * s, BASE_Y + a[1] + (b[1] - a[1]) * s + bob, 0.5);
      const k = Math.min(1, dt * 4);
      leanX += (look.x - leanX) * k;
      leanY += (look.y - leanY) * k;
      group.rotation.y = leanX * 0.35;
      group.rotation.x = -leanY * 0.2;
      group.rotation.z = -leanX * 0.08;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      token++;
      owned.forEach((t) => t.dispose?.());
      glow?.dispose?.();
      mask?.dispose?.();
      geometry.dispose();
      material.dispose();
      group.remove(mesh);
    },
  };
}
