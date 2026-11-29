import { describe, expect, test } from 'vitest';
import { planOf } from '@core/boxhints';
import type { Fen } from '@core/types';

// The user's board: queen d4, king d3 against king b5; the engine's line starts with king moves.
const KQ = '8/8/8/1k6/3Q4/3K4/8/8 w - - 0 1' as Fen;

describe('the plan from the engine\'s line', () => {
  test('the side boxing the king\'s next moves, numbered, each from where the piece stands by then', () => {
    const p = planOf(KQ, ['d3c3', 'b5a5', 'c3b3', 'a5b5', 'd4c4', 'b5a5']);
    expect(p.steps).toEqual([
      { n: 1, from: 'd3', to: 'c3', piece: 'k' },
      { n: 2, from: 'c3', to: 'b3', piece: 'k' },
      { n: 3, from: 'd4', to: 'c4', piece: 'q' },
    ]);
    expect(p.first).toBe('k');
    expect(p.kingRun).toBe(2);
    expect(p.holder).toBe('q');
    // The whole line in words, with Black's replies, up to the third White move.
    expect(p.sans).toEqual(['Kc3', 'Ka5', 'Kb3', 'Kb5', 'Qc4+']);
  });
  test('at most three steps, and it stops at the first move that does not fit the board', () => {
    expect(planOf(KQ, ['d3c3', 'b5a5', 'c3b3', 'a5b5', 'd4c4', 'b5a5', 'b3b4']).steps).toHaveLength(3);
    expect(planOf(KQ, ['d3c3', 'b5a5', 'h1h8']).steps).toHaveLength(1);
  });
  test('a plan that starts with the queen', () => {
    const p = planOf(KQ, ['d4c4', 'b5a5']);
    expect(p.first).toBe('q');
    expect(p.kingRun).toBe(0);
  });
  test('no plan while the lone king\'s side is to move, or with no line', () => {
    expect(planOf('8/8/8/1k6/3Q4/3K4/8/8 b - - 0 1' as Fen, ['b5a5']).steps).toEqual([]);
    expect(planOf(KQ, []).steps).toEqual([]);
  });
});
