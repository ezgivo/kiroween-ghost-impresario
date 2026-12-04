// Finale: the crew ghosts leave on errands and come back with a page each.
// Pure DOM + CSS. The layer removes itself when done or skipped.

const FACES = [
  'ghost-waiting.png',
  'ghost-listening.png',
  'ghost-approve.png',
  'ghost-disappointed.png',
  'ghost-irritated.png',
  'ghost-furious.png',
];
// Per crew member: scale, tint (hue-rotate deg), scatter target (vw/vh offsets).
const CREW = [
  { s: 0.5, h: 0, x: -42, y: -30 },
  { s: 0.4, h: 60, x: 42, y: -34 },
  { s: 0.6, h: 140, x: -46, y: 26 },
  { s: 0.45, h: 220, x: 46, y: 30 },
  { s: 0.35, h: 300, x: 0, y: -40 },
  { s: 0.55, h: 180, x: 0, y: 38 },
];

export interface FinaleOptions {
  ms?: number; // total time, default 6000
  caption?: string;
  play?: (file: string) => void; // injected, so this view never imports audio.ts
  reducedMotion?: boolean; // default: read the media query
  // Act 9: a supported 3D stage plays the finale; otherwise the CSS finale below runs.
  stage3d?: { supported: boolean; startFinale(): Promise<void> };
}

const url = (f: string) => import.meta.env.BASE_URL + 'assets/images/' + f;

export function playFinale(root: HTMLElement, opts: FinaleOptions = {}): Promise<void> {
  const reduced =
    opts.reducedMotion ??
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Reduced motion: a still frame for 1 s.
  const ms = reduced ? 1000 : opts.ms ?? 6000;

  // 3D finale: call only. Reduced motion keeps the still CSS frame.
  if (opts.stage3d?.supported && !reduced) {
    opts.play?.('sfx-cane-tap.mp3');
    return opts.stage3d.startFinale();
  }

  const layer = document.createElement('div');
  layer.id = 'finale';
  layer.className = reduced ? 'finale finale--still' : 'finale';
  layer.style.setProperty('--finale-ms', ms + 'ms');
  layer.setAttribute('aria-hidden', 'true');

  CREW.forEach((c, i) => {
    const node = document.createElement('div');
    node.className = 'finale-crew';
    node.style.setProperty('--s', String(c.s));
    node.style.setProperty('--h', c.h + 'deg');
    node.style.setProperty('--x', c.x + 'vw');
    node.style.setProperty('--y', c.y + 'vh');
    node.style.setProperty('--a', (i * 360) / CREW.length + 'deg'); // circle slot
    const img = document.createElement('img');
    img.alt = '';
    img.src = url(FACES[i % FACES.length]);
    // Missing image: CSS ghost shape; never block on assets.
    img.addEventListener('error', () => node.classList.add('finale-crew--placeholder'));
    const page = document.createElement('span');
    page.className = 'finale-page';
    node.append(img, page);
    layer.appendChild(node);
  });

  const caption = document.createElement('p');
  caption.id = 'finale-caption';
  caption.textContent = opts.caption ?? 'Crew, to your desks.';
  layer.appendChild(caption);

  root.appendChild(layer);
  opts.play?.('sfx-cane-tap.mp3');

  return new Promise<void>((resolve) => {
    let timer: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      layer.removeEventListener('click', finish);
      layer.remove();
      resolve();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    layer.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
    timer = setTimeout(finish, ms);
  });
}
