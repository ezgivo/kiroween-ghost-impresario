import { describe, it } from 'vitest';
import fc from 'fast-check';
import { classify } from '../src/engine/classifier';
import { DODGE_PHRASES } from '../src/engine/words';
import type { Slot } from '../src/engine/types';

const slots: Slot[] = ['PLAY', 'AUDIENCE', 'MAIN_SCENE', 'BOUNDARIES', 'PROPS', 'FINALE'];
const slot = fc.constantFrom(...slots);

describe('classifier properties', () => {
  it('1. deterministic', () =>
    fc.assert(fc.property(fc.string(), slot, fc.array(fc.string()), (t, s, p) => {
      return JSON.stringify(classify(t, s, p)) === JSON.stringify(classify(t, s, p));
    })));

  it('2. one character repeated 2+ times is NONSENSE', () =>
    fc.assert(fc.property(fc.char(), fc.integer({ min: 2, max: 30 }), slot, (c, n, s) => {
      return classify(c.repeat(n), s, []).verdict === 'NONSENSE';
    })));

  it('3. a string with no letters is NONSENSE', () =>
    fc.assert(fc.property(fc.string().filter((t) => !/\p{L}/u.test(t)), slot, (t, s) => {
      return classify(t, s, []).verdict === 'NONSENSE';
    })));

  it('4. any dodge phrase, any case, extra spaces is DODGE', () =>
    fc.assert(fc.property(
      fc.constantFrom(...DODGE_PHRASES), fc.array(fc.boolean(), { minLength: 12, maxLength: 12 }),
      fc.constantFrom('', ' ', '  ', '\t'), slot,
      (phrase, flips, pad, s) => {
        const cased = [...phrase].map((ch, i) => (flips[i % 12] ? ch.toUpperCase() : ch)).join('');
        const spaced = pad + cased.replace(/ /g, '  ') + pad;
        return classify(spaced, s, []).verdict === 'DODGE';
      },
    )));
});
