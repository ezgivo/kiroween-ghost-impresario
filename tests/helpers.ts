// Shared by UI tests: load the real index.html body into jsdom.
import { readFileSync } from 'node:fs';

export function loadPage(): void {
  const html = readFileSync('index.html', 'utf8');
  document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)![1].replace(/<script[\s\S]*?<\/script>/g, '');
}

// jsdom cannot play media and logs "not implemented"; stub it to keep test output clean.
export function stubMediaPlay(): void {
  HTMLMediaElement.prototype.play = () => Promise.resolve();
}
