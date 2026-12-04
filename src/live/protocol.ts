// Message shapes shared by the page and the local bridge. Types only: no imports from bridge/.
import type { PackageFile } from '../engine/types';

export const BRIDGE_URL = 'ws://127.0.0.1:8787';
export const MAX_MESSAGE_BYTES = 8 * 1024;

// Browser -> bridge
export type ClientMessage =
  | { type: 'hello' }
  | { type: 'user'; text: string } // max 8 KB
  | { type: 'bye' };

// Bridge -> browser
export type ServerMessage =
  | { type: 'ready'; project: string } // folder name only
  | { type: 'chunk'; text: string }
  | { type: 'turn-end' }
  | { type: 'files'; files: PackageFile[]; missing: string[] }
  | { type: 'error'; message: string };
