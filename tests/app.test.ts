// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadPage, stubMediaPlay } from './helpers';
import { initApp } from '../src/main';
import { plantpal } from './fixtures/plantpal';

beforeEach(() => {
  vi.useFakeTimers();
  stubMediaPlay();
  loadPage();
  window.history.pushState({}, '', '/?speed=50'); // timing runs 50x faster
  initApp();
});

function submit(text: string) {
  const input = document.querySelector<HTMLTextAreaElement>('#answer-input')!;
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

  it('shows "He is listening..." while the ghost reacts, then his line', () => {
    document.getElementById('enter-btn')!.click();
    submit('an app');
    expect(document.getElementById('typing')!.hidden).toBe(false);
    vi.advanceTimersByTime(800);
    expect(document.getElementById('typing')!.hidden).toBe(true);
    const bubbles = [...document.querySelectorAll('#history .bubble')].map((b) => b.textContent);
    expect(bubbles[1]).toBe('an app'); // user answer, right after the first question
    expect(bubbles.length).toBe(3);
  });

  it('closing line sits right above the two buttons on the result screen', () => {
    document.getElementById('enter-btn')!.click();
    for (const step of plantpal) submit(step.answer);
    vi.advanceTimersByTime(2000);
    expect(document.getElementById('closing-line')!.textContent).toBe(
      'Take this and open it in Kiro. My crew will know what to do.',
    );
    const order = [...document.querySelectorAll('#result #closing-line, #result #copy-btn, #result #zip-btn')].map((e) => e.id);
    expect(order).toEqual(['closing-line', 'copy-btn', 'zip-btn']);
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

  it('the finale runs before #result shows', () => {
    document.getElementById('enter-btn')!.click();
    for (const step of plantpal) submit(step.answer);
    vi.advanceTimersByTime(60); // line done + result delay passed, finale (120 ms) still running
    expect(document.getElementById('finale')).not.toBeNull();
    expect(document.getElementById('result')!.hidden).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(document.getElementById('finale')).toBeNull();
    expect(document.getElementById('result')!.hidden).toBe(false);
  });

  it('typing sends the wandering ghost home', () => {
    document.getElementById('enter-btn')!.click();
    const wander = document.querySelector<HTMLElement>('.ghost-wander')!;
    vi.advanceTimersByTime(6000); // idle: he drifts away
    expect(wander.style.getPropertyValue('--wander-x')).not.toBe('0%');
    document.getElementById('answer-input')!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(wander.style.getPropertyValue('--wander-x')).toBe('0%');
  });
});
