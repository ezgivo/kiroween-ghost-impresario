import { describe, it, expect } from 'vitest';
import { normalize, tokens, contentWords } from '../src/engine/text';

describe('text helpers', () => {
  it('normalize lowercases, straightens quotes, collapses spaces', () => {
    expect(normalize('  I  DON\u2019T   know ')).toBe("i don't know");
  });
  it('tokens keeps apostrophes and hyphens', () => {
    expect(tokens("Don't go-away, now!")).toEqual(["don't", 'go-away', 'now']);
  });
  it('"an app" has 0 content words', () => {
    expect(contentWords('an app')).toHaveLength(0);
  });
  it('a concrete sentence has 4+ content words', () => {
    expect(contentWords('Apartment residents who travel for work.').length).toBeGreaterThanOrEqual(4);
  });
});
