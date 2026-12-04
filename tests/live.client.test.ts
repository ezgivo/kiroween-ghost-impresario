import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createClient, DETECT_MS, SILENCE_MS } from '../src/live/client';

class FakeWS {
  static last: FakeWS;
  sent: any[] = [];
  onopen: any; onmessage: any; onerror: any; onclose: any;
  constructor(public url: string) { FakeWS.last = this; }
  send(s: string) { this.sent.push(JSON.parse(s)); }
  close() { this.onclose?.(); }
  open() { this.onopen?.(); }
  push(m: object) { this.onmessage?.({ data: JSON.stringify(m) }); }
}
const mk = () => createClient({ WS: FakeWS as any });

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

async function ready() {
  const c = mk();
  const p = c.detect();
  FakeWS.last.open();
  FakeWS.last.push({ type: 'ready', project: 'my-app' });
  expect(await p).toBe(true);
  return c;
}

describe('live client', () => {
  it('detect says true on ready and keeps the project name', async () => {
    const c = await ready();
    expect(c.project()).toBe('my-app');
    expect(FakeWS.last.sent[0]).toEqual({ type: 'hello' });
  });
  it('detect gives false after 1.5 s of silence', async () => {
    const p = mk().detect();
    vi.advanceTimersByTime(DETECT_MS);
    expect(await p).toBe(false);
  });
  it('detect gives false on error and when WebSocket is missing', async () => {
    const p = mk().detect();
    FakeWS.last.onerror();
    expect(await p).toBe(false);
    expect(await createClient({ WS: null }).detect()).toBe(false);
  });
  it('buffers chunks until turn-end, then gives text and tag', async () => {
    const c = await ready();
    const got: any[] = [];
    c.onLine((t, tag) => got.push([t, tag]));
    c.send('hi');
    expect(FakeWS.last.sent[1]).toEqual({ type: 'user', text: 'hi' });
    FakeWS.last.push({ type: 'chunk', text: 'Hmm.\n[[gh' });
    FakeWS.last.push({ type: 'chunk', text: 'ost: approve]]' });
    expect(got).toEqual([]);
    FakeWS.last.push({ type: 'turn-end' });
    expect(got).toEqual([['Hmm.', 'approve']]);
  });
  it('a reply with no tag is a probe', async () => {
    const c = await ready();
    const got: any[] = [];
    c.onLine((_t, tag) => got.push(tag));
    c.send('x');
    FakeWS.last.push({ type: 'chunk', text: 'No tag here' });
    FakeWS.last.push({ type: 'turn-end' });
    expect(got).toEqual(['probe']);
  });
  it('passes files on', async () => {
    const c = await ready();
    const f = vi.fn();
    c.onFiles(f);
    FakeWS.last.push({ type: 'files', files: [{ path: 'a', content: 'b' }], missing: [] });
    expect(f).toHaveBeenCalledWith([{ path: 'a', content: 'b' }], []);
  });
  it('closed socket, error message and 20 s silence each fail once', async () => {
    const triggers = [
      () => FakeWS.last.onclose(),
      () => FakeWS.last.push({ type: 'error', message: 'boom' }),
      () => vi.advanceTimersByTime(SILENCE_MS),
    ];
    for (const trigger of triggers) {
      const c = await ready();
      const fail = vi.fn();
      c.onFail(fail);
      c.send('x');
      trigger();
      trigger();
      expect(fail).toHaveBeenCalledTimes(1);
    }
  });
  it('ignores junk messages', async () => {
    const c = await ready();
    const fail = vi.fn();
    c.onFail(fail);
    FakeWS.last.onmessage({ data: 'not json' });
    expect(fail).not.toHaveBeenCalled();
  });
});
