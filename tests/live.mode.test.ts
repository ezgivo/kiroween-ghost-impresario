import { describe, it, expect } from 'vitest';
import { pickMode, wantsLive } from '../src/live/mode';

describe('pickMode', () => {
  it('?mode=rules is Theatre even with a bridge', () => expect(pickMode('?mode=rules', true)).toBe('rules'));
  it('?mode=live with a bridge is Live', () => expect(pickMode('?mode=live', true)).toBe('live'));
  it('?mode=live without a bridge falls back', () => {
    expect(pickMode('?mode=live', false)).toBe('rules');
    expect(wantsLive('?mode=live')).toBe(true);
  });
  it('?demo=plantpal is always Theatre', () => expect(pickMode('?demo=plantpal&mode=live', true)).toBe('rules'));
  it('no bridge is Theatre; a bridge is Live', () => {
    expect(pickMode('', false)).toBe('rules');
    expect(pickMode('', true)).toBe('live');
  });
});
