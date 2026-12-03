// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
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

const css = ['src/style.css', 'src/ui/stage.css', 'src/ui/ghost.css', 'src/ui/result.css']
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

// WCAG contrast ratio between two #rrggbb colors.
function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const cssVar = (name: string): string => new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)![1];

describe('accessibility', () => {
  it('the answer input has a label', () => {
    const input = document.getElementById('answer-input')!;
    expect(document.querySelector(`label[for="${input.id}"]`)).not.toBeNull();
  });

  it('the answer field is a textarea with 3 rows', () => {
    const ta = document.getElementById('answer-input') as HTMLTextAreaElement;
    expect(ta.tagName).toBe('TEXTAREA');
    expect(ta.rows).toBe(3);
  });

  it('the chat history is a polite live log', () => {
    const h = document.getElementById('history')!;
    expect(h.getAttribute('role')).toBe('log');
    expect(h.getAttribute('aria-live')).toBe('polite');
  });

  it('chat panel text reaches contrast 4.5:1', () => {
    for (const bg of ['panel', 'user-bg', 'bg-stage']) {
      expect(contrast(cssVar('fg'), cssVar(bg)), bg).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(cssVar('muted'), cssVar('panel'))).toBeGreaterThanOrEqual(4.5);
  });

  it('the ghost line is a polite live region', () => {
    expect(document.getElementById('line')!.getAttribute('aria-live')).toBe('polite');
  });

  it('focus goes to the input after the curtain opens', () => {
    document.getElementById('enter-btn')!.click();
    expect(document.activeElement).toBe(document.getElementById('answer-input'));
  });

  it('focus goes to "Copy for Kiro" on the result screen', () => {
    document.getElementById('enter-btn')!.click();
    for (const s of plantpal) {
      (document.getElementById('answer-input') as HTMLTextAreaElement).value = s.answer;
      document.getElementById('answer-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
    vi.advanceTimersByTime(2000);
    expect(document.activeElement).toBe(document.getElementById('copy-btn'));
  });

  it('every control is a native, keyboard-usable element', () => {
    const controls = document.querySelectorAll('button, input, textarea');
    expect(controls.length).toBeGreaterThan(0);
    controls.forEach((c) => expect((c as HTMLElement).tabIndex, c.outerHTML).toBeGreaterThanOrEqual(0));
  });

  it('has a visible focus ring', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px/);
  });

  it('text colors reach contrast 4.5:1 on their backgrounds', () => {
    expect(contrast(cssVar('fg'), cssVar('bg'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(cssVar('fg'), cssVar('bg-stage'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(cssVar('muted'), cssVar('bg-stage'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(cssVar('accent'), cssVar('bg'))).toBeGreaterThanOrEqual(4.5);
  });

  it('honors prefers-reduced-motion', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });
});
