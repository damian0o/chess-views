/** Błysk flash time per set: shrinks on right answers, grows on wrong ones; "win-or-draw" starts with a judge stage. */
import { SET_IDS, type FlashState, type SetId, type SetState } from './types';

export const SET_ORDER: readonly SetId[] = SET_IDS;

const RIGHT = 0.85, WRONG = 1.25;
const RECENT = 10;
const DEFAULT = { start: 2000, min: 200, max: 4000 };
const JUDGE_SET = { start: 5000, min: 1500, max: 8000 };
const limits = (set: SetId) => (set === 'win-or-draw' ? JUDGE_SET : DEFAULT);

export function initialSetState(set: SetId): SetState {
  const { start } = limits(set);
  return set === 'win-or-draw' ? { ms: start, bestMs: start, rounds: 0, stage: 'judge', recent: [] } : { ms: start, bestMs: start, rounds: 0 };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
};

export function flashes(s: SetState, set: SetId): boolean {
  return !(set === 'win-or-draw' && s.stage === 'judge');
}

export function afterAnswer(s: SetState, set: SetId, right: boolean, rtMs: number): SetState {
  const { min, max } = limits(set);
  if (set !== 'win-or-draw') {
    const ms = Math.min(max, Math.max(min, Math.round(s.ms * (right ? RIGHT : WRONG))));
    return { ...s, ms, bestMs: Math.min(s.bestMs, ms) };
  }
  const stage = s.stage ?? 'judge';
  const recent = [...(s.recent ?? []), { right, rtMs }].slice(-RECENT);
  const ms = stage === 'flash' ? Math.min(max, Math.max(min, Math.round(s.ms * (right ? RIGHT : WRONG)))) : s.ms;
  const full = recent.length === RECENT;
  const rights = recent.filter((r) => r.right).length;
  let next = stage;
  if (stage === 'judge' && full && rights >= 8 && median(recent.map((r) => r.rtMs)) < 5000) next = 'flash';
  else if (stage === 'flash' && full && RECENT - rights >= 4) next = 'judge';
  // each stage is judged on its own answers
  return { ...s, ms, bestMs: stage === 'flash' ? Math.min(s.bestMs, ms) : s.bestMs, stage: next, recent: next === stage ? recent : [] };
}

export function recommended(sets: FlashState['sets']): SetId {
  return SET_ORDER.find((id) => (sets[id]?.ms ?? 2000) > 1000) ?? SET_ORDER.at(-1) ?? 'win-or-draw';
}
