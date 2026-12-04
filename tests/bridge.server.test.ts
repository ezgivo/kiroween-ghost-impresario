// Task 6.2: guard, files and server, all against fakeKiro.
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import WebSocket from 'ws';
import { createBridge } from '../bridge/server';
import { createFakeKiro, type FakeTurn } from '../bridge/fakeKiro';
import { decide } from '../bridge/guard';
import { readPackage } from '../bridge/files';

const ORIGIN = 'http://localhost:5173';
let closers: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const c of closers) await c();
  closers = [];
});

async function setup(script: (n: number, t: string) => FakeTurn, project = mkdtempSync(path.join(tmpdir(), 'ghost-'))) {
  const bridge = createBridge({ project, port: 0, prompt: 'PROMPT', makeKiro: () => createFakeKiro(script) });
  closers.push(bridge.close);
  const port = await bridge.listening();
  return { project, port };
}

// Opens a socket; resolves with it, or rejects with the HTTP status when refused.
const open = (port: number, origin = ORIGIN) =>
  new Promise<WebSocket>((res, rej) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`, { origin });
    ws.on('open', () => res(ws));
    ws.on('unexpected-response', (_q, r) => rej(new Error(String(r.statusCode))));
    ws.on('error', () => {});
  });

const collect = (ws: WebSocket, until: (m: any) => boolean) =>
  new Promise<any[]>((res) => {
    const got: any[] = [];
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      got.push(m);
      if (until(m)) res(got);
    });
  });

describe('bridge server', () => {
  it('refuses a bad origin and accepts local and Pages origins', async () => {
    const { port } = await setup(() => ({ chunks: [] }));
    await expect(open(port, 'https://evil.example')).rejects.toThrow('403');
    const a = await open(port, 'https://ezgivo.github.io');
    a.close();
  });

  it('refuses a second client', async () => {
    const { port } = await setup(() => ({ chunks: [] }));
    const a = await open(port);
    await expect(open(port)).rejects.toThrow('409');
    a.close();
  });

  it('refuses a message over 8 KB', async () => {
    const { port } = await setup(() => ({ chunks: ['x'] }));
    const ws = await open(port);
    const p = collect(ws, (m) => m.type === 'error');
    ws.send(JSON.stringify({ type: 'user', text: 'a'.repeat(9000) }));
    expect((await p)[0].message).toMatch(/too large/i);
  });

  it('streams a reply, primes Kiro with the prompt first, and sends files on done', async () => {
    const project = mkdtempSync(path.join(tmpdir(), 'ghost-'));
    const { port } = await setup(
      (n) => (n === 0 ? { chunks: ['ignored'] } : { chunks: ['Take this.\n', '[[ghost: done]]'] }),
      project,
    );
    const ws = await open(port);
    const p = collect(ws, (m) => m.type === 'files');
    ws.send(JSON.stringify({ type: 'hello' }));
    ws.send(JSON.stringify({ type: 'user', text: 'yes' }));
    const msgs = await p;
    expect(msgs[0]).toMatchObject({ type: 'ready' });
    expect(msgs.filter((m) => m.type === 'chunk').map((m) => m.text).join('')).toBe('Take this.\n[[ghost: done]]');
    expect(msgs.some((m) => m.type === 'turn-end')).toBe(true);
    expect(msgs[msgs.length - 1].missing).toHaveLength(8); // nothing written yet: all listed
  });

  it('denies a shell tool and a path outside the project', async () => {
    const results: boolean[] = [];
    const project = mkdtempSync(path.join(tmpdir(), 'ghost-'));
    const tools = [
      { kind: 'execute' },
      { kind: 'edit', path: '/etc/passwd' },
      { kind: 'edit', path: path.join(project, 'ok.md') },
    ];
    const { port } = await setup((n) =>
      n === 0 ? { chunks: [] } : { chunks: ['hm\n[[ghost: approve]]'], tool: tools[n - 1], onToolResult: (a) => results.push(a) },
      project,
    );
    const ws = await open(port);
    for (let i = 0; i < 3; i++) {
      const p = collect(ws, (m) => m.type === 'turn-end');
      ws.send(JSON.stringify({ type: 'user', text: 'go' }));
      await p;
    }
    expect(results).toEqual([false, false, true]);
  });
});

describe('guard', () => {
  it('blocks traversal and unknown kinds', () => {
    expect(decide('/p', { kind: 'edit', locations: [{ path: '/p/../x' }] }).allow).toBe(false);
    expect(decide('/p', { kind: 'read', rawInput: { path: 'a/b.md' } }).allow).toBe(true);
    expect(decide('/p', { kind: 'fetch' }).allow).toBe(false);
    expect(decide('/p', { kind: 'edit' }).allow).toBe(false);
  });
});

describe('files', () => {
  it('returns the eight paths and lists the missing ones', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ghost-'));
    mkdirSync(path.join(dir, '.kiro/specs/fern'), { recursive: true });
    writeFileSync(path.join(dir, '.kiro/specs/fern/design.md'), 'D');
    writeFileSync(path.join(dir, 'STATUS.md'), 'S');
    const r = await readPackage(dir);
    expect(r.files.map((f) => f.path)).toEqual(['.kiro/specs/fern/design.md', 'STATUS.md']);
    expect(r.missing).toHaveLength(6);
    expect(r.missing).toContain('.kiro/specs/fern/requirements.md');
  });
});
