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
import { closing } from './engine/lines';
import { REACTIONS } from './ui/ghost';
import { runDemo } from './demo/autoplay';

const RESULT_DELAY_MS = 1500; // time to read "I will stage it" before the result
const THINK_MS = 700; // "He is listening..." pause before his line appears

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
      ghost.setReaction(r.reaction); // face and sound react at once
      stage.setTyping(true);
      // His words follow after a short pause, like a real chat.
      setTimeout(() => {
        stage.setTyping(false);
        stage.say(r.line);
      }, THINK_MS);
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
    // Closing line: approve face + cane tap, as a chat message above the buttons.
    const closingImg = $<HTMLImageElement>('closing-img');
    closingImg.addEventListener('error', () => (closingImg.hidden = true)); // missing art: no broken icon
    closingImg.src = import.meta.env.BASE_URL + 'assets/images/' + REACTIONS.APPROVE.image;
    $('closing-line').textContent = closing();
    audio.play(REACTIONS.APPROVE.sound!);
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
    $('answer-input').focus();
    // Unknown ?demo= values are ignored.
    if (new URLSearchParams(location.search).get('demo') === 'plantpal') {
      void runDemo($<HTMLFormElement>('answer-form'), prefersReducedMotion());
    }
  });
}

// Tests call initApp() themselves after building the DOM.
if (import.meta.env.MODE !== 'test') initApp();
