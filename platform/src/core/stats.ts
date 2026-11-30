/**
 * The child's results: tries at mate tasks and runs through lessons, eksp, and a level for each. Kept in the
 * profile (approved 2026-11-30): the last KEEP tries and runs per task or lesson, a lesson's run count, the eksp total.
 */
import { z } from 'zod';

export const KEEP = 10;

export const TrySchema = z.object({
  at: z.number(), ms: z.number().nonnegative(), moves: z.number().int().nonnegative(), ideal: z.number().int().nonnegative(),
  result: z.enum(['mate', 'stalemate', 'draw']), undos: z.number().int().nonnegative(),
  /** The hints switched on at any time during the try (box hints, Podgląd, Silnik). */
  helps: z.array(z.string()).optional(),
});
export type Try = z.infer<typeof TrySchema>;
export const RunSchema = z.object({ at: z.number(), ms: z.number().nonnegative(), questions: z.number().int().nonnegative(), firstTry: z.number().int().nonnegative() });
export type Run = z.infer<typeof RunSchema>;
export const StatsSchema = z.object({
  xp: z.number().int().nonnegative(),
  tasks: z.record(z.string(), z.array(TrySchema)),
  lessons: z.record(z.string(), z.object({ count: z.number().int().nonnegative(), runs: z.array(RunSchema) })),
});
export type Stats = z.infer<typeof StatsSchema>;
export const EMPTY_STATS: Stats = { xp: 0, tasks: {}, lessons: {} };

export type Level = 0 | 1 | 2 | 3;

/** Small hints show the way a little: half the eksp. */
export const SMALL_HELPS = ['gain', 'push', 'stale', 'wall', 'preview'] as const;
/** Big hints all but give the move: a fifth of the eksp. */
export const BIG_HELPS = ['opp', 'mate', 'plan', 'dtm', 'dtme', 'engine'] as const;
export type HelpSize = 'none' | 'small' | 'big';
export function helpSize(helps: readonly string[] | undefined): HelpSize {
  const h = helps ?? [];
  return h.some((x) => (BIG_HELPS as readonly string[]).includes(x)) ? 'big' : h.some((x) => (SMALL_HELPS as readonly string[]).includes(x)) ? 'small' : 'none';
}

/**
 * Eksp for a try: 10 for a mate, +5 within one move of ideal or +2 within four, no bonus after a take-back;
 * half with small hints, a fifth with big ones (at least 1 for a mate).
 */
export function tryXp(t: Try): number {
  if (t.result !== 'mate') return 0;
  const over = t.moves - t.ideal;
  const base = 10 + (t.undos > 0 ? 0 : over <= 1 ? 5 : over <= 4 ? 2 : 0);
  const size = helpSize(t.helps);
  return size === 'none' ? base : Math.max(1, Math.round(base * (size === 'small' ? 0.5 : 0.2)));
}
/** Eksp for a lesson run: 10, +2 for each question right at the first attempt. */
export const runXp = (r: Run): number => 10 + 2 * r.firstTry;

export function recordTry(s: Stats, id: string, t: Try): Stats {
  const tries = [...(s.tasks[id] ?? []), t].slice(-KEEP);
  return { ...s, xp: s.xp + tryXp(t), tasks: { ...s.tasks, [id]: tries } };
}
export function recordRun(s: Stats, id: string, r: Run): Stats {
  const was = s.lessons[id] ?? { count: 0, runs: [] };
  return { ...s, xp: s.xp + runXp(r), lessons: { ...s.lessons, [id]: { count: was.count + 1, runs: [...was.runs, r].slice(-KEEP) } } };
}

/**
 * A task's level from its last 5 tries. 3 Mistrz: the last 3 are mates within one move of ideal, without hints; 2 Dobrze:
 * 3 or more mates without big hints averaging within four of ideal; 1 Umie: a mate; 0 Ćwiczy: tries but no mate. Null: no tries.
 */
export function taskLevel(tries: Try[] | undefined): Level | null {
  if (!tries?.length) return null;
  const last = tries.slice(-5);
  const mates = last.filter((t) => t.result === 'mate');
  const last3 = tries.slice(-3);
  // Mistrz: no hints at all; Dobrze: no big hints.
  if (last3.length === 3 && last3.every((t) => t.result === 'mate' && t.moves - t.ideal <= 1 && helpSize(t.helps) === 'none')) return 3;
  const fair = mates.filter((t) => helpSize(t.helps) !== 'big');
  if (fair.length >= 3 && fair.reduce((a, t) => a + t.moves - t.ideal, 0) / fair.length <= 4) return 2;
  return mates.length > 0 ? 1 : 0;
}
/** The fastest mate, in ms, or null. */
export function bestTime(tries: Try[] | undefined): number | null {
  const ms = (tries ?? []).filter((t) => t.result === 'mate').map((t) => t.ms);
  return ms.length ? Math.min(...ms) : null;
}

const day = (at: number) => new Date(at).toDateString();
const share = (r: Run) => (r.questions === 0 ? 1 : r.firstTry / r.questions);
/**
 * A lesson's level. 3 Mistrz: done on 3 different days, the last 2 runs all right at the first attempt; 2 Dobrze: done twice,
 * the last run at least 80% right at the first attempt; 1 Umie: done. Null: never done.
 */
export function lessonLevel(l: Stats['lessons'][string] | undefined): Level | null {
  if (!l || l.count === 0) return null;
  const runs = l.runs;
  const days = new Set(runs.map((r) => day(r.at))).size;
  const last2 = runs.slice(-2);
  if (days >= 3 && last2.length === 2 && last2.every((r) => share(r) === 1)) return 3;
  if (l.count >= 2 && runs.length > 0 && share(runs[runs.length - 1]!) >= 0.8) return 2;
  return 1;
}
