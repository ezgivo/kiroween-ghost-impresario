// Guard: decides which Kiro tool requests the bridge allows. Pure, no I/O.
// Rule: only file read/write, only inside the project folder. Everything else is denied.
import { lstatSync, readlinkSync, realpathSync } from 'node:fs';
import * as path from 'node:path';

// Resolves symlinks of the deepest part that exists (the file may not exist yet).
export function realish(p: string): string {
  let cur = path.resolve(p);
  const tail: string[] = [];
  for (;;) {
    try {
      return path.join(realpathSync(cur), ...tail.reverse());
    } catch {
      try {
        // A dangling symlink: follow its target by hand (Kiro could create the target file).
        if (lstatSync(cur).isSymbolicLink()) return realish(path.join(path.resolve(path.dirname(cur), readlinkSync(cur)), ...tail.reverse()));
      } catch {
        /* not a link: walk up */
      }
      const up = path.dirname(cur);
      if (up === cur) return path.resolve(p);
      tail.push(path.basename(cur));
      cur = up;
    }
  }
}

export interface PermissionOption {
  optionId: string;
  kind: string; // allow_once | allow_always | reject_once | reject_always
}

export interface ToolCall {
  kind?: string; // read | edit | delete | move | search | execute | think | fetch | other
  title?: string;
  locations?: { path?: string }[];
  rawInput?: Record<string, unknown>;
}

export interface Decision {
  allow: boolean;
  reason: string;
}

// True when `target` is the project folder or inside it. Resolves `..` first.
export function isInside(project: string, target: string): boolean {
  const root = realish(project);
  const abs = realish(path.resolve(path.resolve(project), target)); // relative paths count from the project; symlinks are followed
  const rel = path.relative(root, abs);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

const ALLOWED_KINDS = new Set(['read', 'edit']);
const PATH_KEYS = ['path', 'file_path', 'filePath', 'filepath', 'file'];

function pathsOf(call: ToolCall): string[] {
  const out: string[] = [];
  for (const l of call.locations ?? []) if (typeof l.path === 'string') out.push(l.path);
  for (const k of PATH_KEYS) {
    const v = call.rawInput?.[k];
    if (typeof v === 'string') out.push(v);
  }
  return out;
}

export function decide(project: string, call: ToolCall): Decision {
  if (!call.kind || !ALLOWED_KINDS.has(call.kind)) {
    return { allow: false, reason: `Tool kind "${call.kind ?? 'unknown'}" is not allowed. Only file read and write.` };
  }
  const paths = pathsOf(call);
  if (paths.length === 0) return { allow: false, reason: 'No file path in the request.' };
  const bad = paths.find((p) => !isInside(project, p));
  if (bad !== undefined) return { allow: false, reason: `Path is outside the project folder: ${bad}` };
  return { allow: true, reason: 'ok' };
}

// Builds the JSON-RPC result for `session/request_permission`.
export function permissionReply(project: string, params: { toolCall?: ToolCall; options?: PermissionOption[] }) {
  const d = decide(project, params.toolCall ?? {});
  const opts = params.options ?? [];
  const pick = opts.find((o) => o.kind === (d.allow ? 'allow_once' : 'reject_once'));
  if (!pick) return { decision: d, result: { outcome: { outcome: 'cancelled' } } }; // no matching option: cancel (safe)
  return { decision: d, result: { outcome: { outcome: 'selected', optionId: pick.optionId } } };
}
