// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStage } from '../src/ui/stage';

// Same ids as index.html.
const HTML = `
  <section id="stage">
    <div id="curtain" aria-hidden="true"></div>
    <p id="line" aria-live="polite"></p>
    <form id="answer-form">
      <input id="answer-input" type="text" />
      <button type="submit">Answer</button>
    </form>
  </section>`;

describe('stage view', () => {
  let root: HTMLElement;
  const onTyping = vi.fn();
  const onSubmit = vi.fn();

  beforeEach(() => {
    document.body.innerHTML = HTML;
    root = document.getElementById('stage')!;
    onTyping.mockClear();
    onSubmit.mockClear();
  });

  it('typing fires onTyping', () => {
    createStage(root, { onTyping, onSubmit });
    const input = document.getElementById('answer-input') as HTMLInputElement;
    input.value = 'a';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onTyping).toHaveBeenCalledTimes(1);
  });

  it('submit sends the text and clears the input', () => {
    createStage(root, { onTyping, onSubmit });
    const input = document.getElementById('answer-input') as HTMLInputElement;
    input.value = 'PlantPal';
    document
      .getElementById('answer-form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(onSubmit).toHaveBeenCalledWith('PlantPal');
    expect(input.value).toBe('');
  });

  it('say() updates the line', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.say('Hmm.');
    expect(document.getElementById('line')!.textContent).toBe('Hmm.');
    expect(document.getElementById('line')!.getAttribute('aria-live')).toBe('polite');
  });

  it('openCurtain() adds is-open', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.openCurtain();
    expect(document.getElementById('curtain')!.classList.contains('is-open')).toBe(true);
  });
});
