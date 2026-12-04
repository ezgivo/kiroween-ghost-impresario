// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createGhost } from '../src/ui/ghost';
import { stubMediaPlay } from './helpers';
import type { Reaction } from '../src/engine/types';

stubMediaPlay(); // jsdom cannot play video
const BASE = import.meta.env.BASE_URL + 'assets/images/';

const cases: [Reaction, string, string | null][] = [
  ['WAITING', 'ghost-waiting.png', null],
  ['LISTENING', 'ghost-listening.png', null],
  ['APPROVE', 'ghost-approve.png', 'sfx-cane-tap.mp3'],
  ['DISAPPOINTED', 'ghost-disappointed.png', 'sfx-thunder.mp3'],
  ['IRRITATED', 'ghost-irritated.png', null],
  ['FURIOUS', 'ghost-furious.png', 'sfx-wail.mp3'],
];

function setup() {
  const root = document.createElement('div');
  const play = vi.fn();
  const ghost = createGhost(root, play);
  return { root, play, ghost };
}

describe('ghost view', () => {
  it('starts in WAITING with no sound', () => {
    const { ghost, play } = setup();
    expect(ghost.img.src).toContain(BASE + 'ghost-waiting.png');
    expect(play).not.toHaveBeenCalled();
  });

  it.each(cases)('%s sets image and sound', (reaction, image, sound) => {
    const { ghost, play } = setup();
    ghost.setReaction(reaction);
    expect(ghost.img.getAttribute('src')).toBe(BASE + image);
    if (sound) expect(play).toHaveBeenCalledWith(sound);
    else expect(play).not.toHaveBeenCalled();
  });

  it('only FURIOUS gets is-furious', () => {
    const { ghost } = setup();
    ghost.setReaction('FURIOUS');
    expect(ghost.img.classList.contains('is-furious')).toBe(true);
    ghost.setReaction('APPROVE');
    expect(ghost.img.classList.contains('is-furious')).toBe(false);
  });

  it('a broken image shows the placeholder; the next reaction clears it', () => {
    const { ghost } = setup();
    ghost.img.dispatchEvent(new Event('error'));
    expect(ghost.img.classList.contains('ghost--placeholder')).toBe(true);
    ghost.setReaction('APPROVE');
    expect(ghost.img.classList.contains('ghost--placeholder')).toBe(false);
  });

  it('wraps the ghost in .ghost-wander and removes the video when its file fails', () => {
    const { root } = setup();
    expect(root.querySelector('.ghost-wander .ghost-float')).not.toBeNull();
    const video = root.querySelector('video')!;
    expect(video).not.toBeNull();
    video.dispatchEvent(new Event('error')); // missing file: PNG stays
    expect(root.querySelector('video')).toBeNull();
  });
});
