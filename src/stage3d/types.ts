// Shared contracts for the 3D stage. Layers and mood params are plain data + small interfaces,
// so the atmosphere, ghost and reaction files can be written separately and plugged in.
import type { Object3D } from 'three';

// What a reaction does to the scene. Pure numbers; the scene applies them.
export interface MoodParams {
  lightColor: number; // spotlight colour, 0xRRGGBB
  lightIntensity: number; // 0..2, 1 = normal
  flicker: number; // 0..1, how much the light stutters
  shake: number; // 0..1, camera shake strength
  fogSurge: number; // 0..1, extra fog density
  calm: number; // 0..1, how slow things drift (1 = very slow)
}

// One thing in the scene (dust, fog, ghost...). The scene calls update() every frame.
export interface Layer {
  object: Object3D;
  update(dt: number, time: number, mood: MoodParams): void;
  dispose(): void;
}

export type Screen = 'lobby' | 'stage' | 'finale' | 'result';

// Public handle returned by createStage3D.
export interface Stage3D {
  readonly supported: boolean; // false = no WebGL: caller keeps the CSS stage
  setScreen(screen: Screen): void; // camera glide + curtains
  setMood(reaction: import('../engine/types').Reaction): void;
  pulse(): void; // short light pulse, e.g. on each new ghost line
  startFinale(): Promise<void>; // 9.5 plugs in here; resolves when the flight is over
  addLayer(layer: Layer): void;
  dispose(): void;
}
