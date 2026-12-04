// Task 8.2: real bridge server + fake Kiro + the page's real client over a real WebSocket.
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import WebSocket from 'ws';
import { createBridge } from '../bridge/server';
import { createFakeKiro } from '../bridge/fakeKiro';
import { createClient } from '../src/live/client';
import type { Tag } from '../src/live/tags';
import type { PackageFile } from '../src/engine/types';

const SLUG = 'plantpal';
const PATHS = [
  `.kiro/specs/${SLUG}/requirements.md`,
  `.kiro/specs/${SLUG}/design.md`,
  `.kiro/specs/${SLUG}/tasks.md`,
  'tests/acceptance.feature',
  'PASS_CRITERIA.md',
  'STATUS.md',
  '.kiro/steering/next.md',
  'HOW_TO_USE.md',
];

// The PlantPal scenario as Kiro would tell it: one reply per user turn, each ending in a tag.
const REPLIES = [
  'An app? Vague! Who sits in the seats?\n[[ghost: vague]]',
  'Hmm. Apartment residents. And when someone FORGETS?\n[[ghost: approve]]',
  'So: PlantPal, for neighbors, without payments. Yes?\n[[ghost: confirm]]',
  'Take this and open it in Kiro.\n[[ghost: done]]',
];

let closers: (() => Promise<void> | void)[] = [];
afterEach(async () => {
  for (const c of closers) await c();
  closers = [];
});

describe('Live e2e (real server, fake Kiro, real socket)', () => {
  it('plays the PlantPal interview and returns the eight files that are on disk', async () => {
    const project = mkdtempSync(path.join(tmpdir(), 'ghost-e2e-'));
    const write = () => {
      for (const p of PATHS) {
        mkdirSync(path.dirname(path.join(project, p)), { recursive: true });
        writeFileSync(path.join(project, p), `# ${p}\nreal content for ${p}\n`);
      }
    };
    // Prompt 0 is the interview prompt; prompts 1-4 are the user's turns. Files appear with the last one.
    const kiro = createFakeKiro((n) => {
      if (n === 0) return { chunks: ['ignored'] };
      if (n === REPLIES.length) write();
      return { chunks: [REPLIES[n - 1]] };
    });
    const bridge = createBridge({ project, port: 0, prompt: 'PROMPT', makeKiro: () => kiro });
    closers.push(bridge.close);
    const port = await bridge.listening();

    // ws needs an allowed Origin; browsers send one by themselves.
    class Socket extends WebSocket {
      constructor(url: string) {
        super(url, { origin: 'http://localhost:5173' });
      }
    }
    const client = createClient({ url: `ws://127.0.0.1:${port}`, WS: Socket as any });
    closers.push(() => client.close());

    const tags: Tag[] = [];
    const lines: string[] = [];
    let next: () => void = () => {};
    client.onLine((t, tag) => {
      lines.push(t);
      tags.push(tag);
      next();
    });
    const filesP = new Promise<{ files: PackageFile[]; missing: string[] }>((res) =>
      client.onFiles((files, missing) => res({ files, missing })),
    );
    client.onFail((r) => { throw new Error('client failed: ' + r); });

    expect(await client.detect()).toBe(true);
    expect(client.project()).toBe(path.basename(project));

    for (const answer of ['an app', 'Apartment residents who travel.', 'Trips and photos, no payments.', 'yes']) {
      const got = new Promise<void>((r) => (next = r));
      client.send(answer);
      await got;
    }

    expect(tags).toEqual(['vague', 'approve', 'confirm', 'done']);
    expect(lines.join('\n')).not.toContain('[[ghost'); // tags never reach the screen

    const { files, missing } = await filesP;
    expect(missing).toEqual([]);
    expect(files.map((f) => f.path)).toEqual(PATHS);
    for (const f of files) expect(f.content).toBe(readFileSync(path.join(project, f.path), 'utf8'));
  });
});
