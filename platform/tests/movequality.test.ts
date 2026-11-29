import { describe, expect, test } from 'vitest';
import { boxGains, kingStepsToHelp, mateIn } from '@core/boxhints';
import type { Fen, Square } from '@core/types';

// The user's board: rook a4, king e1 against king c5.
const R = '8/8/8/2k5/R7/8/8/4K3 w - - 0 1' as Fen;
const at = (s: string) => s as Square;

describe('a piece that will be attacked next move', () => {
  test('Re4 shrinks the box most, but Kd5 attacks the rook and nothing defends it', () => {
    const g = boxGains(R, at('a4'));
    expect(g.find((x) => x.to === 'e4')?.threat).toBe(true);
    expect(g.find((x) => x.to === 'h4')?.threat).toBeUndefined();
  });
  test('a defended piece is not threatened', () => {
    // The king on d3 guards e4.
    expect(boxGains('8/8/8/2k5/R7/3K4/8/8 w - - 0 1' as Fen, at('a4')).find((x) => x.to === 'e4')?.threat).toBeUndefined();
  });
});

describe('how far the white king is from helping', () => {
  test('two steps from e1 to a square two steps from the black king', () => {
    expect(kingStepsToHelp(R)).toBe(2);
  });
  test('already there: zero', () => {
    expect(kingStepsToHelp('8/8/8/2k5/R7/2K5/8/8 w - - 0 1' as Fen)).toBe(0);
  });
});

describe('mate in N from the engine\'s score after a move', () => {
  test('the lone king\'s side to move and mated in k: the move mates in k + 1', () => {
    expect(mateIn({ mate: -3 })).toBe(4);
    expect(mateIn({ mate: 0 })).toBe(1);
    expect(mateIn({ cp: 900 })).toBeNull();
  });
});
