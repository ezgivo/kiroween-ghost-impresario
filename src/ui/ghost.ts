import type { Reaction } from '../engine/types';
import { createWander } from './wander';
import { createGhostVideo } from './ghostVideo';

// The ghost owns the reaction -> image + sound map (sound = bare filename or null).
export const REACTIONS: Record<Reaction, { image: string; sound: string | null }> = {
  WAITING: { image: 'ghost-waiting.png', sound: null },
  LISTENING: { image: 'ghost-listening.png', sound: null },
  APPROVE: { image: 'ghost-approve.png', sound: 'sfx-cane-tap.mp3' },
  DISAPPOINTED: { image: 'ghost-disappointed.png', sound: 'sfx-thunder.mp3' },
  IRRITATED: { image: 'ghost-irritated.png', sound: null },
  FURIOUS: { image: 'ghost-furious.png', sound: 'sfx-wail.mp3' },
};

export interface Ghost {
  readonly img: HTMLImageElement; // the layer that is visible right now
  setReaction(r: Reaction): void;
  touch(): void; // typing or a new line: send him home, restart the idle timer
}

const url = (image: string) => import.meta.env.BASE_URL + 'assets/images/' + image;

// `play` is injected so this view never imports audio.ts.
// DOM: glow + float (idle) > rig (held pose) > fx (one-shot move) > two stacked <img> layers.
// Separate wrappers let the moves add up without one animation overwriting another.
export function createGhost(root: HTMLElement, play: (file: string) => void): Ghost {
  const el = (cls: string, parent: HTMLElement) => {
    const d = document.createElement('div');
    d.className = cls;
    parent.appendChild(d);
    return d;
  };
  // Wander wrapper: moves glow and body together, on top of float, rig and fx.
  const wanderEl = el('ghost-wander', root);
  el('ghost-glow', wanderEl).setAttribute('aria-hidden', 'true');
  const rig = el('ghost-rig', el('ghost-float', wanderEl));
  const fx = el('ghost-fx', rig);

  // Two layers: the new face loads on the hidden one, then they crossfade.
  const layers = [0, 1].map(() => {
    const img = document.createElement('img');
    img.className = 'ghost';
    img.alt = 'The ghost impresario';
    // Missing image: CSS ghost shape takes over; never block on assets.
    img.addEventListener('error', () => img.classList.add('ghost--placeholder'));
    fx.appendChild(img);
    return img;
  });
  layers[1].alt = ''; // the hidden twin is not announced twice
  layers[1].setAttribute('aria-hidden', 'true');

  // Preload every face once so a crossfade never meets an empty layer.
  Object.values(REACTIONS).forEach(({ image }) => {
    new Image().src = url(image);
  });

  // Optional loop video over the PNG. It shows only if the file loads; else the PNG stays.
  createGhostVideo(fx, { src: import.meta.env.BASE_URL + 'assets/video/ghost-waiting-loop.mp4', poster: url(REACTIONS.WAITING.image) });
  const wander = createWander(wanderEl);

  let active = 0;
  let current: Reaction | null = null;
  const show = (i: number) => {
    layers.forEach((l, n) => {
      l.classList.toggle('is-visible', n === i);
      l.alt = n === i ? 'The ghost impresario' : '';
      if (n === i) l.removeAttribute('aria-hidden');
      else l.setAttribute('aria-hidden', 'true');
    });
    active = i;
  };

  function setReaction(r: Reaction): void {
    if (r === 'LISTENING' && current === 'LISTENING') return; // every keystroke calls this
    current = r;
    const { image, sound } = REACTIONS[r];
    const visible = layers[active];

    // Swap layers only when the face changes (or the old one failed to load).
    if (!visible.getAttribute('src')?.endsWith(image) || visible.classList.contains('ghost--placeholder')) {
      const next = layers[1 - active];
      next.classList.remove('ghost--placeholder');
      next.src = url(image);
      show(1 - active);
    }
    const now = layers[active];
    layers.forEach((l) => (l.dataset.reaction = r));
    rig.dataset.reaction = r;

    // Remove, reflow, add: restarts the one-shot move on a repeat reaction.
    for (const t of [now, fx]) t.classList.remove('is-furious', 'is-thunder', 'is-approve', 'is-irritated');
    void fx.offsetWidth;
    for (const t of [now, fx]) {
      t.classList.toggle('is-furious', r === 'FURIOUS');
      t.classList.toggle('is-thunder', r === 'DISAPPOINTED'); // the sink pose; name kept from Act 4
      t.classList.toggle('is-approve', r === 'APPROVE');
      t.classList.toggle('is-irritated', r === 'IRRITATED');
    }
    if (sound) play(sound);
  }

  // First face: no crossfade, just show layer 0.
  layers[0].src = url(REACTIONS.WAITING.image);
  show(0);
  layers.forEach((l) => (l.dataset.reaction = 'WAITING'));
  rig.dataset.reaction = 'WAITING';
  current = 'WAITING';

  return {
    get img() {
      return layers[active];
    },
    setReaction,
    touch: wander.touch,
  };
}
