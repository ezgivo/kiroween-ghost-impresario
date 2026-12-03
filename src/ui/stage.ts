// Stage view: curtain, speech line, answer form. Knows nothing about the engine.

export interface StageHandlers {
  onTyping: () => void; // user is typing -> ghost LISTENING
  onSubmit: (text: string) => void; // user pressed Enter / Answer
}

export interface Stage {
  say(text: string): void;
  openCurtain(): void;
}

export function createStage(root: HTMLElement, handlers: StageHandlers): Stage {
  const curtain = root.querySelector<HTMLElement>('#curtain')!;
  const line = root.querySelector<HTMLElement>('#line')!;
  const form = root.querySelector<HTMLFormElement>('#answer-form')!;
  const input = form.querySelector<HTMLInputElement>('input')!;

  input.addEventListener('input', () => handlers.onTyping());

  // A form submit covers both Enter and the Answer button.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = '';
    handlers.onSubmit(text); // empty text is passed on: the engine calls it nonsense
    input.focus();
  });

  return {
    // textContent (not innerHTML): ghost lines are text, never markup.
    say(text) {
      line.textContent = text;
    },
    // 3.6 adds the slide animation; for now the class is the whole effect.
    openCurtain() {
      curtain.classList.add('is-open');
    },
  };
}
