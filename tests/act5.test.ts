// @vitest-environment jsdom
// Act 5: layout, pace, smooth motion.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createGhost } from '../src/ui/ghost';
import { createStage } from '../src/ui/stage';
import { getSpeed } from '../src/main';

describe('?speed option', () => {
  it('defaults to 1 and ignores bad values', () => {
    for (const q of ['', '?speed=0', '?speed=-3', '?speed=abc']) expect(getSpeed(q), q).toBe(1);
  });
  it('reads a positive number', () => {
    expect(getSpeed('?speed=50')).toBe(50);
    expect(getSpeed('?demo=plantpal&speed=2.5')).toBe(2.5);
  });
});

describe('ghost layers', () => {
  const make = () => {
    const root = document.createElement('div');
    return { root, ghost: createGhost(root, () => {}) };
  };

  it('has two stacked layers; exactly one is visible', () => {
    const { root, ghost } = make();
    const layers = root.querySelectorAll('img.ghost');
    expect(layers.length).toBe(2);
    expect(root.querySelectorAll('img.is-visible').length).toBe(1);
    ghost.setReaction('APPROVE');
    expect(root.querySelectorAll('img.is-visible').length).toBe(1);
  });

  it('a new face goes to the other layer; ghost.img follows the visible one', () => {
    const { root, ghost } = make();
    const first = ghost.img;
    ghost.setReaction('IRRITATED');
    expect(ghost.img).not.toBe(first);
    expect(ghost.img.classList.contains('is-visible')).toBe(true);
    expect(first.classList.contains('is-visible')).toBe(false);
    expect(root.querySelector('.ghost-rig')!.getAttribute('data-reaction')).toBe('IRRITATED');
  });

  it('the same face does not swap layers; repeated LISTENING is a no-op', () => {
    const { ghost } = make();
    ghost.setReaction('LISTENING');
    const l = ghost.img;
    ghost.setReaction('LISTENING');
    expect(ghost.img).toBe(l);
    ghost.setReaction('FURIOUS');
    const f = ghost.img;
    ghost.setReaction('FURIOUS');
    expect(ghost.img).toBe(f);
  });

  it('keeps the screen blend in CSS and only moves transform / opacity', () => {
    const css = readFileSync('src/ui/ghost.css', 'utf8');
    expect(css).toMatch(/\.ghost\s*\{[^}]*mix-blend-mode:\s*screen/);
    expect(css).toMatch(/\.ghost\s*\{[^}]*transition:\s*opacity\s*0\.7s/); // 600-800 ms crossfade
  });
});

describe('stage.say', () => {
  const HTML = `<section id="stage"><div id="curtain"></div><div id="chat"><div id="history"></div>
    <p id="line"></p><p id="typing" hidden></p>
    <form id="answer-form"><textarea id="answer-input"></textarea><button>Send</button></form></div></section>`;
  const setup = () => {
    document.body.innerHTML = HTML;
    return createStage(document.getElementById('stage')!, { onTyping() {}, onSubmit() {} });
  };

  it('with wordMs keeps the whole text in the DOM and shows words one by one', () => {
    vi.useFakeTimers();
    const stage = setup();
    const done = vi.fn();
    stage.say('One two three', { wordMs: 100, onDone: done });
    const bubble = document.querySelector('.bubble')!;
    expect(bubble.textContent).toBe('One two three');
    const shown = () => bubble.querySelectorAll('.w.is-shown').length;
    expect(shown()).toBe(1);
    vi.advanceTimersByTime(100);
    expect(shown()).toBe(2);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(shown()).toBe(3);
    expect(done).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('without wordMs shows everything at once and calls onDone', () => {
    const stage = setup();
    const done = vi.fn();
    stage.say('One two', { onDone: done });
    expect(document.querySelectorAll('.w').length).toBe(0);
    expect(document.querySelector('.bubble')!.textContent).toBe('One two');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('adds aria-hidden dust specks', () => {
    setup();
    expect(document.querySelectorAll('#dust i').length).toBeGreaterThan(5);
    expect(document.getElementById('dust')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('layout contrast', () => {
  // Worst case: the 86% dark panel over a pure white pixel of the stage.
  const mix = (c: number, a: number) => Math.round(c * a + 255 * (1 - a));
  const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const css = readFileSync('src/ui/stage.css', 'utf8');
  const m = /#chat\s*\{[^}]*background:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(css)!;
  const [r, g, b, a] = [+m[1], +m[2], +m[3], +m[4]];
  const panel = lum(mix(r, a), mix(g, a), mix(b, a));
  const ratio = (l: number) => (Math.max(l, panel) + 0.05) / (Math.min(l, panel) + 0.05);

  it('text and muted text stay at 4.5:1 or better on the blurred panel', () => {
    expect(ratio(lum(0xe8, 0xe3, 0xd6))).toBeGreaterThanOrEqual(4.5); // --fg
    expect(ratio(lum(0xb3, 0xad, 0x9f))).toBeGreaterThanOrEqual(4.5); // --muted
  });

  it('puts the chat on the left and the ghost behind its edge', () => {
    expect(css).toMatch(/#chat\s*\{[^}]*left:\s*var\(--gap\)/);
    expect(css).toMatch(/backdrop-filter:\s*blur/);
    expect(css).toMatch(/#ghost\s*\{[^}]*height:\s*min\(85vh/);
  });
});
