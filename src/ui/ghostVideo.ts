// Optional video layer over the PNG. Any failure removes it; the PNG stays.
export interface GhostVideoOpts {
  src: string;
  poster?: string;
  reducedMotion?: boolean; // default: read prefers-reduced-motion
}

export interface GhostVideo { el: HTMLVideoElement | null; remove(): void }

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createGhostVideo(host: HTMLElement, opts: GhostVideoOpts): GhostVideo {
  // Reduced motion: no video at all.
  if (opts.reducedMotion ?? prefersReduced()) return { el: null, remove() {} };

  const el = document.createElement('video');
  el.className = 'ghost-video';
  el.muted = true;
  el.defaultMuted = true;
  el.loop = true;
  el.preload = 'none';
  el.setAttribute('muted', '');
  el.setAttribute('loop', '');
  el.setAttribute('playsinline', '');
  el.setAttribute('aria-hidden', 'true');
  if (opts.poster) el.poster = opts.poster;
  el.src = opts.src;

  let loaded = false;
  let played = false;
  let gone = false;
  const remove = () => { gone = true; el.remove(); };
  // Fade in only when both the data and the play() promise are ready.
  const maybeShow = () => { if (!gone && loaded && played) el.classList.add('ghost-video--on'); };

  el.addEventListener('loadeddata', () => { loaded = true; maybeShow(); });
  el.addEventListener('error', remove);
  host.appendChild(el);

  try {
    const p = el.play() as Promise<void> | undefined;
    if (p && typeof p.then === 'function') {
      p.then(() => { played = true; maybeShow(); }, remove);
    } else {
      played = true;
    }
  } catch { remove(); }

  return { el, remove };
}
