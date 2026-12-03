import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { REACTIONS } from '../src/ui/ghost';

// Every file the app asks for must exist in public/assets (missing ones fall back to placeholders at runtime).
describe('assets', () => {
  it('every reaction image and sound exists', () => {
    for (const { image, sound } of Object.values(REACTIONS)) {
      expect(existsSync(`public/assets/images/${image}`)).toBe(true);
      if (sound) expect(existsSync(`public/assets/sounds/${sound}`)).toBe(true);
    }
    for (const s of ['sfx-door-creak.mp3', 'sfx-curtain.mp3', 'sfx-wind-whisper.mp3'])
      expect(existsSync(`public/assets/sounds/${s}`)).toBe(true);
  });

  it('the stage backdrop is wired in CSS and exists', () => {
    expect(readFileSync('src/ui/stage.css', 'utf8')).toContain('/assets/images/stage.png');
    expect(existsSync('public/assets/images/stage.png')).toBe(true);
  });
});
