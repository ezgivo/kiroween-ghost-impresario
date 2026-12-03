import './result.css';
import type { PackageFile } from '../engine/types';

export interface ResultDeps {
  getPrompt: () => string;
  downloadZip: () => void | Promise<void>;
}

// Fills the #result section: file list, preview, Copy and ZIP buttons.
export function createResult(root: HTMLElement, files: PackageFile[], deps: ResultDeps) {
  const list = root.querySelector<HTMLUListElement>('#file-list')!;
  const preview = root.querySelector<HTMLElement>('#preview')!;
  const copyBtn = root.querySelector<HTMLButtonElement>('#copy-btn')!;
  const zipBtn = root.querySelector<HTMLButtonElement>('#zip-btn')!;

  list.textContent = '';
  const buttons: HTMLButtonElement[] = [];

  const show = (i: number) => {
    preview.textContent = files[i].content; // textContent: never parsed as HTML
    buttons.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
  };

  files.forEach((f, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = f.path;
    b.addEventListener('click', () => show(i));
    li.appendChild(b);
    list.appendChild(li);
    buttons.push(b);
  });
  if (files.length) show(0);

  // Fallback when the clipboard is missing or refuses: a selected textarea.
  const showFallback = (text: string) => {
    let ta = root.querySelector<HTMLTextAreaElement>('#copy-fallback');
    if (!ta) {
      ta = document.createElement('textarea');
      ta.id = 'copy-fallback';
      ta.readOnly = true;
      ta.setAttribute('aria-label', 'Prompt for Kiro. Copy it by hand.');
      root.appendChild(ta);
    }
    ta.value = text;
    ta.focus();
    ta.select();
  };

  copyBtn.addEventListener('click', async () => {
    const text = deps.getPrompt();
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(text);
      root.querySelector('#copy-fallback')?.remove();
      copyBtn.textContent = 'Copied';
    } catch {
      showFallback(text);
    }
  });

  zipBtn.addEventListener('click', () => {
    void deps.downloadZip();
  });
}
