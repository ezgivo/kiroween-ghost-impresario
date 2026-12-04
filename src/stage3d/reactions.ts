// Pure mood parameters per reaction. The scene applies them (see scene.ts setMood).
import type { Reaction } from '../engine/types';
import type { MoodParams } from './types';

export function moodFor(r: Reaction): MoodParams {
  switch (r) {
    case 'APPROVE':
      return { lightColor: 0xffd9a0, lightIntensity: 1.2, flicker: 0, shake: 0, fogSurge: 0, calm: 0.9 };
    case 'DISAPPOINTED':
      return { lightColor: 0x9ab4d8, lightIntensity: 0.45, flicker: 0, shake: 0, fogSurge: 0.15, calm: 0.7 };
    case 'IRRITATED':
      return { lightColor: 0xffc080, lightIntensity: 0.9, flicker: 0.6, shake: 0, fogSurge: 0.3, calm: 0.3 };
    case 'FURIOUS':
      return { lightColor: 0xff2a1a, lightIntensity: 1.5, flicker: 0.9, shake: 1, fogSurge: 1, calm: 0 };
    case 'LISTENING':
      return { lightColor: 0xfff0d0, lightIntensity: 1.1, flicker: 0, shake: 0, fogSurge: 0, calm: 0.5 };
    case 'WAITING':
    default:
      return { lightColor: 0xfff0d0, lightIntensity: 1, flicker: 0, shake: 0, fogSurge: 0, calm: 0.5 };
  }
}
