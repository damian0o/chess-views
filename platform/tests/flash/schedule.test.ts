import { describe, expect, test } from 'vitest';
import { capHistory, chooseTasks, record } from '@core/flash/schedule';
import { generateTask, type FlashContent } from '@core/flash/tasks';
import type { FlashState, SetId, TaskHistory } from '@core/flash/types';
import { seeded } from '@core/random';

const content: FlashContent = { positions: [] };
const hist = (o: Partial<TaskHistory> = {}): TaskHistory => ({ seen: 1, streak: 1, lastRtMs: 1000, lastRound: 1, dueRound: 1, ...o });
const keysOf = (set: SetId, n: number, seed = 3) => {
  const rand = seeded(seed), out: string[] = [];
  while (out.length < n) { const t = generateTask(set, rand, content); if (t && !out.includes(t.key)) out.push(t.key); }
  return out;
};

describe('record', () => {
  test('wrong resets the streak and is due next round', () => {
    expect(record(hist({ streak: 3 }), false, 900, 5)).toEqual({ seen: 2, streak: 0, lastRtMs: 900, lastRound: 5, dueRound: 6 });
  });
  test('right doubles the interval, slow halves it', () => {
    expect(record(hist({ streak: 2 }), true, 900, 5)).toMatchObject({ streak: 3, dueRound: 9 });
    expect(record(hist({ streak: 2 }), true, 6000, 5)).toMatchObject({ streak: 3, dueRound: 7 });
    expect(record(undefined, true, 6000, 5)).toMatchObject({ seen: 1, streak: 1, dueRound: 6 });
  });
});

describe('chooseTasks', () => {
  const [a, b] = keysOf('few-pieces', 2) as [string, string];
  const [other] = keysOf('one-piece', 1) as [string];
  const state: FlashState = { round: 4, sets: {}, tasks: { [a]: hist({ streak: 2, lastRound: 1, dueRound: 3 }), [b]: hist({ streak: 0, lastRound: 3, dueRound: 4 }), [other]: hist({ dueRound: 1 }) } };

  test('due tasks first (streak 0 first), then new ones', () => {
    const r = chooseTasks(state, 'few-pieces', content, seeded(1));
    expect(r.map((t) => t.key).slice(0, 2)).toEqual([b, a]);
    expect(r).toHaveLength(10);
    expect(new Set(r.map((t) => t.key)).size).toBe(10);
    expect(r.every((t) => t.set === 'few-pieces')).toBe(true);
  });
  test('at most 6 due tasks', () => {
    const many = keysOf('few-pieces', 9);
    const tasks = Object.fromEntries(many.map((k) => [k, hist({ dueRound: 1 })]));
    const r = chooseTasks({ round: 4, sets: {}, tasks }, 'few-pieces', content, seeded(1));
    expect(r.filter((t) => many.includes(t.key))).toHaveLength(6);
    expect(r).toHaveLength(10);
  });
  test('deterministic for a seed', () => {
    expect(chooseTasks(state, 'few-pieces', content, seeded(7))).toEqual(chooseTasks(state, 'few-pieces', content, seeded(7)));
  });
  test('twins come together', () => {
    const rand = seeded(2);
    let found = false;
    for (let i = 0; i < 20 && !found; i++) {
      const r = chooseTasks({ round: 0, sets: {}, tasks: {} }, 'win-or-draw', content, rand);
      r.forEach((t, j) => { if (t.twin && r.some((u) => u.key === t.twin)) { found = true; expect([r[j - 1]?.key, r[j + 1]?.key]).toContain(t.twin); } });
    }
    expect(found).toBe(true);
  });
  test('unknown keys are skipped', () => {
    const s: FlashState = { round: 2, sets: {}, tasks: { 'win-or-draw|garbage|result': hist({ dueRound: 1 }) } };
    const r = chooseTasks(s, 'win-or-draw', content, seeded(1));
    expect(r).toHaveLength(10);
    expect(r.some((t) => t.key.includes('garbage'))).toBe(false);
  });
});

describe('capHistory', () => {
  test('drops the least recently seen', () => {
    const tasks = Object.fromEntries(Array.from({ length: 510 }, (_, i) => [`k${i}`, hist({ lastRound: i })]));
    const capped = capHistory(tasks);
    expect(Object.keys(capped)).toHaveLength(500);
    expect(capped.k9).toBeUndefined();
    expect(capped.k10).toBeDefined();
  });
});
