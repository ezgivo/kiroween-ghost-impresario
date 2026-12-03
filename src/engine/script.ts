// Turns an approved interview into the Script the package builder needs.
import type { Script, Slot, State } from './types';
import { probeFor, probeMissing } from './probes';

const text = (st: State, slot: Slot): string => st.slots[slot].answers.join(' ').trim();

// Name: text before ":" or " - "; else first capitalized word; else first 3 words.
function nameOf(play: string): { name: string; pitch: string } {
  const m = play.match(/^(.+?)(?::|\s-\s)\s*(.*)$/s);
  if (m) return { name: m[1].trim(), pitch: m[2].trim() || play };
  const cap = play.match(/\b[A-Z][\w-]*/);
  if (cap) return { name: cap[0], pitch: play };
  return { name: play.split(/\s+/).slice(0, 3).join(' '), pitch: play };
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-play';
}

export function toScript(st: State): Script {
  const { name, pitch } = nameOf(text(st, 'PLAY'));
  const features = st.slots.MAIN_SCENE.answers
    .flatMap((a) => a.split(/;|\.|,\s*then\b/))
    .map((f) => f.trim())
    .filter(Boolean);
  const finale = st.slots.FINALE.answers;
  const measurable = finale.filter((a) => !probeMissing(probeFor('FINALE'), a));
  return {
    name,
    pitch,
    slug: slugify(name),
    audience: text(st, 'AUDIENCE'),
    features,
    boundaries: text(st, 'BOUNDARIES'),
    props: text(st, 'PROPS'),
    criteria: measurable.length ? measurable : finale,
  };
}
