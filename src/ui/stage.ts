// Stage view: curtain, chat history, typing indicator, answer form. Knows nothing about the engine.

export interface StageHandlers {
  onTyping: () => void; // user is typing -> ghost LISTENING
  onSubmit: (text: string) => void; // user pressed Enter / Send
}

export interface Stage {
  say(text: string): void; // ghost message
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
  function addMessage(who: 'ghost' | 'user', text: string): void {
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
    bubble.textContent = text;
    msg.appendChild(bubble);
    history.appendChild(msg);
    history.scrollTop = history.scrollHeight; // always show the newest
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
    say(text) {
      if (line) line.textContent = text;
      addMessage('ghost', text);
    },
    setTyping(on) {
      if (typing) typing.hidden = !on;
      if (on) history.scrollTop = history.scrollHeight;
    },
    openCurtain() {
      curtain.classList.add('is-open');
    },
  };
}
