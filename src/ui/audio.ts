// AudioManager: no sound until unlock() (called from the Enter click).
// Missing files and blocked play() calls are ignored on purpose.

const EFFECT_VOLUME = 0.35;
const AMBIENCE_VOLUME = 0.12;
const MUTE_KEY = 'ghost-muted';
const AMBIENCE_FILE = 'sfx-wind-whisper.mp3';

export type AudioCtor = new (src?: string) => HTMLAudioElement;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export class AudioManager {
  private unlocked = false;
  private muted = false;
  private ambience: HTMLAudioElement | null = null;
  private effects = new Set<HTMLAudioElement>();

  // The Audio constructor and storage are injectable so tests need no browser.
  constructor(
    private AudioImpl: AudioCtor | undefined = (globalThis as { Audio?: AudioCtor }).Audio,
    private store: Store | undefined = (globalThis as { localStorage?: Store }).localStorage,
  ) {
    try {
      this.muted = this.store?.getItem(MUTE_KEY) === '1';
    } catch {
      /* storage blocked: stay unmuted */
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Call from the user's click. Before this, nothing plays. */
  unlock(): void {
    this.unlocked = true;
  }

  /** Play a one-shot effect by bare filename, e.g. 'sfx-cane-tap.mp3'. */
  play(file: string): void {
    const a = this.make(file, EFFECT_VOLUME);
    if (!a) return;
    this.effects.add(a);
    a.addEventListener?.('ended', () => this.effects.delete(a));
    this.start(a);
  }

  startAmbience(): void {
    if (this.ambience) return;
    const a = this.make(AMBIENCE_FILE, AMBIENCE_VOLUME);
    if (!a) return;
    a.loop = true;
    this.ambience = a;
    this.start(a);
  }

  /** Toggle mute, apply it to everything playing, and remember it. */
  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ambience) this.ambience.volume = this.muted ? 0 : AMBIENCE_VOLUME;
    for (const e of this.effects) e.volume = this.muted ? 0 : EFFECT_VOLUME;
    try {
      this.store?.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      /* storage blocked: mute still works this session */
    }
    return this.muted;
  }

  private make(file: string, volume: number): HTMLAudioElement | null {
    if (!this.unlocked || !this.AudioImpl) return null;
    try {
      const a = new this.AudioImpl(import.meta.env.BASE_URL + 'assets/sounds/' + file);
      a.volume = this.muted ? 0 : volume;
      return a;
    } catch {
      return null;
    }
  }

  // play() may throw or return a rejected promise (autoplay block, missing file).
  private start(a: HTMLAudioElement): void {
    try {
      const p = a.play() as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      /* silent */
    }
  }
}
