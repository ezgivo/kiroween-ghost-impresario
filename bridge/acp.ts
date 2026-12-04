// ACP client: JSON-RPC 2.0 over line-delimited streams (stdio of `kiro-cli acp`).
// The streams are injected, so tests use fakeKiro with no process and no credits.
import { spawn } from 'node:child_process';
import type { Readable, Writable } from 'node:stream';
import { permissionReply } from './guard';

export interface AcpStreams {
  input: Writable; // we write requests here (kiro's stdin)
  output: Readable; // we read lines here (kiro's stdout)
  close(): void;
}

type Pending = { resolve(v: any): void; reject(e: Error): void };

export class AcpSession {
  private id = 0;
  private buf = '';
  private pending = new Map<number, Pending>();
  private sessionId = '';
  private onChunk: ((text: string) => void) | null = null;
  // Real Kiro sends kind/path in a `tool_call` update; the later permission request only has id + title.
  private tools = new Map<string, Record<string, unknown>>();
  /** Called for every denied tool request (for logs and tests). */
  onDenied: (reason: string) => void = () => {};

  constructor(private streams: AcpStreams, private project: string) {
    streams.output.setEncoding('utf8');
    streams.output.on('data', (c: string) => this.feed(c));
    streams.output.on('close', () => this.failAll(new Error('Kiro closed')));
  }

  private send(m: object) {
    this.streams.input.write(JSON.stringify(m) + '\n');
  }

  private failAll(e: Error) {
    for (const p of this.pending.values()) p.reject(e);
    this.pending.clear();
  }

  private feed(chunk: string) {
    this.buf += chunk;
    let i: number;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, i).trim();
      this.buf = this.buf.slice(i + 1);
      if (!line) continue;
      let m: any;
      try {
        m = JSON.parse(line);
      } catch {
        continue; // not JSON (a log line): ignore
      }
      this.handle(m);
    }
  }

  private handle(m: any) {
    if (m.method === undefined && m.id !== undefined) {
      const p = this.pending.get(m.id);
      if (!p) return;
      this.pending.delete(m.id);
      if (m.error) p.reject(new Error(m.error.message ?? 'ACP error'));
      else p.resolve(m.result);
      return;
    }
    if (m.method === 'session/update') {
      const u = m.params?.update;
      if ((u?.sessionUpdate === 'tool_call' || u?.sessionUpdate === 'tool_call_update') && typeof u.toolCallId === 'string') {
        const { kind, title, locations, rawInput } = u;
        const prev = this.tools.get(u.toolCallId) ?? {};
        const next = { ...prev };
        for (const [k, v] of Object.entries({ kind, title, locations, rawInput })) if (v !== undefined) next[k] = v;
        this.tools.set(u.toolCallId, next);
      }
      if (u?.sessionUpdate === 'agent_message_chunk' && u.content?.type === 'text') this.onChunk?.(String(u.content.text));
      return;
    }
    if (m.method === 'session/request_permission') {
      const params = m.params ?? {};
      const known = this.tools.get(params.toolCall?.toolCallId) ?? {};
      const toolCall = { ...known, ...params.toolCall }; // fields in the request itself win
      const { decision, result } = permissionReply(this.project, { ...params, toolCall });
      if (!decision.allow) this.onDenied(decision.reason);
      this.send({ jsonrpc: '2.0', id: m.id, result });
      return;
    }
    if (m.id !== undefined) {
      // Any other request from Kiro (fs/terminal) is refused: we declared no such capability.
      this.send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Not supported by the bridge' } });
    }
  }

  private request<T = any>(method: string, params: object): Promise<T> {
    const id = ++this.id;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.send({ jsonrpc: '2.0', id, method, params });
    });
  }

  async start(): Promise<void> {
    await this.request('initialize', { protocolVersion: 1, clientCapabilities: {} });
    const s = await this.request<{ sessionId: string }>('session/new', { cwd: this.project, mcpServers: [] });
    this.sessionId = s.sessionId;
  }

  /** Sends one prompt; `onChunk` gets streamed text; resolves with the stop reason at turn end. */
  async prompt(text: string, onChunk: (t: string) => void): Promise<string> {
    this.onChunk = onChunk;
    try {
      const r = await this.request<{ stopReason?: string }>('session/prompt', {
        sessionId: this.sessionId,
        prompt: [{ type: 'text', text }],
      });
      return r?.stopReason ?? 'end_turn';
    } finally {
      this.onChunk = null;
    }
  }

  close() {
    this.failAll(new Error('closed'));
    this.streams.close();
  }
}

// Real child: `kiro-cli acp`, working folder = the project.
// No --trust-tools: live check (kiro-cli 3.8.2) showed trusted tools skip permission requests,
// so a trusted fs_write could write outside the project unseen. Untrusted, every write and shell asks the guard.
export function spawnKiro(project: string, bin = 'kiro-cli'): AcpStreams {
  const child = spawn(bin, ['acp'], {
    cwd: project,
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  child.on('error', () => child.stdout.destroy()); // missing binary: the session fails, the bridge reports it
  return { input: child.stdin, output: child.stdout, close: () => child.kill() };
}
