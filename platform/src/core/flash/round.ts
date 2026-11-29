/** Błysk round: ten answers over a queue of tasks; wrong tasks come back; state is committed by finishRound. */
import { seeded } from '../random';
import { capHistory, chooseTasks, record } from './schedule';
import type { FlashContent, FlashTask } from './tasks';
import { afterAnswer, initialSetState } from './timing';
import type { FlashState, SetId, SetState } from './types';

export const ROUND_SIZE = 10;

export interface FlashRound {
  set: SetId;
  queue: FlashTask[];
  answers: { key: string; right: boolean; rtMs: number }[];
  setState: SetState;
}

export function startRound(state: FlashState, set: SetId, content: FlashContent, seed: number): FlashRound {
  return {
    set,
    queue: chooseTasks(state, set, content, seeded(seed)),
    answers: [],
    setState: state.sets[set] ?? initialSetState(set),
  };
}

export function currentTask(r: FlashRound): FlashTask | null {
  return r.answers.length >= ROUND_SIZE ? null : (r.queue[r.answers.length] ?? null);
}

export function answerTask(r: FlashRound, right: boolean, rtMs: number, rand: () => number): FlashRound {
  const task = currentTask(r);
  if (!task) return r;
  const index = r.answers.length;
  const queue = [...r.queue];
  if (!right) {
    // 2–4 places later, but never past the round's last answer while one remains.
    const later = index + 2 + Math.floor(rand() * 3);
    const last = index + 1 < ROUND_SIZE ? ROUND_SIZE - 1 : later;
    queue.splice(Math.min(queue.length, later, last), 0, task);
  }
  return {
    ...r,
    queue,
    answers: [...r.answers, { key: task.key, right, rtMs }],
    setState: afterAnswer(r.setState, r.set, right, rtMs),
  };
}

export function finishRound(state: FlashState, r: FlashRound): FlashState {
  const tasks = { ...state.tasks };
  for (const a of r.answers) tasks[a.key] = record(tasks[a.key], a.right, a.rtMs, state.round);
  return {
    round: state.round + 1,
    sets: { ...state.sets, [r.set]: { ...r.setState, rounds: r.setState.rounds + 1 } },
    tasks: capHistory(tasks),
  };
}
