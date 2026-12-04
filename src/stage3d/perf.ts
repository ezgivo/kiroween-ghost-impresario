// Fallback decisions, as pure functions so tests can check them without a browser.

// Can this browser make a WebGL context at all?
export function hasWebGL(doc: Document = document): boolean {
  try {
    const c = doc.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Should the page use the 3D stage? Any "no" keeps the CSS stage.
export function shouldUse3D(env: { webgl: boolean; reducedMotion: boolean; forceCss?: boolean }): boolean {
  return env.webgl && !env.reducedMotion && !env.forceCss;
}

// Watches frame times. After a warm-up, if the average fps stays under `minFps`
// for `windowSec` seconds, it reports "too slow" once.
export function createFpsWatch(opts: { minFps?: number; windowSec?: number; warmupSec?: number } = {}) {
  const minFps = opts.minFps ?? 24;
  const windowSec = opts.windowSec ?? 3;
  const warmup = opts.warmupSec ?? 2; // first seconds are slow while textures upload
  let seen = 0;
  let slowFor = 0;
  let frames = 0;
  let acc = 0;
  let tripped = false;
  return {
    // dt in seconds. Returns true exactly once, when the scene should give up.
    tick(dt: number): boolean {
      if (tripped) return false;
      seen += dt;
      if (seen < warmup) return false;
      frames++;
      acc += dt;
      if (acc >= 1) {
        const fps = frames / acc;
        slowFor = fps < minFps ? slowFor + acc : 0;
        frames = 0;
        acc = 0;
        if (slowFor >= windowSec) {
          tripped = true;
          return true;
        }
      }
      return false;
    },
  };
}
