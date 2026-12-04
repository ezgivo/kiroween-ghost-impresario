// Boot: lobby -> Enter (unlock audio) -> curtain -> interview -> result.
import './style.css';
import './ui/ghost.css';
import './ui/stage.css';
import './ui/wander.css';
import './ui/ghostVideo.css';
import './ui/finale.css';
import './stage3d/scene.css';
import { mountStage3D, type MountedStage3D } from './stage3d/mount';
import { playFinale } from './ui/finale';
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
import { reactionFor } from './engine/escalation';
import { createClient, type LiveClient } from './live/client';
import { pickMode, wantsLive, type Mode } from './live/mode';
import { tagToVerdict } from './live/tags';
import type { PackageFile, Reaction } from './engine/types';

const FALLBACK_LINE = 'The wires are cut. Back to my rules.';

const RESULT_DELAY_MS = 1500; // time to read "I will stage it" before the result
const THINK_MS = 700; // "He is listening..." pause before his line appears
const REACT_MS = 1200; // demo only: pause after sending before his face reacts
const WORD_MS = 90; // one word of his line appears every WORD_MS

// ?speed=N divides every wait; missing or invalid means 1. Tests and CI pass a big N.
export function getSpeed(search = location.search): number {
  const n = Number(new URLSearchParams(search).get('speed'));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// `client`: tests pass a fake bridge client (or null). Default: the real one, except under tests.
export function initApp(opts: { client?: LiveClient | null; stage3d?: MountedStage3D | null } = {}): { finaleThenResult(): void } {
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

  const speed = getSpeed();
  const isDemo = () => new URLSearchParams(location.search).get('demo') === 'plantpal'; // read when used
  const reduced = prefersReducedMotion();
  const wordMs = reduced ? 0 : WORD_MS / speed; // reduced motion: lines appear at once
  const wait = (fn: () => void, ms: number) => setTimeout(fn, ms / speed);
  // Resolves when the ghost has finished reacting and speaking; the demo waits on it.
  let settled: Promise<void> = Promise.resolve();

  // Live Kiro mode (Act 6): a local bridge answers; otherwise Theatre, silently.
  const client = opts.client !== undefined ? opts.client : import.meta.env.MODE === 'test' ? null : createClient();
  let mode: Mode = 'rules';
  let liveStreak = 0; // counted here with the same rule as Theatre; reactionFor is reused as is
  let liveFiles: PackageFile[] | null = null;
  let liveDone = false; // Kiro said [[ghost: done]] and the line has been shown
  const badge = $('mode-badge');
  const showBadge = (note = '') => {
    badge.textContent = mode === 'live' ? 'Live Kiro' : 'Theatre' + note;
    badge.dataset.mode = mode;
    const cm = document.getElementById('chat-mode');
    if (cm) cm.textContent = mode === 'live' ? 'Live Kiro' : 'Theatre';
    badge.title = mode === 'live' && client ? `Project: ${client.project()}` : '';
  };
  showBadge();
  const search0 = location.search;
  if (client && new URLSearchParams(search0).get('mode') !== 'rules' && !isDemo()) {
    void client.detect().then((found) => {
      mode = pickMode(location.search, found);
      showBadge(wantsLive(location.search) && !found ? ' (no bridge found)' : '');
    });
  }

  const stageEl = $('stage');
  const domGhost = createGhost($('ghost'), (f) => audio.play(f));
  // 3D stage (Act 9): null under tests and when WebGL is missing; then the CSS stage stays.
  let s3d: MountedStage3D | null =
    // The photo stage (stage.png) is the default look. The 3D stage is opt-in with `?3d`.
    opts.stage3d !== undefined ? opts.stage3d : import.meta.env.MODE === 'test' || reduced || !new URLSearchParams(location.search).has('3d') ? null : mountStage3D(document.body, { finaleMs: 6000 / speed, onSlow: () => dropTo2D() });
  if (s3d && !s3d.supported) s3d = null;
  // Too slow (9.7): drop the 3D stage for good and show the CSS stage again.
  function dropTo2D() {
    s3d?.dispose();
    s3d = null;
    document.body.classList.remove('has-3d');
  }
  if (s3d) {
    document.body.classList.add('has-3d');
    s3d.setScreen('lobby');
  }
  // One ghost handle: the DOM ghost keeps sound and CSS fallback, the 3D ghost mirrors it.
  const ghost = {
    setReaction(r: Reaction) {
      domGhost.setReaction(r);
      s3d?.setReaction(r);
    },
    touch: domGhost.touch,
  };
  let state = start().state;

  const stage = createStage(stageEl, {
    onTyping: () => {
      ghost.touch(); // wander timer resets while the user types
      ghost.setReaction('LISTENING');
    },
    onSubmit: (text) => {
      if (mode === 'live' && client) return liveSubmit(text, client);
      const r = answer(state, text);
      state = r.state;
      const approved = state.phase === 'APPROVED'; // decided now, not when the timer fires
      stage.setTyping(true);
      ghost.touch(); // a new line starts: he comes home
      settled = new Promise<void>((resolve) => {
        const speak = () => {
          // His words follow after a short pause, like a real chat.
          wait(() => {
            stage.setTyping(false);
            stage.say(r.line, {
              wordMs,
              onDone: () => {
                if (approved) wait(finaleThenResult, RESULT_DELAY_MS);
                resolve();
              },
            });
          }, THINK_MS);
        };
        const react = () => {
          ghost.setReaction(r.reaction); // face and sound
          speak();
        };
        // Real users: face reacts at once. Demo: a human-like beat first.
        if (isDemo()) wait(react, REACT_MS);
        else react();
      });
    },
  });

  // Live: the user's text goes to Kiro; his line and tag come back. No classifying here.
  function liveSubmit(text: string, c: LiveClient) {
    stage.setTyping(true); // "He is listening..."
    ghost.touch();
    ghost.setReaction('LISTENING');
    c.send(text);
  }

  function toTheatre() {
    if (mode !== 'live') return;
    mode = 'rules';
    liveDone = false;
    liveFiles = null;
    showBadge();
    stage.setTyping(false);
    state = start().state; // Theatre starts its own interview
    ghost.setReaction('IRRITATED');
    stage.say(`${FALLBACK_LINE} ${start().line}`, { wordMs });
  }

  function tryLiveFinish() {
    if (mode === 'live' && liveDone && liveFiles) finaleThenResult();
  }

  if (client) {
    client.onLine((line, tag) => {
      if (mode !== 'live') return;
      const verdict = tagToVerdict(tag);
      if (verdict) {
        liveStreak = verdict === 'CLEAR' ? 0 : liveStreak + 1;
        ghost.setReaction(reactionFor(verdict, liveStreak));
      } else ghost.setReaction(tag === 'done' ? 'APPROVE' : 'WAITING'); // confirm keeps the streak
      stage.setTyping(false);
      stage.say(line || '...', {
        wordMs,
        onDone: () => {
          if (tag === 'done') {
            liveDone = true;
            tryLiveFinish();
          }
        },
      });
    });
    client.onFiles((files) => {
      if (mode !== 'live') return;
      if (files.length === 0) return toTheatre(); // nothing written: fall back
      liveFiles = files;
      tryLiveFinish();
    });
    client.onFail(toTheatre);
  }

  // Approval -> finale -> #result. Live mode (Act 6.4) calls this when Kiro says [[ghost: done]].
  // The timer is a backup so the result never depends on a promise tick; `shown` makes it run once.
  let shown = false;
  function finaleThenResult() {
    if (shown) return;
    const go = () => {
      if (shown) return;
      shown = true;
      showResult();
    };
    const ms = reduced ? 1000 : 6000 / speed;
    s3d?.setScreen('finale');
    void playFinale(document.body, { ms, reducedMotion: reduced, play: (f) => audio.play(f), stage3d: s3d ?? undefined }).then(go);
    setTimeout(go, s3d ? ms + 1500 : ms); // 3D runs on frames: give it a margin
  }

  function showResult() {
    const live = mode === 'live' ? liveFiles : null; // Live: the real files Kiro wrote
    const script = live ? null : toScript(state);
    const files = live ?? buildPackage(script!);
    const slug = live ? /^\.kiro\/specs\/([^/]+)\//.exec(live[0].path)?.[1] ?? 'project' : script!.slug;
    client?.close();
    s3d?.setScreen('result');
    stageEl.hidden = true;
    $('result').hidden = false;
    createResult($('result'), files, {
      getPrompt: () => buildKiroPrompt(files),
      downloadZip: async () => {
        const url = URL.createObjectURL(await buildZip(files, 'blob'));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}-kiro-package.zip`;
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
    s3d?.setScreen('stage');
    settled = new Promise<void>((resolve) => stage.say(start().line, { wordMs, onDone: resolve }));
    ghost.setReaction('WAITING');
    $('answer-input').focus();
    // Unknown ?demo= values are ignored.
    if (isDemo()) {
      void runDemo($<HTMLFormElement>('answer-form'), { reduced, speed, settled: () => settled });
    }
  });

  return { finaleThenResult };
}

// Tests call initApp() themselves after building the DOM.
if (import.meta.env.MODE !== 'test') initApp();
