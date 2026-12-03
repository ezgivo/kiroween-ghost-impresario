import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { buildKiroPrompt } from '../src/package/kiroPrompt';
import type { PackageFile } from '../src/engine/types';

// Read one file's block back out of the prompt: fence opens after the header,
// and closes at the first line made only of that same fence.
function extract(prompt: string, path: string): string | null {
  const head = `### FILE: ${path}\n`;
  const at = prompt.indexOf(head);
  if (at < 0) return null;
  const rest = prompt.slice(at + head.length);
  const fence = /^`+/.exec(rest)![0];
  const afterFence = rest.slice(rest.indexOf('\n') + 1);
  const close = afterFence.indexOf(`\n${fence}\n`);
  return afterFence.slice(0, close);
}

describe('buildKiroPrompt', () => {
  it('has the instruction header and one block per file', () => {
    const p = buildKiroPrompt([{ path: 'a.md', content: 'hi' }]);
    expect(p).toContain('exactly this content');
    expect(p).toContain('### FILE: a.md\n```markdown\nhi\n```');
  });

  it('property 7: any content survives, even with backticks', () => {
    const content = fc.oneof(
      fc.string(),
      fc.stringOf(fc.constantFrom('`', '\n', 'a', ' ', '#'), { maxLength: 60 }),
    );
    fc.assert(
      fc.property(fc.array(content, { minLength: 1, maxLength: 4 }), (contents) => {
        const files: PackageFile[] = contents.map((c, i) => ({ path: `dir/f${i}.txt`, content: c }));
        const prompt = buildKiroPrompt(files);
        return files.every((f) => extract(prompt, f.path) === f.content);
      }),
      { numRuns: 300 },
    );
  });
});
