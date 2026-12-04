// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createGhostVideo } from '../src/ui/ghostVideo';

// jsdom has no playback: fake play().
function fakePlay(impl: () => Promise<void>) {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(impl);
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('ghostVideo', () => {
  let host: HTMLElement;
  beforeEach(() => {
    vi.restoreAllMocks();
    host = document.createElement('div');
  });

  it('sets muted, loop, playsinline', () => {
    fakePlay(() => Promise.resolve());
    const v = createGhostVideo(host, { src: 'a.mp4', reducedMotion: false });
    expect(v.el!.muted).toBe(true);
    expect(v.el!.loop).toBe(true);
    expect(v.el!.hasAttribute('playsinline')).toBe(true);
    expect(host.contains(v.el)).toBe(true);
  });

  it('fades in after loadeddata and a successful play()', async () => {
    fakePlay(() => Promise.resolve());
    const v = createGhostVideo(host, { src: 'a.mp4', reducedMotion: false });
    expect(v.el!.classList.contains('ghost-video--on')).toBe(false);
    v.el!.dispatchEvent(new Event('loadeddata'));
    await tick();
    expect(v.el!.classList.contains('ghost-video--on')).toBe(true);
  });

  it('removes itself on error', () => {
    fakePlay(() => new Promise(() => {}));
    const v = createGhostVideo(host, { src: 'a.mp4', reducedMotion: false });
    v.el!.dispatchEvent(new Event('error'));
    expect(host.querySelector('video')).toBeNull();
  });

  it('removes itself when play() rejects', async () => {
    fakePlay(() => Promise.reject(new Error('blocked')));
    createGhostVideo(host, { src: 'a.mp4', reducedMotion: false });
    await tick();
    expect(host.querySelector('video')).toBeNull();
  });

  it('never shows under reduced motion', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    const v = createGhostVideo(host, { src: 'a.mp4', reducedMotion: true });
    expect(v.el).toBeNull();
    expect(host.querySelector('video')).toBeNull();
    expect(play).not.toHaveBeenCalled();
  });
});
