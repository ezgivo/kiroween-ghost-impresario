// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createStage3D } from '../src/stage3d/scene';

// A fake renderer: no WebGL needed. Only the calls the scene makes.
function fakeRenderer() {
  return {
    domElement: document.createElement('canvas'),
    setPixelRatio: vi.fn(),
    setClearColor: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  } as any;
}

describe('createStage3D', () => {
  it('exposes the API and adds a canvas host', () => {
    const parent = document.createElement('div');
    const s = createStage3D(parent, { createRenderer: fakeRenderer, autoStart: false });
    expect(s.supported).toBe(true);
    for (const k of ['setMood', 'pulse', 'startFinale', 'addLayer', 'dispose'] as const) {
      expect(typeof s[k]).toBe('function');
    }
    expect(parent.querySelector('#stage3d canvas')).not.toBeNull();
    s.setMood('FURIOUS');
    s.pulse();
    s.dispose();
  });

  it('dispose is safe twice and removes the host', () => {
    const parent = document.createElement('div');
    const r = fakeRenderer();
    const s = createStage3D(parent, { createRenderer: () => r, autoStart: false });
    s.dispose();
    expect(() => s.dispose()).not.toThrow();
    expect(parent.querySelector('#stage3d')).toBeNull();
    expect(r.dispose).toHaveBeenCalledTimes(1);
  });

  it('caps the pixel ratio at 2', () => {
    const r = fakeRenderer();
    (globalThis as any).devicePixelRatio = 3;
    createStage3D(document.createElement('div'), { createRenderer: () => r, autoStart: false }).dispose();
    expect(r.setPixelRatio).toHaveBeenCalledWith(2);
  });

  it('without WebGL returns an inert handle', async () => {
    const s = createStage3D(document.createElement('div'), {
      createRenderer: () => {
        throw new Error('no webgl');
      },
    });
    expect(s.supported).toBe(false);
    await expect(s.startFinale()).resolves.toBeUndefined();
    expect(() => s.dispose()).not.toThrow();
  });

  it('startFinale resolves by default', async () => {
    const s = createStage3D(document.createElement('div'), { createRenderer: fakeRenderer, autoStart: false });
    await expect(s.startFinale()).resolves.toBeUndefined();
    s.dispose();
  });
});
