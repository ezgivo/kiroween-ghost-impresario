// Boot: lobby -> Enter (unlock audio) -> curtain -> interview -> result.
import './style.css';
import './ui/ghost.css';
import './ui/stage.css';
import { AudioManager } from './ui/audio';
import { createGhost } from './ui/ghost';
import { createStage } from './ui/stage';
import { createResult } from './ui/result';
import { start, answer } from './engine/interview';
import { toScript } from './engine/script';
import { buildPackage } from './package/build';
import { buildKiroPrompt } from './package/kiroPrompt';
import { buildZip } from './package/zip';
import { runDemo } from './demo/autoplay';

const RESULT_DELAY_MS = 1500; // time to read "I will stage it" before the result

const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initApp(): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const audio = new AudioManager();

  // Mute works on every screen.
  const muteBtn = $<HTMLButtonElement>('mute-btn');
  const showMute = () => {
    muteBtn.textContent = audio.isMuted() ? 'Unmute' : 'Mute';
    muteBtn.setAttribute('aria-pressed', String(audio.isMuted()));
  };
  showMute();
  muteBtn.addEventListener('click', () => {
    audio.toggleMute();
    showMute();
  });

  const stageEl = $('stage');
  const ghost = createGhost($('ghost'), (f) => audio.play(f));
  let state = start().state;

  const stage = createStage(stageEl, {
    onTyping: () => ghost.setReaction('LISTENING'),
    onSubmit: (text) => {
      const r = answer(state, text);
      state = r.state;
      ghost.setReaction(r.reaction);
      stage.say(r.line);
      if (state.phase === 'APPROVED') setTimeout(showResult, RESULT_DELAY_MS);
    },
  });

  function showResult() {
    const script = toScript(state);
    const files = buildPackage(script);
    stageEl.hidden = true;
    $('result').hidden = false;
    createResult($('result'), files, {
      getPrompt: () => buildKiroPrompt(files),
      downloadZip: async () => {
        const url = URL.createObjectURL(await buildZip(files, 'blob'));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${script.slug}-kiro-package.zip`;
        a.click();
        URL.revokeObjectURL(url);
      },
    });
    $('copy-btn').focus(); // keyboard users land on the primary action
  }

  $('enter-btn').addEventListener('click', () => {
    audio.unlock(); // this click is what allows sound
    audio.play('sfx-door-creak.mp3');
    $('lobby').hidden = true;
    stageEl.hidden = false;
    audio.play('sfx-curtain.mp3');
    audio.startAmbience();
    stage.openCurtain();
    stage.say(start().line);
    ghost.setReaction('WAITING');
    stageEl.querySelector<HTMLInputElement>('input')!.focus();
    // Unknown ?demo= values are ignored.
    if (new URLSearchParams(location.search).get('demo') === 'plantpal') {
      void runDemo($<HTMLFormElement>('answer-form'), prefersReducedMotion());
    }
  });
}

// Tests call initApp() themselves after building the DOM.
if (import.meta.env.MODE !== 'test') initApp();
