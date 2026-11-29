import { describe, expect, test } from 'vitest';
import { boardFromFen, kingBox } from '@core/analysis/index';
import { boxPush, boxGains } from '@core/boxhints';
import type { Fen, Square } from '@core/types';

const at = (s: string) => s as Square;

const push = (fen: string) => { const b = boardFromFen(fen); return boxPush(b, kingBox(b)!)!; };

describe('which way to push the lone king', () => {
  test('to the nearest edge inside the box, with the white king facing it from the other side', () => {
    // Queen d5 cuts rank 5 and the d-file: the box is the corner e6..h8; the black king on f7 is pushed up.
    const p = push('8/5k2/8/3Q4/8/8/8/4K3 b - - 0 1');
    expect(p.edge).toBe('n');
    expect(p.to).toBe('f8');
    expect(p.helpers).toEqual(['e5', 'f5', 'g5']);
  });
  test('on the edge already: no arrow, but the squares for the white king stay', () => {
    const p = push('5k2/8/8/8/8/8/1R6/4K3 b - - 0 1');
    expect(p.edge).toBe('n');
    expect(p.to).toBeNull();
    expect(p.helpers).toEqual(['e6', 'f6', 'g6']);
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

test('squares off the board or taken by another piece are left out; the white king\'s own square stays', () => {
  // Black king h7 pushed east to the h-file: the squares two files back are f6, f7, f8; the queen stands on f6.
  const p = push('8/7k/5Q2/8/8/8/8/K7 b - - 0 1');
  expect(p.edge).toBe('e');
  expect(p.helpers).toEqual(['f8', 'f7']);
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
