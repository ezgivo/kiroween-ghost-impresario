// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createFpsWatch, hasWebGL, shouldUse3D } from '../src/stage3d/perf';
import { createStage3D } from '../src/stage3d/scene';
import { mountStage3D } from '../src/stage3d/mount';

const fakeRenderer = () =>
  ({
    domElement: document.createElement('canvas'),
    setPixelRatio: vi.fn(),
    setClearColor: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  }) as any;

describe('fallback decisions', () => {
  it('any "no" keeps the CSS stage', () => {
    expect(shouldUse3D({ webgl: true, reducedMotion: false })).toBe(true);
    expect(shouldUse3D({ webgl: false, reducedMotion: false })).toBe(false);
    expect(shouldUse3D({ webgl: true, reducedMotion: true })).toBe(false);
    expect(shouldUse3D({ webgl: true, reducedMotion: false, forceCss: true })).toBe(false);
  });
  it('jsdom has no WebGL, and mount returns an inert handle', () => {
    expect(hasWebGL()).toBe(false);
    const parent = document.createElement('div');
    const s = mountStage3D(parent);
    expect(s.supported).toBe(false);
    expect(parent.querySelector('#stage3d')).toBeNull();
    expect(() => s.setReaction('FURIOUS')).not.toThrow();
  });
});

describe('fps watch', () => {
  it('trips once after sustained slow frames, not during warm-up', () => {
    const w = createFpsWatch({ minFps: 24, windowSec: 3, warmupSec: 2 });
    let trips = 0;
    for (let i = 0; i < 20; i++) if (w.tick(0.1)) trips++; // 2 s warm-up at 10 fps
    expect(trips).toBe(0);
    for (let i = 0; i < 60; i++) if (w.tick(0.1)) trips++; // 6 s more at 10 fps
    expect(trips).toBe(1);
  });
  it('never trips at 60 fps', () => {
    const w = createFpsWatch();
    for (let i = 0; i < 600; i++) expect(w.tick(1 / 60)).toBe(false);
  });
});

describe('scene loop', () => {
  it('pauses when the tab is hidden and resumes when shown', () => {
    const cbs: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => cbs.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const r = fakeRenderer();
    const s = createStage3D(document.createElement('div'), { createRenderer: () => r });
    const run = (n: number) => {
      for (let i = 0; i < n; i++) cbs.shift()?.(i * 16);
    };
    run(3);
    const drawn = r.render.mock.calls.length;
    expect(drawn).toBeGreaterThan(0);
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    run(5);
    expect(r.render.mock.calls.length).toBeLessThanOrEqual(drawn + 1); // at most the queued one
    const paused = r.render.mock.calls.length;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    run(3);
    expect(r.render.mock.calls.length).toBeGreaterThan(paused);
    s.dispose();
    vi.unstubAllGlobals();
  });
  it('calls onSlow once on a slow device and stops drawing', () => {
    const cbs: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => cbs.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const onSlow = vi.fn();
    const s = createStage3D(document.createElement('div'), { createRenderer: fakeRenderer, onSlow });
    let t = 0;
    for (let i = 0; i < 200 && cbs.length; i++) cbs.shift()!((t += 100)); // 10 fps
    expect(onSlow).toHaveBeenCalledTimes(1);
    const drawn = cbs.length;
    cbs.splice(0).forEach((cb) => cb((t += 100))); // a queued frame does nothing now
    expect(cbs.length).toBe(0); // loop stopped
    expect(drawn).toBeLessThanOrEqual(1);
    s.dispose();
    vi.unstubAllGlobals();
  });
});
