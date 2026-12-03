// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadPage, stubMediaPlay } from './helpers';
import { initApp } from '../src/main';
import { plantpal } from './fixtures/plantpal';

beforeEach(() => {
  vi.useFakeTimers();
  stubMediaPlay();
  loadPage();
  initApp();
});

function submit(text: string) {
  const input = document.querySelector<HTMLInputElement>('#answer-input')!;
  input.value = text;
  document.querySelector<HTMLFormElement>('#answer-form')!.dispatchEvent(
    new Event('submit', { bubbles: true, cancelable: true }),
  );
}

describe('app wiring', () => {
  it('starts in the lobby with the stage hidden', () => {
    expect(document.getElementById('lobby')!.hidden).toBe(false);
    expect(document.getElementById('stage')!.hidden).toBe(true);
  });

  it('Enter opens the curtain and asks the first question', () => {
    document.getElementById('enter-btn')!.click();
    expect(document.getElementById('stage')!.hidden).toBe(false);
    expect(document.getElementById('curtain')!.classList.contains('is-open')).toBe(true);
    expect(document.getElementById('line')!.textContent).toContain('plot');
  });

  it('typing makes the ghost listen; a vague answer disappoints him', () => {
    document.getElementById('enter-btn')!.click();
    document.getElementById('answer-input')!.dispatchEvent(new Event('input', { bubbles: true }));
    const img = document.querySelector<HTMLImageElement>('#ghost img')!;
    expect(img.dataset.reaction).toBe('LISTENING');
    submit('an app');
    expect(img.dataset.reaction).toBe('DISAPPOINTED');
  });

  it('mute button toggles its label', () => {
    const b = document.getElementById('mute-btn')!;
    b.click();
    expect(b.textContent).toBe('Unmute');
    b.click();
    expect(b.textContent).toBe('Mute');
  });

  it('answering the whole fixture reaches the result with 8 files', () => {
    document.getElementById('enter-btn')!.click();
    for (const step of plantpal) submit(step.answer);
    vi.advanceTimersByTime(2000);
    expect(document.getElementById('result')!.hidden).toBe(false);
    expect(document.getElementById('stage')!.hidden).toBe(true);
    expect(document.querySelectorAll('#file-list li').length).toBe(8);
  });
});
