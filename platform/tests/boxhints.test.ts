import { describe, expect, test } from 'vitest';
import { boardFromFen, kingBox } from '@core/analysis/index';
import { boxPush, boxGains, kingHelpers, mateMoves } from '@core/boxhints';
import type { Fen, Square } from '@core/types';

const at = (s: string) => s as Square;

const push = (fen: string) => { const b = boardFromFen(fen); return boxPush(b, kingBox(b)!)!; };

describe('which way to push the lone king', () => {
  test('to the nearest edge inside the box, with the white king facing it from the other side', () => {
    // Queen d5 cuts rank 5 and the d-file: the box is the corner e6..h8; the black king on f7 is pushed up.
    const p = push('8/5k2/8/3Q4/8/8/8/4K3 b - - 0 1');
    expect(p.edge).toBe('n');
    expect(p.to).toBe('f8');
  });
  test('on the edge already: no arrow, but the squares for the white king stay', () => {
    const p = push('5k2/8/8/8/8/8/1R6/4K3 b - - 0 1');
    expect(p.edge).toBe('n');
    expect(p.to).toBeNull();
  });
  test('a tie between edges goes away from the white king', () => {
    // Black king f6 is two steps from the top and two from the right; the white king on d8 is by the top edge.
    const p = push('3K4/8/5k2/8/8/8/8/R7 b - - 0 1');
    expect(p.edge).toBe('e');
    expect(p.to).toBe('h6');
  });
});

test('a box that touches no edge has no way to push', () => {
  expect(push('8/8/3Q1Q2/8/4k3/8/3Q1Q2/4K3 b - - 0 1')).toBeNull();
});

describe('where your king should step next', () => {
  // The user's board: queen d6, white king f4, black king e8. Not e6, which would stand in the queen's way.
  test('the king moves that keep the box and come closest to the lone king', () => {
    expect(kingHelpers('4k3/8/3Q4/8/5K2/8/8/8 w - - 0 1' as Fen).sort()).toEqual(['e5', 'f5', 'g5']);
  });
  test('worked out for the side boxing the king even while the other side is to move', () => {
    expect(kingHelpers('4k3/8/3Q4/8/5K2/8/8/8 b - - 0 1' as Fen).sort()).toEqual(['e5', 'f5', 'g5']);
  });
  test('a king move that gives stalemate is never shown', () => {
    // Queen c7 boxes the king on a8 into b8? no: Kb6 here would be stalemate (a8 king, queen c7).
    expect(kingHelpers('k7/2Q5/8/1K6/8/8/8/8 w - - 0 1' as Fen)).not.toContain('b6');
  });
  test('no lone king: nothing', () => {
    expect(kingHelpers('4k3/4p3/8/8/8/8/4P3/4K3 w - - 0 1' as Fen)).toEqual([]);
  });
});

describe('how much each move shrinks the box', () => {
  const Q = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' as Fen;
  test('every legal move of the picked piece gets the box size after it', () => {
    const g = boxGains(Q, at('d1'));
    const d4 = g.find((x) => x.to === 'd4')!;
    expect(d4.size).toBeLessThan(kingBox(boardFromFen(Q))!.cells.length);
    expect(d4.delta).toBe(d4.size - kingBox(boardFromFen(Q))!.cells.length);
  });
  test('a move that leaves the queen to be taken, or gives stalemate, is marked', () => {
    expect(boxGains(Q, at('d1')).find((x) => x.to === 'd5')?.warn).toBe('hanging');
    expect(boxGains('k7/8/1K6/8/8/8/7Q/8 w - - 0 1' as Fen, at('h2')).find((x) => x.to === 'c7')?.warn).toBe('stalemate');
    expect(boxGains('k7/8/1K6/8/8/8/7Q/8 w - - 0 1' as Fen, at('h2')).find((x) => x.to === 'h8')).toMatchObject({ mate: true, size: 0 });
    expect(boxGains('k7/8/1K6/8/8/8/7Q/8 w - - 0 1' as Fen, at('h2')).find((x) => x.to === 'h8')?.warn).toBeUndefined();
  });
  test('no lone king, or not that side\'s piece: nothing', () => {
    expect(boxGains('4k3/4p3/8/8/8/8/4P3/4K3 w - - 0 1' as Fen, at('e2'))).toEqual([]);
    expect(boxGains(Q, at('e5'))).toEqual([]);
  });
});

describe('mate in one comes first', () => {
  // The user's board: queen f7, king c6 against king d8. Qd7 is mate.
  const M1 = '3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1' as Fen;
  test('the mating moves of the side boxing the king', () => {
    expect(mateMoves(M1)).toContainEqual({ from: 'f7', to: 'd7', piece: 'q' });
  });
  test('none while the lone king\'s side is to move', () => {
    expect(mateMoves('3k4/5Q2/2K5/8/8/8/8/8 b - - 0 1' as Fen)).toEqual([]);
  });
});
