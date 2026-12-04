// Idle wander: after a pause the ghost drifts to a new spot. touch() sends him home.

export interface Spot { x: number; y: number; scale: number } // x,y in % of ghost size

// Fixed spots: |x| <= 35, |y| <= 8, scale 0.94-1.04 (keeps him on screen).
export const SPOTS: Spot[] = [
  { x: -35, y: 0, scale: 0.96 },
  { x: 30, y: -6, scale: 1.0 },
  { x: -18, y: 8, scale: 1.04 },
  { x: 35, y: 6, scale: 0.94 },
  { x: -28, y: -8, scale: 1.0 },
  { x: 15, y: 4, scale: 1.02 },
];

// Small seeded PRNG (mulberry32): same seed, same walk.
export function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface WanderOptions {
  idleMs?: number;
  rand?: () => number;
  reducedMotion?: boolean; // default: read prefers-reduced-motion
}

export interface Wander { touch(): void; stop(): void }

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createWander(el: HTMLElement, opts: WanderOptions = {}): Wander {
  const idleMs = opts.idleMs ?? 6000;
  const rand = opts.rand ?? seededRand(2026);
  const reduced = opts.reducedMotion ?? prefersReduced();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = -1;

  const setSpot = (s: Spot, home: boolean) => {
    el.style.setProperty('--wander-x', `${s.x}%`);
    el.style.setProperty('--wander-y', `${s.y}%`);
    el.style.setProperty('--wander-scale', String(s.scale));
    el.style.setProperty('--wander-ms', home ? '1000ms' : '4000ms');
  };

  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(drift, idleMs);
  };

  function drift() {
    let i = Math.floor(rand() * SPOTS.length) % SPOTS.length;
    if (i === last) i = (i + 1) % SPOTS.length; // always move somewhere new
    last = i;
    setSpot(SPOTS[i], false);
    arm(); // keep wandering while idle
  }

  const touch = () => {
    if (reduced) return;
    setSpot({ x: 0, y: 0, scale: 1 }, true);
    last = -1;
    arm();
  };

  if (!reduced) arm();
  return { touch, stop: () => clearTimeout(timer) };
}
