import { describe, expect, test } from 'vitest';
import { answerTask, currentTask, finishRound, startRound, type FlashRound } from '@core/flash/round';
import type { FlashContent } from '@core/flash/tasks';
import { EMPTY_FLASH, type FlashState } from '@core/flash/types';
import { seeded } from '@core/random';

const content: FlashContent = { positions: [] };
const play = (r: FlashRound, rights: boolean[], rand = seeded(1)) =>
  rights.reduce((acc, right) => answerTask(acc, right, 1000, rand), r);

describe('round', () => {
  test('a round ends after 10 answers (right or wrong)', () => {
    for (const right of [true, false]) {
      let r = startRound(EMPTY_FLASH, 'one-piece', content, 5);
      expect(currentTask(r)).not.toBeNull();
      r = play(r, Array<boolean>(9).fill(right));
      expect(currentTask(r)).not.toBeNull();
      r = play(r, [right]);
      expect(r.answers).toHaveLength(10);
      expect(currentTask(r)).toBeNull();
    }
  });

  test('a wrong task comes back 2–4 tasks later', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r0 = startRound(EMPTY_FLASH, 'one-piece', content, seed);
      const first = currentTask(r0)!;
      const r1 = answerTask(r0, false, 1000, seeded(seed));
      const again = r1.queue.findIndex((t, i) => i > 0 && t.key === first.key);
      expect(again).toBeGreaterThanOrEqual(2);
      expect(again).toBeLessThanOrEqual(4);
      expect(r0.queue).toHaveLength(r1.queue.length - 1);
    }
  });

  test('a wrong answer at task 9 comes back as task 10', () => {
    for (let seed = 1; seed <= 20; seed++) {
      let r = play(startRound(EMPTY_FLASH, 'one-piece', content, seed), Array<boolean>(8).fill(true));
      const ninth = currentTask(r)!;
      r = answerTask(r, false, 1000, seeded(seed));
      expect(currentTask(r)?.key).toBe(ninth.key);
    }
  });

  test('the flash time used for the next task follows the last answer', () => {
    const r0 = startRound(EMPTY_FLASH, 'one-piece', content, 2);
    expect(r0.setState.ms).toBe(2000);
    expect(answerTask(r0, true, 900, seeded(1)).setState.ms).toBe(1700);
    expect(answerTask(r0, false, 900, seeded(1)).setState.ms).toBe(2500);
  });

  test('a round that runs out of tasks is over', () => {
    const r = startRound(EMPTY_FLASH, 'one-piece', content, 3);
    expect(currentTask({ ...r, queue: [] })).toBeNull();
  });
});

describe('finishRound', () => {
  test('increases round and rounds, records every answer, leaves other sets and the input state alone', () => {
    const other = { ms: 900, bestMs: 800, rounds: 7 };
    const state: FlashState = { round: 3, sets: { 'king-alone': other }, tasks: {} };
    const before = structuredClone(state);
    let r = startRound(state, 'one-piece', content, 4);
    const first = currentTask(r)!;
    r = answerTask(r, false, 1200, seeded(1));
    r = play(r, Array<boolean>(9).fill(true));
    const next = finishRound(state, r);
    expect(state).toEqual(before);
    expect(next.round).toBe(4);
    expect(next.sets['one-piece']?.rounds).toBe(1);
    expect(next.sets['king-alone']).toEqual(other);
    expect(next.tasks[first.key]).toMatchObject({ seen: 2, lastRound: 3 });
    expect(Object.keys(next.tasks).length).toBeGreaterThan(0);
  });
});

describe('rounds stay full', () => {
  const lesson: FlashContent = { positions: ['4k3/8/8/8/8/8/4P3/4K3 w - - 0 1' as never, 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' as never] };
  for (const [set, c] of [['king-alone', content], ['lesson-positions', lesson]] as const) {
    test(`${set}: 40 all-right rounds in a row each have 10 tasks`, () => {
      let state: FlashState = EMPTY_FLASH;
      for (let i = 0; i < 40; i++) {
        let r = startRound(state, set, c, 100 + i);
        expect(r.queue, `round ${i + 1}`).toHaveLength(10);
        r = play(r, Array<boolean>(10).fill(true));
        expect(r.answers, `round ${i + 1}`).toHaveLength(10);
        state = finishRound(state, r);
      }
    });
  }
});
