// 3D finale: six crew ghosts fly out, circle, take a page each, and return.
// Time comes from update(dt), so tests can run it with fake steps.
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture, TextureLoader } from 'three';
import { REACTIONS } from '../ui/ghost'; // face images come from the shared map
import type { Layer } from './types';

export const CREW_SIZE = 6;

const smooth = (t: number) => t * t * (3 - 2 * t);

// Pure: where crew member i is at progress p (0..1). Out (0-0.25), circle (0.25-0.75), back (0.75-1).
export function crewPosition(i: number, p: number): { x: number; y: number; z: number; page: number } {
  const base = (i / CREW_SIZE) * Math.PI * 2;
  const R = 3.2;
  const home = { x: 0, y: 2.4 };
  if (p < 0.25) {
    const t = smooth(p / 0.25);
    return { x: home.x + Math.cos(base) * R * t, y: home.y + Math.sin(base) * R * 0.6 * t, z: 0.3 * t, page: 0 };
  }
  if (p < 0.75) {
    const a = base + ((p - 0.25) / 0.5) * Math.PI * 2; // one full lap
    return { x: home.x + Math.cos(a) * R, y: home.y + Math.sin(a) * R * 0.6, z: 0.3, page: p > 0.5 ? 1 : 0 };
  }
  const t = smooth((p - 0.75) / 0.25);
  const a = base + Math.PI * 2;
  return {
    x: home.x + Math.cos(a) * R * (1 - t),
    y: home.y + Math.sin(a) * R * 0.6 * (1 - t),
    z: 0.3 * (1 - t),
    page: 1,
  };
}

export interface Finale3D extends Layer {
  readonly done: Promise<void>;
  readonly progress: number;
}

export function createFinale3D(
  opts: { ms?: number; loadTexture?: (url: string) => Texture; baseUrl?: string } = {},
): Finale3D {
  const ms = opts.ms ?? 6000;
  const base = opts.baseUrl ?? import.meta.env.BASE_URL;
  const loader = new TextureLoader();
  const load = opts.loadTexture ?? ((u: string) => loader.load(u));
  const faces = Object.values(REACTIONS).map((r) => r.image);

  const group = new Group();
  const geo = new PlaneGeometry(1.2, 1.6);
  const pageGeo = new PlaneGeometry(0.3, 0.4);
  const mats: MeshBasicMaterial[] = [];
  const crew: Array<{ body: Mesh; page: Mesh }> = [];
  for (let i = 0; i < CREW_SIZE; i++) {
    let map: Texture | undefined;
    try {
      map = load(base + 'assets/images/' + faces[i % faces.length]);
    } catch {
      map = undefined; // missing art: plain glow-less plane, no error
    }
    const mat = new MeshBasicMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false, color: 0xffffff });
    const body = new Mesh(geo, mat);
    const pageMat = new MeshBasicMaterial({ color: 0xf4ecd0, transparent: true });
    const page = new Mesh(pageGeo, pageMat);
    page.position.set(0.5, -0.5, 0.01);
    page.visible = false;
    body.add(page);
    body.scale.setScalar(0.6 + (i % 3) * 0.15);
    mats.push(mat, pageMat);
    crew.push({ body, page });
    group.add(body);
  }

  let elapsed = 0;
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  let finished = false;

  return {
    object: group,
    done,
    get progress() {
      return Math.min(1, elapsed / ms);
    },
    update(dt) {
      if (finished) return;
      elapsed += dt * 1000;
      const p = Math.min(1, elapsed / ms);
      crew.forEach((c, i) => {
        const pos = crewPosition(i, p);
        c.body.position.set(pos.x, pos.y, pos.z);
        c.page.visible = pos.page === 1;
      });
      if (p >= 1) {
        finished = true;
        group.visible = false;
        resolve();
      }
    },
    dispose() {
      geo.dispose();
      pageGeo.dispose();
      mats.forEach((m) => m.dispose());
      if (!finished) {
        finished = true;
        resolve(); // never leave a caller waiting
      }
    },
  };
}
