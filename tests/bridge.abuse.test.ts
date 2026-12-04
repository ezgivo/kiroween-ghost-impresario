// Task 7.5: abuse tests for the bridge, all against server.ts with fakeKiro.
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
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

const tmp = () => mkdtempSync(path.join(tmpdir(), 'ghost-abuse-'));

async function setup(script: (n: number, t: string) => FakeTurn = () => ({ chunks: ['hm\n[[ghost: approve]]'] }), project = tmp()) {
  const bridge = createBridge({ project, port: 0, prompt: 'PROMPT', makeKiro: () => createFakeKiro(script) });
  closers.push(bridge.close);
  return { project, port: await bridge.listening() };
}

const open = (port: number) =>
  new Promise<WebSocket>((res, rej) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`, { origin: ORIGIN });
    ws.on('open', () => res(ws));
    ws.on('unexpected-response', (_q, r) => rej(new Error(String(r.statusCode))));
    ws.on('error', () => {});
  });

const closed = (ws: WebSocket) => new Promise<number>((res) => ws.on('close', (code) => res(code)));
const next = (ws: WebSocket, until: (m: any) => boolean) =>
  new Promise<any>((res) => {
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (until(m)) res(m);
    });
  });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('abuse: paths', () => {
  it('denies ".." paths in every form', () => {
    const p = '/tmp/proj';
    for (const bad of ['../x', 'a/../../x', '/tmp/proj/../x', '/tmp/proj-evil/x', '/etc/passwd']) {
      expect(decide(p, { kind: 'edit', rawInput: { path: bad } }).allow, bad).toBe(false);
    }
    expect(decide(p, { kind: 'edit', rawInput: { path: 'a/../b.md' } }).allow).toBe(true);
  });

  it('denies a mix of one good and one bad path', () => {
    const d = decide('/tmp/proj', { kind: 'edit', locations: [{ path: '/tmp/proj/a.md' }, { path: '/etc/hosts' }] });
    expect(d.allow).toBe(false);
  });

  it('denies a symlink that points out of the project (existing and new files)', () => {
    const project = tmp();
    const outside = tmp();
    symlinkSync(outside, path.join(project, 'link'));
    symlinkSync(path.join(outside, 'secret.txt'), path.join(project, 'file-link'));
    expect(decide(project, { kind: 'edit', rawInput: { path: 'link/new.md' } }).allow).toBe(false);
    expect(decide(project, { kind: 'read', rawInput: { path: 'file-link' } }).allow).toBe(false);
    expect(decide(project, { kind: 'edit', rawInput: { path: 'plain/new.md' } }).allow).toBe(true);
  });

  it('does not send a package file that is a symlink out of the project', async () => {
    const project = tmp();
    const outside = tmp();
    writeFileSync(path.join(outside, 'secret.txt'), 'SECRET');
    symlinkSync(path.join(outside, 'secret.txt'), path.join(project, 'STATUS.md'));
    mkdirSync(path.join(project, 'tests'));
    writeFileSync(path.join(project, 'HOW_TO_USE.md'), 'ok');
    const r = await readPackage(project);
    expect(r.files.map((f) => f.content)).toEqual(['ok']);
    expect(r.missing).toContain('STATUS.md');
  });

  it('over the wire: Kiro asks to write through a symlink and is refused', async () => {
    const project = tmp();
    const outside = tmp();
    symlinkSync(outside, path.join(project, 'link'));
    const results: boolean[] = [];
    const { port } = await setup(
      (n) => (n === 0 ? { chunks: [] } : { chunks: ['hm\n[[ghost: approve]]'], tool: { kind: 'edit', path: path.join(project, 'link', 'x.md') }, onToolResult: (a) => results.push(a) }),
      project,
    );
    const ws = await open(port);
    const done = next(ws, (m) => m.type === 'turn-end');
    ws.send(JSON.stringify({ type: 'user', text: 'go' }));
    await done;
    expect(results).toEqual([false]);
  });
});

describe('abuse: frames and JSON', () => {
  it('closes the socket on a huge frame (over the hard cap)', async () => {
    const { port } = await setup();
    const ws = await open(port);
    const c = closed(ws);
    ws.send(JSON.stringify({ type: 'user', text: 'a'.repeat(200_000) }));
    expect(await c).toBe(1009); // "message too big"
  });

  it('survives a huge frame: the next client can connect', async () => {
    const { port } = await setup();
    const ws = await open(port);
    const c = closed(ws);
    ws.send('x'.repeat(200_000));
    await c;
    await wait(50);
    const ws2 = await open(port);
    const ready = next(ws2, (m) => m.type === 'ready');
    ws2.send(JSON.stringify({ type: 'hello' }));
    expect((await ready).type).toBe('ready');
  });

  it('answers junk JSON with an error and keeps the socket open', async () => {
    const { port } = await setup();
    const ws = await open(port);
    for (const junk of ['{nope', '', 'null', '[1,2', '\u0000\u0001']) {
      const e = next(ws, (m) => m.type === 'error');
      ws.send(junk);
      expect((await e).message).toBeTruthy();
    }
    expect(ws.readyState).toBe(WebSocket.OPEN);
    const ready = next(ws, (m) => m.type === 'ready');
    ws.send(JSON.stringify({ type: 'hello' }));
    await ready;
  });

  it('ignores valid JSON of the wrong shape without crashing', async () => {
    const { port } = await setup();
    const ws = await open(port);
    for (const odd of ['{"type":"user","text":42}', '{"type":"nope"}', '{}', '"str"', '7']) ws.send(odd);
    const ready = next(ws, (m) => m.type === 'ready');
    ws.send(JSON.stringify({ type: 'hello' }));
    await ready; // still alive and answering
  });

  it('refuses a second user message while Kiro is busy', async () => {
    const { port } = await setup((n) => (n === 0 ? { chunks: [] } : { chunks: ['hm\n[[ghost: approve]]'] }));
    const ws = await open(port);
    const err = next(ws, (m) => m.type === 'error');
    ws.send(JSON.stringify({ type: 'user', text: 'one' }));
    ws.send(JSON.stringify({ type: 'user', text: 'two' }));
    expect((await err).message).toMatch(/still working/i);
  });
});

describe('abuse: connections', () => {
  it('survives rapid connect and disconnect', async () => {
    const { port } = await setup();
    for (let i = 0; i < 15; i++) {
      const ws = await open(port);
      ws.close();
      await closed(ws);
      await wait(20); // let the server see the close; it frees the single slot
    }
    const ws = await open(port);
    const ready = next(ws, (m) => m.type === 'ready');
    ws.send(JSON.stringify({ type: 'hello' }));
    await ready;
  });

  it('refuses a flood of second clients, and keeps the first one working', async () => {
    const { port } = await setup();
    const first = await open(port);
    const results = await Promise.all(Array.from({ length: 10 }, () => open(port).then(() => 'open', (e: Error) => e.message)));
    expect(results.every((r) => r === '409')).toBe(true);
    const ready = next(first, (m) => m.type === 'ready');
    first.send(JSON.stringify({ type: 'hello' }));
    await ready;
  });

  it('refuses look-alike origins and a missing origin', async () => {
    const { port } = await setup();
    const tryOrigin = (origin?: string) =>
      new Promise<string>((res) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}`, origin ? { origin } : {});
        ws.on('open', () => res('open'));
        ws.on('unexpected-response', (_q, r) => res(String(r.statusCode)));
        ws.on('error', () => {});
      });
    for (const o of ['http://localhost.evil.com', 'https://ezgivo.github.io.evil.com', 'http://evil.com/localhost', 'https://localhost:5173', undefined]) {
      expect(await tryOrigin(o), String(o)).toBe('403');
    }
  });
});
