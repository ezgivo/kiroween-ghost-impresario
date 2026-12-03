// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createGhost } from '../src/ui/ghost';
import type { Reaction } from '../src/engine/types';

const REACTIONS: Reaction[] = ['WAITING', 'LISTENING', 'APPROVE', 'DISAPPOINTED', 'IRRITATED', 'FURIOUS'];

describe('visual polish', () => {
  it('FURIOUS adds .is-furious; other reactions remove it', () => {
    const ghost = createGhost(document.createElement('div'), () => {});
    ghost.setReaction('FURIOUS');
    expect(ghost.img.classList.contains('is-furious')).toBe(true);
    ghost.setReaction('APPROVE');
    expect(ghost.img.classList.contains('is-furious')).toBe(false);
  });

  it('DISAPPOINTED adds .is-thunder (shake); other reactions remove it', () => {
    const ghost = createGhost(document.createElement('div'), () => {});
    ghost.setReaction('DISAPPOINTED');
    expect(ghost.img.classList.contains('is-thunder')).toBe(true);
    ghost.setReaction('IRRITATED');
    expect(ghost.img.classList.contains('is-thunder')).toBe(false);
  });

  it('every reaction shows the placeholder when its image is missing', () => {
    const ghost = createGhost(document.createElement('div'), () => {});
    for (const r of REACTIONS) {
      ghost.setReaction(r);
      ghost.img.dispatchEvent(new Event('error'));
      expect(ghost.img.classList.contains('ghost--placeholder'), r).toBe(true);
      expect(ghost.img.dataset.reaction).toBe(r);
    }
  });

  // Every CSS file with an animation must switch it off under reduced motion.
  it('turns every animation off under prefers-reduced-motion', () => {
    for (const f of ['src/style.css', 'src/ui/ghost.css', 'src/ui/stage.css']) {
      const css = readFileSync(f, 'utf8');
      if (!/@keyframes|animation:|transition:/.test(css)) continue;
      const m = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*)\}/.exec(css);
      expect(m, f).not.toBeNull();
      expect(m![1], f).toMatch(/animation:\s*none/);
      if (/transition:/.test(css.replace(m![0], ''))) expect(m![1], f).toMatch(/transition:\s*none/);
    }
  });

  it('the CSS defines the curtain slide, ghost float and furious flicker', () => {
    const stage = readFileSync('src/ui/stage.css', 'utf8');
    const ghost = readFileSync('src/ui/ghost.css', 'utf8');
    expect(stage).toMatch(/#curtain[^{]*\{[^}]*transition/);
    expect(ghost).toMatch(/@keyframes float/);
    expect(ghost).toMatch(/\.is-furious[^{]*\{[^}]*animation/);
    expect(ghost).toMatch(/@keyframes shake/);
    expect(stage).toMatch(/@keyframes msg-in/);
    expect(stage).toMatch(/@keyframes dot/);
  });
});
