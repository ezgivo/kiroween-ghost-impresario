import { describe, it, expect, beforeEach } from 'vitest';
import { AudioManager, type AudioCtor } from '../src/ui/audio';

// Fake Audio: records every instance so tests can inspect it.
let made: FakeAudio[] = [];
let rejectPlay = false;
class FakeAudio {
  volume = 1;
  loop = false;
  played = 0;
  constructor(public src: string) {
    made.push(this);
  }
  play() {
    this.played++;
    return rejectPlay ? Promise.reject(new Error('blocked')) : Promise.resolve();
  }
}
const Ctor = FakeAudio as unknown as AudioCtor;
const memStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

beforeEach(() => {
  made = [];
  rejectPlay = false;
});

describe('AudioManager', () => {
  it('plays nothing before unlock', () => {
    const am = new AudioManager(Ctor, memStore());
    am.play('sfx-cane-tap.mp3');
    am.startAmbience();
    expect(made.length).toBe(0);
  });

  it('plays effects and ambience after unlock with the right url and volume', () => {
    const am = new AudioManager(Ctor, memStore());
    am.unlock();
    am.play('sfx-cane-tap.mp3');
    am.startAmbience();
    expect(made[0].src).toBe(import.meta.env.BASE_URL + 'assets/sounds/sfx-cane-tap.mp3');
    expect(made[0].volume).toBe(0.35);
    expect(made[1].src).toBe(import.meta.env.BASE_URL + 'assets/sounds/sfx-wind-whisper.mp3');
    expect(made[1].volume).toBe(0.12);
    expect(made[1].loop).toBe(true);
  });

  it('mute sets volume 0 now and for later sounds, and is remembered', () => {
    const store = memStore();
    const am = new AudioManager(Ctor, store);
    am.unlock();
    am.startAmbience();
    expect(am.toggleMute()).toBe(true);
    expect(made[0].volume).toBe(0);
    am.play('sfx-thunder.mp3');
    expect(made[1].volume).toBe(0);
    expect(new AudioManager(Ctor, store).isMuted()).toBe(true);
    am.toggleMute();
    expect(made[0].volume).toBe(0.12);
  });

  it('a rejected or throwing play() does not throw', async () => {
    const am = new AudioManager(Ctor, memStore());
    am.unlock();
    rejectPlay = true;
    expect(() => am.play('sfx-wail.mp3')).not.toThrow();
    FakeAudio.prototype.play = () => {
      throw new Error('boom');
    };
    expect(() => am.play('sfx-wail.mp3')).not.toThrow();
    await Promise.resolve();
  });
});
