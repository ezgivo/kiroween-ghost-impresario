import type { Reaction } from '../engine/types';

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
  img: HTMLImageElement;
  setReaction(r: Reaction): void;
}

// `play` is injected so this view never imports audio.ts.
export function createGhost(root: HTMLElement, play: (file: string) => void): Ghost {
  const img = document.createElement('img');
  img.className = 'ghost';
  img.alt = 'The ghost impresario';
  // Missing image: CSS ghost shape takes over; never block on assets.
  img.addEventListener('error', () => {
    img.classList.add('ghost--placeholder');
  });
  root.appendChild(img);

  function setReaction(r: Reaction): void {
    const { image, sound } = REACTIONS[r];
    img.classList.remove('ghost--placeholder');
    img.dataset.reaction = r;
    // Remove, reflow, add: restarts the one-shot flicker / shake on a repeat reaction.
    img.classList.remove('is-furious', 'is-thunder');
    void img.offsetWidth;
    img.classList.toggle('is-furious', r === 'FURIOUS');
    img.classList.toggle('is-thunder', r === 'DISAPPOINTED'); // thunder rumbles on this one
    img.src = import.meta.env.BASE_URL + 'assets/images/' + image;
    if (sound) play(sound);
  }

  setReaction('WAITING');
  return { img, setReaction };
}
