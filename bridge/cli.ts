// Entry: `npm run bridge -- --project <dir>`
import { existsSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { createBridge } from './server';

const i = process.argv.indexOf('--project');
const dir = i >= 0 ? process.argv[i + 1] : undefined;
if (!dir || !existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error('Usage: npm run bridge -- --project <existing folder>');
  process.exit(1);
}
const bridge = createBridge({ project: dir, port: 8787 });
bridge.listening().then((p) => console.log(`Ghost bridge on ws://127.0.0.1:${p}, project: ${path.resolve(dir)}`));
