// Escalation: a bad answer's anger grows with each bad answer in a row.
import type { Reaction, Verdict } from './types';

const BASE: Record<Exclude<Verdict, 'CLEAR'>, number> = { VAGUE: 1, DODGE: 2, OPEN_DOOR: 2, NONSENSE: 3 };
const TIERS: Reaction[] = ['DISAPPOINTED', 'IRRITATED', 'FURIOUS'];

// streak = value AFTER counting this answer (>= 1). CLEAR ignores it.
export function reactionFor(verdict: Verdict, streak: number): Reaction {
  if (verdict === 'CLEAR') return 'APPROVE';
  const tier = Math.min(3, BASE[verdict] + Math.max(1, streak) - 1);
  return TIERS[tier - 1];
}
