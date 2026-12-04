// Builds the full 3D stage: scene + dust + fog + ghost plane + mood table.
// The app talks only to this handle. If anything is missing, `supported` is false
// and the page keeps the CSS stage.
import type { Reaction } from '../engine/types';
import type { Stage3D } from './types';
import { createStage3D, type Stage3DOptions } from './scene';
import { createDust } from './particles';
import { createFog } from './fog';
import { createGhostPlane } from './ghostPlane';
import { moodFor } from './reactions';

export interface MountedStage3D extends Stage3D {
  setReaction(r: Reaction): void; // ghost face + mood in one call
}

export function mountStage3D(parent: HTMLElement, opts: Stage3DOptions = {}): MountedStage3D {
  const base = createStage3D(parent, { moodFor, ...opts });
  if (!base.supported) return { ...base, setReaction() {} };

  const ghost = createGhostPlane();
  base.addLayer(createFog());
  base.addLayer(createDust());
  base.addLayer(ghost);

  // Ghost leans toward the pointer.
  const onMove = (e: PointerEvent) =>
    ghost.lookAt((e.clientX / (window.innerWidth || 1)) * 2 - 1, (e.clientY / (window.innerHeight || 1)) * 2 - 1);
  window.addEventListener('pointermove', onMove);

  return {
    ...base,
    setReaction(r) {
      ghost.setReaction(r);
      base.setMood(r);
      if (r !== 'LISTENING' && r !== 'WAITING') base.pulse(); // a reaction lights a flash
    },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      base.dispose();
    },
  };
}
