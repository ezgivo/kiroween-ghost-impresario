// Interview reducer: start() and answer() are pure. Same state + same text = same result.
import type { Slot, SlotState, State, StepResult } from './types';
import { classify } from './classifier';
import { reactionFor } from './escalation';
import { approve, confirm, dodge, hmm, nonsense, question, sharper } from './lines';
import { tokens } from './text';
import { NO_WORDS, YES_WORDS } from './words';

export const SLOTS: Slot[] = ['PLAY', 'AUDIENCE', 'MAIN_SCENE', 'BOUNDARIES', 'PROPS', 'FINALE'];

// Words the user may say after "no" to name the slot to re-open.
const SLOT_WORDS: Record<Slot, string[]> = {
  PLAY: ['play', 'name', 'pitch'],
  AUDIENCE: ['audience', 'who'],
  MAIN_SCENE: ['scene', 'features'],
  BOUNDARIES: ['boundaries', 'limits'],
  PROPS: ['props', 'data'],
  FINALE: ['finale', 'done', 'test'],
};

const emptySlot = (): SlotState => ({ answers: [], clear: false });

function initialState(): State {
  const slots = {} as Record<Slot, SlotState>;
  for (const s of SLOTS) slots[s] = emptySlot();
  return { phase: 'INTERVIEW', current: 'PLAY', slots, firedProbes: [], streak: 0 };
}

export function start(): StepResult {
  return {
    state: initialState(),
    verdict: 'CLEAR',
    reaction: 'WAITING',
    line: question('PLAY'),
    asked: 'PLAY',
  };
}

const strip = (s: string): string => s.trim().replace(/[.!?]+$/, '');
const joined = (st: State, slot: Slot): string => st.slots[slot].answers.join(' ');
const confirmLine = (st: State): string =>
  confirm(strip(joined(st, 'PLAY').split(/:| - /)[0]), strip(joined(st, 'AUDIENCE')), strip(joined(st, 'BOUNDARIES')));

// The state is copied, never mutated.
function clone(st: State): State {
  const slots = {} as Record<Slot, SlotState>;
  for (const s of SLOTS) slots[s] = { ...st.slots[s], answers: [...st.slots[s].answers] };
  return { ...st, slots, firedProbes: [...st.firedProbes] };
}

function answerInConfirm(old: State, text: string): StepResult {
  const toks = tokens(text);
  const first = toks[0] ?? '';
  const st = clone(old);
  // yes/no is checked BEFORE the classifier, so "y" is valid here.
  if (YES_WORDS.includes(first)) {
    st.phase = 'APPROVED';
    st.current = null;
    st.streak = 0;
    return { state: st, verdict: 'YES', reaction: 'APPROVE', line: approve(), asked: 'CONFIRM' };
  }
  if (NO_WORDS.includes(first)) {
    const slot = SLOTS.find((s) => SLOT_WORDS[s].some((w) => toks.includes(w)));
    if (!slot) {
      return { state: st, verdict: 'NO', reaction: 'DISAPPOINTED', line: 'Then WHICH part is wrong?', asked: 'CONFIRM' };
    }
    // Re-open: clear that slot's answers, keep fired probes so they do not fire twice.
    st.slots[slot] = emptySlot();
    st.phase = 'INTERVIEW';
    st.current = slot;
    st.streak = 0;
    return { state: st, verdict: 'NO', reaction: 'DISAPPOINTED', line: question(slot), asked: 'CONFIRM' };
  }
  return { state: st, verdict: 'UNCLEAR', reaction: 'IRRITATED', line: 'Yes or no. It is not a riddle.', asked: 'CONFIRM' };
}

export function answer(old: State, text: string): StepResult {
  if (old.phase === 'APPROVED') {
    return { state: clone(old), verdict: 'YES', reaction: 'APPROVE', line: approve(), asked: 'CONFIRM' };
  }
  if (old.phase === 'CONFIRM') return answerInConfirm(old, text);

  const slot = old.current as Slot;
  const { verdict, probe } = classify(text, slot, old.firedProbes);
  const st = clone(old);

  if (verdict === 'CLEAR') {
    st.slots[slot].answers.push(text);
    st.slots[slot].clear = true;
    st.streak = 0;
    const next = SLOTS.find((s) => !st.slots[s].clear) ?? null;
    st.current = next;
    if (next) {
      return { state: st, verdict, reaction: 'APPROVE', line: hmm(question(next)), asked: slot };
    }
    st.phase = 'CONFIRM';
    return { state: st, verdict, reaction: 'APPROVE', line: hmm(confirmLine(st)), asked: slot };
  }

  st.streak = old.streak + 1; // streak counts THIS answer
  const reaction = reactionFor(verdict, st.streak);
  if (verdict === 'OPEN_DOOR' && probe) {
    st.slots[slot].answers.push(text); // concrete, so keep it
    st.firedProbes.push(probe.id);
    return { state: st, verdict, reaction, line: probe.line, probeId: probe.id, asked: slot };
  }
  const attempt = st.streak - 1; // rotates the line; deterministic
  const line = verdict === 'VAGUE' ? sharper(slot, attempt) : verdict === 'DODGE' ? dodge(attempt) : nonsense(attempt);
  return { state: st, verdict, reaction, line, asked: slot };
}
