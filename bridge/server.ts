// Local bridge: WebSocket (browser) <-> ACP (kiro-cli). 127.0.0.1 only, never deployed.
import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { AcpSession, spawnKiro, type AcpStreams } from './acp';
import { readPackage } from './files';
import type { ClientMessage, ServerMessage } from '../src/live/protocol';
import { MAX_MESSAGE_BYTES } from '../src/live/protocol';

export const HOST = '127.0.0.1';
export const PAGES_ORIGIN = 'https://ezgivo.github.io';
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function originAllowed(origin: string | undefined): boolean {
  return !!origin && (origin === PAGES_ORIGIN || LOCAL_ORIGIN.test(origin));
}

export interface BridgeOptions {
  project: string;
  port?: number; // 0 = any free port (tests)
  makeKiro?: (project: string) => AcpStreams;
  prompt?: string; // interview prompt text
}

const DONE_TAG = /\[\[ghost:\s*done\s*\]\]\s*$/;

export function createBridge(opts: BridgeOptions) {
  const project = path.resolve(opts.project);
  const makeKiro = opts.makeKiro ?? ((p: string) => spawnKiro(p));
  const interview = opts.prompt ?? readFileSync(new URL('./interview-prompt.md', import.meta.url), 'utf8');
  let client: WebSocket | null = null;

  const wss = new WebSocketServer({
    host: HOST,
    port: opts.port ?? 8787,
    maxPayload: MAX_MESSAGE_BYTES * 4, // hard stop; the 8 KB rule is checked below with a friendly error
    verifyClient: (info, done) => {
      if (!originAllowed(info.origin)) return done(false, 403, 'Origin not allowed');
      if (client) return done(false, 409, 'One client at a time');
      done(true);
    },
  });

  wss.on('connection', (ws) => {
    client = ws;
    const send = (m: ServerMessage) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m));
    let session: AcpSession | null = null;
    let primed = false;
    let busy = false;

    const ensureSession = async () => {
      if (session) return session;
      const s = new AcpSession(makeKiro(project), project);
      await s.start();
      return (session = s);
    };

    // One user turn. The first one sends the interview prompt as its own turn (its reply is dropped).
    const turn = async (text: string) => {
      const s = await ensureSession();
      if (!primed) {
        primed = true;
        await s.prompt(interview, () => {});
      }
      let reply = '';
      await s.prompt(text, (t) => {
        reply += t;
        send({ type: 'chunk', text: t });
      });
      send({ type: 'turn-end' });
      if (DONE_TAG.test(reply.trim())) {
        let pkg = await readPackage(project);
        if (pkg.missing.length) {
          // Ask Kiro once to write what is missing (silent), then read again.
          await s.prompt(`These files are missing, write them now: ${pkg.missing.join(', ')}`, () => {});
          pkg = await readPackage(project);
        }
        send({ type: 'files', files: pkg.files, missing: pkg.missing });
      }
    };

    ws.on('message', (data) => {
      const raw = data.toString();
      if (Buffer.byteLength(raw) > MAX_MESSAGE_BYTES) return send({ type: 'error', message: 'Message too large (8 KB max)' });
      let m: ClientMessage;
      try {
        m = JSON.parse(raw);
      } catch {
        return send({ type: 'error', message: 'Bad message' });
      }
      if (!m || typeof m !== 'object') return send({ type: 'error', message: 'Bad message' }); // e.g. JSON "null"
      if (m.type === 'hello') send({ type: 'ready', project: path.basename(project) });
      else if (m.type === 'bye') ws.close();
      else if (m.type === 'user' && typeof m.text === 'string') {
        if (busy) return send({ type: 'error', message: 'Kiro is still working' });
        busy = true;
        turn(m.text)
          .catch((e: Error) => send({ type: 'error', message: e.message || 'Kiro failed' }))
          .finally(() => (busy = false));
      }
    });

    ws.on('error', () => {}); // an oversize frame emits 'error'; without a listener the bridge would crash
    ws.on('close', () => {
      client = null;
      session?.close(); // kills the child
    });
  });

  return {
    wss,
    listening: () => new Promise<number>((res) => (wss.address() ? res((wss.address() as any).port) : wss.once('listening', () => res((wss.address() as any).port)))),
    close: () => new Promise<void>((res) => { wss.clients.forEach((c) => c.terminate()); wss.close(() => res()); }),
  };
}
