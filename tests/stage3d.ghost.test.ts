import { describe, expect, it } from 'vitest';
import { Texture } from 'three';
import { createGhostPlane } from '../src/stage3d/ghostPlane';
import { REACTIONS } from '../src/ui/ghost';
import { NEUTRAL_MOOD } from '../src/stage3d/scene';
import type { Reaction } from '../src/engine/types';

const fake = () => {
  const urls: string[] = [];
  return {
    urls,
    loadTexture: (u: string) => {
      urls.push(u);
      return new Texture();
    },
  };
};

describe('ghostPlane', () => {
  it('changes currentImage per reaction using REACTIONS', () => {
    const f = fake();
    const g = createGhostPlane({ loadTexture: f.loadTexture, baseUrl: '/x/' });
    for (const r of Object.keys(REACTIONS) as Reaction[]) {
      g.setReaction(r);
      expect(g.currentImage).toBe(REACTIONS[r].image);
    }
    expect(f.urls).toContain('/x/assets/images/' + REACTIONS.FURIOUS.image);
    g.dispose();
  });

  it('does not throw when loading fails', () => {
    const g = createGhostPlane({
      baseUrl: '/',
      loadTexture: () => {
        throw new Error('missing');
      },
    });
    expect(() => g.setReaction('APPROVE')).not.toThrow();
    expect(g.currentImage).toBe(REACTIONS.APPROVE.image);
    g.dispose();
  });

  it('update, lookAt and dispose are safe', () => {
    const g = createGhostPlane({ loadTexture: fake().loadTexture, baseUrl: '/' });
    g.lookAt(5, -5);
    expect(() => {
      g.update(0.016, 1, NEUTRAL_MOOD);
      g.update(0.016, 20, NEUTRAL_MOOD);
    }).not.toThrow();
    expect(() => {
      g.dispose();
      g.dispose();
      g.update(0.016, 2, NEUTRAL_MOOD);
      g.setReaction('FURIOUS');
    }).not.toThrow();
  });
});
