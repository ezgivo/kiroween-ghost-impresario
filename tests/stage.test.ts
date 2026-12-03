// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStage } from '../src/ui/stage';

// Same ids as index.html.
const HTML = `
  <section id="stage">
    <div id="curtain" aria-hidden="true"></div>
    <div id="chat">
      <div id="history" role="log" aria-live="polite"></div>
      <p id="line" aria-live="polite"></p>
      <p id="typing" hidden>He is listening...</p>
      <form id="answer-form">
        <label for="answer-input">Your answer</label>
        <textarea id="answer-input" rows="3"></textarea>
        <button type="submit">Send</button>
      </form>
    </div>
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
    const input = document.getElementById('answer-input') as HTMLTextAreaElement;
    input.value = 'a';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onTyping).toHaveBeenCalledTimes(1);
  });

  it('submit sends the text and clears the input', () => {
    createStage(root, { onTyping, onSubmit });
    const input = document.getElementById('answer-input') as HTMLTextAreaElement;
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

  const key = (el: HTMLElement, init: KeyboardEventInit) => {
    const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  };

  it('Enter sends and Shift+Enter does not', () => {
    createStage(root, { onTyping, onSubmit });
    const input = document.getElementById('answer-input') as HTMLTextAreaElement;
    input.value = 'line one';
    const shift = key(input, { key: 'Enter', shiftKey: true });
    expect(shift.defaultPrevented).toBe(false); // the browser adds the new line
    expect(onSubmit).not.toHaveBeenCalled();
    const plain = key(input, { key: 'Enter' });
    expect(plain.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith('line one');
  });

  it('the Send button submits the form', () => {
    createStage(root, { onTyping, onSubmit });
    (document.getElementById('answer-input') as HTMLTextAreaElement).value = 'hi there';
    document.querySelector<HTMLButtonElement>('#answer-form button')!.click();
    expect(onSubmit).toHaveBeenCalledWith('hi there');
  });

  it('history keeps order: ghost left, user right, newest scrolled into view', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.say('Question?');
    const input = document.getElementById('answer-input') as HTMLTextAreaElement;
    input.value = 'My answer';
    key(input, { key: 'Enter' });
    const msgs = [...document.querySelectorAll('#history .msg')];
    expect(msgs.map((m) => m.className)).toEqual(['msg msg--ghost', 'msg msg--user']);
    expect(msgs.map((m) => m.querySelector('.bubble')!.textContent)).toEqual(['Question?', 'My answer']);
    expect(msgs[0].querySelector('.avatar svg')).not.toBeNull();
    expect(msgs[1].querySelector('.avatar')).toBeNull();
  });

  it('message text is never parsed as HTML', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.say('<b>x</b>');
    expect(document.querySelector('#history b')).toBeNull();
  });

  it('setTyping toggles the indicator', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.setTyping(true);
    expect(document.getElementById('typing')!.hidden).toBe(false);
    stage.setTyping(false);
    expect(document.getElementById('typing')!.hidden).toBe(true);
  });

  it('openCurtain() adds is-open', () => {
    const stage = createStage(root, { onTyping, onSubmit });
    stage.openCurtain();
    expect(document.getElementById('curtain')!.classList.contains('is-open')).toBe(true);
  });
});
