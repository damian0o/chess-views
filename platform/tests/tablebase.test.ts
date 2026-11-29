import { describe, expect, test } from 'vitest';
import { mateDistance, table } from '@core/tablebase';
import type { Fen } from '@core/types';

const max = (a: Int8Array) => a.reduce((m, v) => Math.max(m, v), -1);

describe('the small tablebase', () => {
  test('the longest mates are the known ones: 10 with the queen, 16 with the rook', () => {
    expect(max(table('q').w)).toBe(10);
    expect(max(table('r').w)).toBe(16);
  });
  test('the user\'s rook board is mate in 14; Qd7 is mate in 1', () => {
    expect(mateDistance('8/8/8/2k5/R7/8/8/4K3 w - - 0 1' as Fen)).toBe(14);
    expect(mateDistance('3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1' as Fen)).toBe(1);
  });
  test('with the lone king to move: how many moves of the stronger side are left', () => {
    // After Qd7+ the black king is mated: 0 left.
    expect(mateDistance('3k4/3Q4/2K5/8/8/8/8/8 b - - 0 1' as Fen)).toBe(0);
  });
  test('a black queen works by symmetry; other material, a draw or an illegal position give null', () => {
    expect(mateDistance('4k3/8/8/8/2q5/8/8/3K4 b - - 0 1' as Fen)).not.toBeNull();
    expect(mateDistance('4k3/4p3/8/8/8/8/4P3/4K3 w - - 0 1' as Fen)).toBeNull();
    expect(mateDistance('k7/8/1K6/8/8/8/8/7Q w - - 0 1' as Fen)).toBeNull();   // Black in check with White to move
    expect(mateDistance('8/8/8/8/8/2k5/1r6/K7 w - - 0 1' as Fen)).toBeNull();  // stalemate: the white king has no move
  });
});
