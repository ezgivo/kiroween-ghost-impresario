// Ghost lines. Pure: same input, same line. Rotated by attempt % n.
// Anger targets the answer, never the person. Probe lines live in probes.ts.
import type { Slot } from './types';

const pick = (list: string[], attempt: number): string => list[Math.abs(attempt) % list.length];

const QUESTIONS: Record<Slot, string> = {
  PLAY: 'Name your play, and give me its plot in one line.',
  AUDIENCE: 'Who sits in the seats? Who, exactly?',
  MAIN_SCENE: 'What happens in the main scene? What does it DO?',
  BOUNDARIES: 'What will this play NEVER do? Name the limits.',
  PROPS: 'What props does it keep? What data is stored, and where?',
  FINALE: 'How will we KNOW the finale worked? Give me a test.',
};

const SHARPER: Record<Slot, string[]> = {
  PLAY: [
    'A "thing"? I need a NAME and one real sentence of plot.',
    'Still fog. What is the play called, and what happens in it?',
  ],
  AUDIENCE: [
    'A crowd is not an audience. Which people, exactly?',
    'Name one seat and who sits in it. Be specific.',
  ],
  MAIN_SCENE: [
    'Vague. What does the user actually DO, step by step?',
    'Name the actions in the scene. Verbs, please.',
  ],
  BOUNDARIES: [
    'Everything is not a boundary. Name something it will NOT do.',
    'A wall needs a place. What is shut out?',
  ],
  PROPS: [
    'Props, not fog. What data, and where does it sit?',
    'Name the data and its home. A table? A file? A phone?',
  ],
  FINALE: [
    'A finale I cannot test is a rumor. What can be checked?',
    'Give me a check with a result I can see.',
  ],
};

const DODGE = [
  "'I don't know' is not a line in my theatre. Think!",
  'You decide? The AUTHOR decides. That is you!',
  'Shrugging is not a plot. Try again.',
];

const NONSENSE = [
  'Is that a word? A cat on a keyboard writes better.',
  'Gibberish! Even ghosts need letters.',
  'Real words, if you please. This is a stage, not a sneeze.',
];

export const question = (slot: Slot): string => QUESTIONS[slot];
export const sharper = (slot: Slot, attempt: number): string => pick(SHARPER[slot], attempt);
export const dodge = (attempt: number): string => pick(DODGE, attempt);
export const nonsense = (attempt: number): string => pick(NONSENSE, attempt);
export const confirm = (name: string, audience: string, boundaries: string): string =>
  `So: ${name}, for ${audience}, without ${boundaries}. Yes?`;
export const approve = (): string => 'Hmm. ...I will stage it.';
export const hmm = (nextQuestion: string): string => `Hmm. ${nextQuestion}`;
export const closing = (): string => 'Take this and open it in Kiro. My crew will know what to do.';