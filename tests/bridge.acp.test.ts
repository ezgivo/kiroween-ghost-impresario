// Task 6.1: acp.ts talks to fakeKiro: streamed chunks and a turn end.
import { describe, it, expect } from 'vitest';
import { AcpSession } from '../bridge/acp';
import { createFakeKiro } from '../bridge/fakeKiro';

describe('AcpSession with fakeKiro', () => {
  it('sends one prompt, streams chunks, ends the turn', async () => {
    const fake = createFakeKiro(() => ({ chunks: ['Hmm. ', 'Go on.\n', '[[ghost: approve]]'] }));
    const s = new AcpSession(fake, '/tmp/proj');
    await s.start();
    const got: string[] = [];
    const stop = await s.prompt('hello', (t) => got.push(t));
    expect(got.join('')).toBe('Hmm. Go on.\n[[ghost: approve]]');
    expect(stop).toBe('end_turn');
    expect(fake.prompts).toEqual(['hello']);
  });

  it('answers a permission request through the guard', async () => {
    const results: boolean[] = [];
    const fake = createFakeKiro((n) => ({
      chunks: ['ok'],
      tool: n === 0 ? { kind: 'edit', path: '/tmp/proj/a.md' } : { kind: 'execute' },
      onToolResult: (a) => results.push(a),
    }));
    const s = new AcpSession(fake, '/tmp/proj');
    const denied: string[] = [];
    s.onDenied = (r) => denied.push(r);
    await s.start();
    await s.prompt('1', () => {});
    await s.prompt('2', () => {});
    expect(results).toEqual([true, false]);
    expect(denied).toHaveLength(1);
  });
});

describe('real Kiro shape (kiro-cli 3.8.2)', () => {
  it('denies an edit outside the project when the request carries only id + title', async () => {
    const results: boolean[] = [];
    const fake = createFakeKiro(() => ({
      chunks: ['ok'],
      tool: { kind: 'edit', path: '/etc/evil.txt' },
      onToolResult: (a) => results.push(a),
    }));
    const s = new AcpSession(fake, '/tmp/proj');
    await s.start();
    await s.prompt('1', () => {});
    expect(results).toEqual([false]);
  });
});
