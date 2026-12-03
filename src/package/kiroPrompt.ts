import type { PackageFile } from '../engine/types';

const HEADER = `Create these files in this repository with exactly this content.
Create folders as needed. If a file already exists, ask before overwriting.
When done, list the files you created.`;

// A fence one backtick longer than any run inside the content (min 3)
// means the content can never close its own block early.
export function fenceFor(content: string): string {
  const longest = (content.match(/`+/g) ?? []).reduce((n, run) => Math.max(n, run.length), 0);
  return '`'.repeat(Math.max(3, longest + 1));
}

export function buildKiroPrompt(files: PackageFile[]): string {
  const blocks = files.map((f) => {
    const fence = fenceFor(f.content);
    const lang = f.path.endsWith('.md') ? 'markdown' : '';
    // Content goes in unchanged; the closing fence sits on its own line.
    return `### FILE: ${f.path}\n${fence}${lang}\n${f.content}\n${fence}`;
  });
  return [HEADER, ...blocks].join('\n\n') + '\n';
}
