// Stage view: curtain, chat history, typing indicator, answer form. Knows nothing about the engine.

export interface StageHandlers {
  onTyping: () => void; // user is typing -> ghost LISTENING
  onSubmit: (text: string) => void; // user pressed Enter / Send
}

export interface Stage {
  // ghost message; wordMs > 0 reveals it word by word, otherwise all at once
  say(text: string, opts?: { wordMs?: number; onDone?: () => void }): void;
  setTyping(on: boolean): void; // "He is listening..."
  openCurtain(): void;
}

// Our own tiny ghost (inline SVG, no external icon).
const AVATAR_SVG =
  '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">' +
  '<path d="M12 2C7.6 2 5 5.2 5 9v12l2.3-2 2.4 2 2.3-2 2.3 2 2.4-2 2.3 2V9c0-3.8-2.6-7-7-7z" fill="#e8e3d6"/>' +
  '<circle cx="9.5" cy="10" r="1.6" fill="#14111c"/><circle cx="14.5" cy="10" r="1.6" fill="#14111c"/></svg>';

export function createStage(root: HTMLElement, handlers: StageHandlers): Stage {
  const curtain = root.querySelector<HTMLElement>('#curtain')!;
  const line = root.querySelector<HTMLElement>('#line');
  const history = root.querySelector<HTMLElement>('#history')!;
  const typing = root.querySelector<HTMLElement>('#typing');
  const form = root.querySelector<HTMLFormElement>('#answer-form')!;
  const input = form.querySelector<HTMLTextAreaElement>('#answer-input')!;

  // textContent (not innerHTML) for text: lines and answers are never markup.
  // Returns the word spans when `words` is set. The full text is in the DOM from the start
  // (words only fade in), so screen readers and layout see the whole line at once.
  function addMessage(who: 'ghost' | 'user', text: string, words = false): HTMLElement[] {
    const msg = document.createElement('div');
    msg.className = `msg msg--${who}`;
    if (who === 'ghost') {
      const av = document.createElement('span');
      av.className = 'avatar';
      av.innerHTML = AVATAR_SVG; // constant string, no user data
      msg.appendChild(av);
    }
    const bubble = document.createElement('p');
    bubble.className = 'bubble';
    const spans: HTMLElement[] = [];
    if (words) {
      // split(/(\s+)/) keeps the spaces, so textContent equals the original text.
      for (const part of text.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) bubble.append(part);
        else {
          const w = document.createElement('span');
          w.className = 'w';
          w.textContent = part;
          bubble.appendChild(w);
          spans.push(w);
        }
      }
    } else bubble.textContent = text;
    msg.appendChild(bubble);
    history.appendChild(msg);
    history.scrollTop = history.scrollHeight; // always show the newest
    return spans;
  }

  // Fade the words in one by one. Plain timeouts, so fake timers drive it in tests.
  function reveal(spans: HTMLElement[], wordMs: number, done?: () => void): void {
    let i = 0;
    const next = () => {
      if (i < spans.length) {
        spans[i++].classList.add('is-shown');
        setTimeout(next, wordMs);
      } else done?.();
    };
    next();
  }

  // Dust: 16 specks with fixed numbers (no randomness), drifting up slowly.
  if (!root.querySelector('#dust')) {
    const dust = document.createElement('div');
    dust.id = 'dust';
    dust.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 16; i++) {
      const d = document.createElement('i');
      d.style.cssText =
        `left:${(i * 37 + 11) % 100}%;width:${2 + (i % 3)}px;height:${2 + (i % 3)}px;` +
        `animation-duration:${20 + ((i * 7) % 15)}s;animation-delay:-${(i * 5) % 30}s`;
      dust.appendChild(d);
    }
    root.insertBefore(dust, curtain);
  }

  // Grow with the text; CSS sets the 3-row minimum and 8-row maximum.
  const grow = () => {
    input.style.height = 'auto';
    if (input.scrollHeight) input.style.height = `${input.scrollHeight}px`;
  };

  input.addEventListener('input', () => {
    grow();
    handlers.onTyping();
  });

  // Enter sends, Shift+Enter is a new line. Skip while an IME is composing.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  // A form submit covers both Enter and the Send button.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = '';
    grow();
    addMessage('user', text.trim() || '...');
    handlers.onSubmit(text); // empty text is passed on: the engine calls it nonsense
    input.focus();
  });

  return {
    say(text, opts = {}) {
      if (line) line.textContent = text; // the hidden mirror always has the full line
      const wordMs = opts.wordMs ?? 0;
      if (wordMs > 0) reveal(addMessage('ghost', text, true), wordMs, opts.onDone);
      else {
        addMessage('ghost', text);
        opts.onDone?.();
      }
    },
    setTyping(on) {
      if (typing) typing.hidden = !on;
      if (on) history.scrollTop = history.scrollHeight;
    },
    openCurtain() {
      void curtain.offsetWidth; // flush styles first, so the slide always animates
      curtain.classList.add('is-open');
    },
  };
}
