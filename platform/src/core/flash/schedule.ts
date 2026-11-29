/** Błysk: history per task (spaced repetition by rounds) and the choice of a round's tasks. */
import { generateTask, taskFromKey, type FlashContent, type FlashTask } from './tasks';
import type { FlashState, SetId, TaskHistory } from './types';

export const HISTORY_CAP = 500;
const MAX_DUE = 6;
const ATTEMPTS = 200;
const SLOW_MS = 5000;

export function record(h: TaskHistory | undefined, right: boolean, rtMs: number, round: number): TaskHistory {
  const seen = (h?.seen ?? 0) + 1;
  const base = { seen, lastRtMs: rtMs, lastRound: round };
  if (!right) return { ...base, streak: 0, dueRound: round + 1 };
  const streak = (h?.streak ?? 0) + 1;
  const interval = 2 ** (streak - 1);
  return { ...base, streak, dueRound: round + (rtMs > SLOW_MS ? Math.max(1, Math.floor(interval / 2)) : interval) };
}

export function chooseTasks(state: FlashState, set: SetId, content: FlashContent, rand: () => number, size = 10): FlashTask[] {
  const chosen: FlashTask[] = [];
  const keys = new Set<string>();
  const add = (task: FlashTask) => {
    if (keys.has(task.key) || chosen.length >= size) return false;
    keys.add(task.key);
    chosen.push(task);
    if (task.twin && !keys.has(task.twin) && chosen.length < size) {
      const twin = taskFromKey(task.twin, content);
      if (twin) { keys.add(twin.key); chosen.push(twin); }
    }
    return true;
  };

  const due = Object.entries(state.tasks)
    .filter(([key, h]) => key.startsWith(`${set}|`) && h.dueRound <= state.round)
    .sort(([, a], [, b]) => (a.streak === 0 ? 0 : 1) - (b.streak === 0 ? 0 : 1) || a.lastRound - b.lastRound);
  let dueCount = 0;
  for (const [key] of due) {
    if (dueCount >= MAX_DUE || chosen.length >= size) break;
    const task = taskFromKey(key, content);
    if (task && add(task)) dueCount++;
  }

  for (let i = 0; i < ATTEMPTS && chosen.length < size; i++) {
    const task = generateTask(set, rand, content);
    if (task && !(task.key in state.tasks)) add(task);
  }

  // Then the rest of this set's history: soonest due first, then least recently seen.
  const rest = Object.entries(state.tasks)
    .filter(([key]) => key.startsWith(`${set}|`) && !keys.has(key))
    .sort(([, a], [, b]) => a.dueRound - b.dueRound || a.lastRound - b.lastRound);
  for (const [key] of rest) {
    if (chosen.length >= size) break;
    const task = taskFromKey(key, content);
    if (task) add(task);
  }

  // A set with fewer possible tasks than a round (a few lesson positions) repeats them in order.
  for (let i = 0, n = chosen.length; n && chosen.length < size; i++) chosen.push(chosen[i % n]!);
  return chosen;
}

export function capHistory(tasks: FlashState['tasks']): FlashState['tasks'] {
  const entries = Object.entries(tasks);
  if (entries.length <= HISTORY_CAP) return tasks;
  entries.sort(([, a], [, b]) => b.lastRound - a.lastRound);
  return Object.fromEntries(entries.slice(0, HISTORY_CAP));
}
