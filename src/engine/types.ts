// Shared engine types. Pure data: no DOM, no audio.

export type Slot = 'PLAY' | 'AUDIENCE' | 'MAIN_SCENE' | 'BOUNDARIES' | 'PROPS' | 'FINALE';
export type Verdict = 'NONSENSE' | 'DODGE' | 'VAGUE' | 'OPEN_DOOR' | 'CLEAR';
export type Reaction = 'WAITING' | 'LISTENING' | 'APPROVE' | 'DISAPPOINTED' | 'IRRITATED' | 'FURIOUS';
export type Phase = 'INTERVIEW' | 'CONFIRM' | 'APPROVED';

export interface SlotState {
  answers: string[];
  clear: boolean;
}

export interface State {
  phase: Phase;
  current: Slot | null; // slot being asked; null in CONFIRM / APPROVED
  slots: Record<Slot, SlotState>;
  firedProbes: string[]; // probe ids; each fires once
  streak: number; // consecutive bad answers
}

export interface StepResult {
  state: State; // new state; the old one is never mutated
  verdict: Verdict | 'YES' | 'NO' | 'UNCLEAR';
  reaction: Reaction;
  line: string; // what the ghost says next
  probeId?: string;
  asked: Slot | 'CONFIRM'; // what this answer was answering
}

// A gap-finder: if none of `keywords` appear, the ghost fires `line` (once per slot).
export interface Probe {
  id: string;
  slot: Slot;
  keywords: string[];
  line: string;
}

export interface Script {
  name: string;
  pitch: string;
  slug: string;
  audience: string;
  features: string[];
  boundaries: string;
  props: string;
  criteria: string[];
}

export interface PackageFile {
  path: string;
  content: string;
}
