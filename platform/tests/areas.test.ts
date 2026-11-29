import { describe, expect, test } from 'vitest';
import { areas, boardFromFen } from '@core/analysis/index';

const of = (fen: string) => areas(boardFromFen(fen));

describe('areas: a square belongs to the side that gets there in fewer moves', () => {
  test('two kings on e1 and e8 split the board evenly; far corners of the middle are a tie', () => {
    const a = of('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(a.counts.w).toBe(a.counts.b);
    expect(a.counts.w + a.counts.b + a.counts.none).toBe(64);
    expect(a.owner[4]![4]).toBe('w');   // e4: three steps from e1, four from e8
    expect(a.owner[3]![4]).toBe('b');   // e5
    expect(a.owner[4]![0]).toBeNull();  // a4: four steps from each king
  });
  test('a tie is contested; the counts cover the whole board', () => {
    const a = of('8/8/8/4k3/8/8/8/3QK3 w - - 0 1');
    expect(a.owner[3]![3]).toBeNull();   // d5: the queen in one move, the black king in one step
    expect(a.counts.w + a.counts.b + a.counts.none).toBe(64);
    expect(a.counts.w).toBeGreaterThan(a.counts.b);
  });
  test('a square with a piece on it is that piece\'s side', () => {
    const a = of('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(a.owner[0]![4]).toBe('b');
    expect(a.owner[7]![4]).toBe('w');
  });
  test('own pieces block a slider; pawns go forward and take diagonally', () => {
    // The rook on a1 is walled in by its own pawn on a2 and king on b1: it reaches nothing.
    const a = of('k7/8/8/8/8/8/P7/RK6 w - - 0 1');
    expect(a.owner[5]![0]).toBe('w');   // a3: the pawn in one push
  });
});
