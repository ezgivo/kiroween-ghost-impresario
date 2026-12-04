// Reads the eight package files Kiro wrote into the project folder.
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { PackageFile } from '../src/engine/types';
import { isInside } from './guard';

const SPEC_FILES = ['requirements.md', 'design.md', 'tasks.md'];
const OTHER_FILES = ['tests/acceptance.feature', 'PASS_CRITERIA.md', 'STATUS.md', '.kiro/steering/next.md', 'HOW_TO_USE.md'];

// The slug is the first folder Kiro made under .kiro/specs.
async function findSlug(project: string): Promise<string | null> {
  try {
    const dirs = (await fs.readdir(path.join(project, '.kiro', 'specs'), { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    return dirs[0] ?? null;
  } catch {
    return null;
  }
}

export async function readPackage(project: string): Promise<{ files: PackageFile[]; missing: string[] }> {
  const slug = (await findSlug(project)) ?? '<slug>';
  const paths = [...SPEC_FILES.map((f) => `.kiro/specs/${slug}/${f}`), ...OTHER_FILES];
  const files: PackageFile[] = [];
  const missing: string[] = [];
  for (const p of paths) {
    try {
      if (!isInside(project, p)) throw new Error('symlink out of project'); // never send a file from outside
      files.push({ path: p, content: await fs.readFile(path.join(project, p), 'utf8') });
    } catch {
      missing.push(p);
    }
  }
  return { files, missing };
}
