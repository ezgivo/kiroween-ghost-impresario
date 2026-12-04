// Page side of the bridge. One socket; any failure calls onFail once and the page goes to Theatre.
import type { PackageFile } from '../engine/types';
import { BRIDGE_URL, type ClientMessage, type ServerMessage } from './protocol';
import { parseTag, type Tag } from './tags';

export const DETECT_MS = 1500;
export const SILENCE_MS = 20000;

type WS = Pick<WebSocket, 'send' | 'close' | 'onopen' | 'onmessage' | 'onerror' | 'onclose'>;
export type WSCtor = new (url: string) => WS;

export interface LiveClient {
  detect(): Promise<boolean>; // true when the bridge said `ready` within 1.5 s
  project(): string;
  send(text: string): void;
  onLine(cb: (text: string, tag: Tag) => void): void; // whole reply, tag already removed
  onFiles(cb: (files: PackageFile[], missing: string[]) => void): void;
  onFail(cb: (reason: string) => void): void;
  close(): void;
}

export function createClient(opts: { url?: string; WS?: WSCtor | null } = {}): LiveClient {
  const url = opts.url ?? BRIDGE_URL;
  const Ctor = opts.WS === undefined ? (globalThis.WebSocket as unknown as WSCtor | undefined) : opts.WS;
  let ws: WS | null = null;
  let name = '';
  let buffer = '';
  let silence: ReturnType<typeof setTimeout> | undefined;
  let failed = false;
  let lineCb: (t: string, tag: Tag) => void = () => {};
  let filesCb: (f: PackageFile[], m: string[]) => void = () => {};
  let failCb: (r: string) => void = () => {};

  const stopSilence = () => silence && clearTimeout(silence);
  const fail = (reason: string) => {
    if (failed) return;
    failed = true;
    stopSilence();
    try { ws?.close(); } catch { /* already closed */ }
    failCb(reason);
  };
  const post = (m: ClientMessage) => {
    try { ws?.send(JSON.stringify(m)); } catch { fail('send failed'); }
  };
  const armSilence = () => {
    stopSilence();
    silence = setTimeout(() => fail('silence'), SILENCE_MS);
  };

  function handle(m: ServerMessage) {
    if (m.type === 'chunk') { buffer += m.text; armSilence(); }
    else if (m.type === 'turn-end') {
      const { text, tag } = parseTag(buffer);
      buffer = '';
      if (tag === 'done') armSilence(); // the files must follow within 20 s
      else stopSilence();
      lineCb(text, tag);
    } else if (m.type === 'files') {
      stopSilence();
      filesCb(m.files, m.missing);
    }
    else if (m.type === 'error') fail(m.message);
  }

  return {
    detect: () =>
      new Promise<boolean>((resolve) => {
        if (!Ctor) return resolve(false);
        let settled = false;
        let t: ReturnType<typeof setTimeout> | undefined;
        const end = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (t) clearTimeout(t);
          if (!ok) { try { ws?.close(); } catch { /* ignore */ } ws = null; }
          resolve(ok);
        };
        t = setTimeout(() => end(false), DETECT_MS);
        try {
          ws = new Ctor(url);
        } catch { return end(false); }
        ws.onopen = () => post({ type: 'hello' });
        ws.onerror = () => (settled ? fail('socket error') : end(false));
        ws.onclose = () => (settled ? fail('closed') : end(false));
        ws.onmessage = (ev) => {
          let m: ServerMessage;
          try { m = JSON.parse(String((ev as MessageEvent).data)); } catch { return; } // junk is ignored
          if (!settled) {
            if (m.type === 'ready') { name = m.project; end(true); }
            return;
          }
          handle(m);
        };
      }),
    project: () => name,
    send(text) { buffer = ''; armSilence(); post({ type: 'user', text }); },
    onLine: (cb) => { lineCb = cb; },
    onFiles: (cb) => { filesCb = cb; },
    onFail: (cb) => { failCb = cb; },
    close() {
      stopSilence();
      failed = true; // a deliberate close is not a failure
      try { ws?.send(JSON.stringify({ type: 'bye' })); ws?.close(); } catch { /* ignore */ }
    },
  };
}
