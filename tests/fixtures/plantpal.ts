// PlantPal demo scenario: the single source of truth.
// Used by tests/plantpal.e2e.test.ts AND by ?demo=plantpal, so they never drift.

import type { Reaction, Slot } from '../../src/engine/types';

export interface DemoStep {
  asked: Slot | 'CONFIRM'; // which question this answer replies to
  answer: string;
  reaction: Reaction; // the face we expect right after this answer
  probeId?: string; // set when an "open door" probe fires
  note?: string; // why, for humans reading the fixture
}

export const PLANTPAL_SLUG = 'plantpal';

export const plantpal: DemoStep[] = [
  { asked: 'PLAY', answer: 'an app', reaction: 'DISAPPOINTED', note: 'filler only = vague' },
  { asked: 'PLAY', answer: 'idk, you decide', reaction: 'FURIOUS', note: 'dodge + escalation (streak 2)' },
  {
    asked: 'PLAY',
    answer: "PlantPal: neighbors in one building water each other's plants when someone travels.",
    reaction: 'APPROVE',
  },
  { asked: 'AUDIENCE', answer: 'everyone', reaction: 'DISAPPOINTED', note: 'hedge word, no detail' },
  { asked: 'AUDIENCE', answer: 'Apartment residents who travel for work.', reaction: 'APPROVE' },
  {
    asked: 'MAIN_SCENE',
    answer: 'Post a trip, a neighbor accepts, gets watering reminders.',
    reaction: 'IRRITATED',
    probeId: 'failure',
  },
  {
    asked: 'MAIN_SCENE',
    answer: 'Each watering day the neighbor sends a photo check-in; if missed, a backup neighbor is pinged.',
    reaction: 'APPROVE',
  },
  { asked: 'BOUNDARIES', answer: 'No payments, no chat, one building only.', reaction: 'APPROVE' },
  { asked: 'PROPS', answer: 'Trips and check-in photos.', reaction: 'IRRITATED', probeId: 'where' },
  {
    asked: 'PROPS',
    answer: "Stored in the building's account; only the owner and the sitter see a trip's photos.",
    reaction: 'APPROVE',
  },
  { asked: 'FINALE', answer: 'When it works.', reaction: 'IRRITATED', probeId: 'measurable' },
  {
    asked: 'FINALE',
    answer: 'A test posts a trip, a neighbor accepts, and three check-ins complete.',
    reaction: 'APPROVE',
  },
  { asked: 'CONFIRM', answer: 'yes', reaction: 'APPROVE', note: 'script approved, package generated' },
];
