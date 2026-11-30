import { describe, expect, test } from 'vitest';
import { EMPTY_STATS, KEEP, bestTime, lessonLevel, recordRun, recordTry, taskLevel, tryXp, type Run, type Try } from '../src/core/stats';
import { randomMateStart } from '../src/core/tasks';
import { mateDistance } from '../src/core/tablebase';
import { isJudgeable, loadGame } from '../src/core/chess/rules';

const mate = (moves: number, ideal: number, extra: Partial<Try> = {}): Try => ({ at: 0, ms: 60000, moves, ideal, result: 'mate', undos: 0, ...extra });
const miss: Try = { at: 0, ms: 30000, moves: 12, ideal: 7, result: 'stalemate', undos: 0 };

describe('eksp', () => {
  test('a mate gives 10, +5 within one move of ideal, +2 within four, no bonus after a take-back; stalemate gives 0', () => {
    expect(tryXp(mate(8, 7))).toBe(15);
    expect(tryXp(mate(11, 7))).toBe(12);
    expect(tryXp(mate(20, 7))).toBe(10);
    expect(tryXp(mate(7, 7, { undos: 1 }))).toBe(10);
    expect(tryXp(miss)).toBe(0);
  });
  test('tries and runs add eksp and keep only the last ten; a lesson counts every run', () => {
    let s = EMPTY_STATS;
    for (let i = 0; i < 12; i++) s = recordTry(s, 'queen-mate', mate(7, 7));
    expect(s.tasks['queen-mate']).toHaveLength(KEEP);
    expect(s.xp).toBe(12 * 15);
    const run: Run = { at: 0, ms: 1000, questions: 4, firstTry: 3 };
    for (let i = 0; i < 11; i++) s = recordRun(s, 'queen-mate', run);
    expect(s.lessons['queen-mate']).toMatchObject({ count: 11 });
    expect(s.lessons['queen-mate']!.runs).toHaveLength(KEEP);
    expect(s.xp).toBe(12 * 15 + 11 * 16);
  });
});

describe('hints cost eksp', () => {
  test('small hints halve the eksp, big ones leave a fifth (at least 1 for a mate); plain views cost nothing', () => {
    expect(tryXp(mate(7, 7, { helps: ['gain'] }))).toBe(8);
    expect(tryXp(mate(7, 7, { helps: ['preview', 'wall'] }))).toBe(8);
    expect(tryXp(mate(7, 7, { helps: ['gain', 'engine'] }))).toBe(3);
    expect(tryXp(mate(30, 7, { helps: ['dtm'] }))).toBe(2);
    expect(tryXp(mate(7, 7, { helps: [] }))).toBe(15);
    expect(tryXp({ ...miss, helps: ['plan'] })).toBe(0);
  });
  test('Mistrz only without hints; Dobrze only without big hints', () => {
    const small = (m: number) => mate(m, 7, { helps: ['gain'] });
    const big = (m: number) => mate(m, 7, { helps: ['plan'] });
    expect(taskLevel([small(7), small(8), small(7)])).toBe(2);
    expect(taskLevel([big(7), big(8), big(7)])).toBe(1);
    expect(taskLevel([mate(7, 7), mate(8, 7), mate(7, 7)])).toBe(3);
  });
});

describe('levels', () => {
  test('a task: none, Ćwiczy, Umie, Dobrze, Mistrz', () => {
    expect(taskLevel(undefined)).toBeNull();
    expect(taskLevel([miss])).toBe(0);
    expect(taskLevel([miss, mate(15, 7)])).toBe(1);
    expect(taskLevel([mate(10, 7), miss, mate(11, 7), mate(9, 7)])).toBe(2);
    expect(taskLevel([miss, mate(8, 7), mate(7, 7), mate(8, 7)])).toBe(3);
    expect(bestTime([miss, mate(9, 7, { ms: 5000 }), mate(9, 7, { ms: 9000 })])).toBe(5000);
  });
  test('a lesson: done once is Umie; twice with 80% Dobrze; three days, all right twice, Mistrz', () => {
    const d = (n: number) => new Date(2026, 10, n, 12).getTime();
    expect(lessonLevel(undefined)).toBeNull();
    expect(lessonLevel({ count: 1, runs: [{ at: d(1), ms: 1, questions: 5, firstTry: 5 }] })).toBe(1);
    expect(lessonLevel({ count: 2, runs: [{ at: d(1), ms: 1, questions: 5, firstTry: 2 }, { at: d(1), ms: 1, questions: 5, firstTry: 4 }] })).toBe(2);
    const all = (n: number) => ({ at: d(n), ms: 1, questions: 5, firstTry: 5 });
    expect(lessonLevel({ count: 3, runs: [all(1), all(1), all(1)] })).toBe(2);
    expect(lessonLevel({ count: 3, runs: [all(1), all(2), all(3)] })).toBe(3);
  });
});

describe('a random mate start', () => {
  test('is legal, White to move, not in check, and a mate in at least 5', () => {
    let seed = 1;
    const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (const piece of ['q', 'r'] as const) for (let i = 0; i < 20; i++) {
      const fen = randomMateStart(piece, rng);
      expect(fen).toMatch(/ w - - 0 1$/);
      expect(mateDistance(fen)).toBeGreaterThanOrEqual(5);
      const g = loadGame({ kind: 'fen', fen });
      expect(g.status()).toBe('play');
      expect(isJudgeable(fen)).toBe(true);
      expect(g.legalMoves(fen).length).toBeGreaterThan(0);
      expect(fen.split(' ')[0]!.replace(/[^a-zA-Z]/g, '').split('').sort().join('')).toBe(['K', 'k', piece.toUpperCase()].sort().join(''));
    }
  });
});
