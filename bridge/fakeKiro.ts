// Fake Kiro: speaks the same JSON-RPC lines as `kiro-cli acp`, replays a script.
// Used by every automated test, so no Kiro and no credits are needed.
import { PassThrough } from 'node:stream';
import type { AcpStreams } from './acp';

export interface FakeTurn {
  chunks: string[]; // streamed text, in order (the last one carries the tag line)
  tool?: { kind: string; path?: string; rawInput?: Record<string, unknown> }; // ask permission before replying
  onToolResult?: (allowed: boolean) => void;
}

export interface FakeKiro extends AcpStreams {
  prompts: string[]; // every prompt text received
}

// `script(n, text)` returns the turn for the n-th prompt (0-based).
export function createFakeKiro(script: (n: number, text: string) => FakeTurn): FakeKiro {
  const toKiro = new PassThrough(); // bridge writes here
  const fromKiro = new PassThrough(); // bridge reads here
  const prompts: string[] = [];
  const out = (m: object) => fromKiro.write(JSON.stringify(m) + '\n');
  const waiting = new Map<number, (m: any) => void>();
  let buf = '';
  let reqId = 1000;

  toKiro.setEncoding('utf8');
  toKiro.on('data', (c: string) => {
    buf += c;
    let i: number;
    while ((i = buf.indexOf('\n')) >= 0) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      void onMessage(m);
    }
  });

  async function onMessage(m: any) {
    if (m.method === undefined && waiting.has(m.id)) {
      waiting.get(m.id)!(m); // an answer to a request we made (permission)
      waiting.delete(m.id);
      return;
    }
    if (m.method === 'initialize') out({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: 1, agentCapabilities: {} } });
    else if (m.method === 'session/new') out({ jsonrpc: '2.0', id: m.id, result: { sessionId: 'fake-session' } });
    else if (m.method === 'session/prompt') {
      const text: string = m.params.prompt[0].text;
      const n = prompts.push(text) - 1;
      const turn = script(n, text);
      if (turn.tool) {
        const id = ++reqId;
        const answer = new Promise<any>((r) => waiting.set(id, r));
        // Real shape (kiro-cli 3.8.2): details come in a tool_call update, the request has only id + title.
        out({
          jsonrpc: '2.0',
          method: 'session/update',
          params: {
            sessionId: 'fake-session',
            update: {
              sessionUpdate: 'tool_call',
              toolCallId: 't1',
              kind: turn.tool.kind,
              title: turn.tool.kind,
              locations: turn.tool.path ? [{ path: turn.tool.path }] : [],
              rawInput: turn.tool.rawInput ?? {},
            },
          },
        });
        out({
          jsonrpc: '2.0',
          id,
          method: 'session/request_permission',
          params: {
            sessionId: 'fake-session',
            toolCall: { toolCallId: 't1', title: turn.tool.kind },
            options: [
              { optionId: 'yes', kind: 'allow_once' },
              { optionId: 'no', kind: 'reject_once' },
            ],
          },
        });
        const a = await answer;
        turn.onToolResult?.(a.result?.outcome?.optionId === 'yes');
      }
      for (const t of turn.chunks) {
        out({
          jsonrpc: '2.0',
          method: 'session/update',
          params: { sessionId: 'fake-session', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: t } } },
        });
      }
      out({ jsonrpc: '2.0', id: m.id, result: { stopReason: 'end_turn' } });
    }
  }

  return { input: toKiro, output: fromKiro, close: () => fromKiro.end(), prompts };
}
