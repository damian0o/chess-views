import { describe, expect, test } from 'vitest';
import { boardFromFen, knightSide, knightStepsTo } from '@core/analysis';

const steps = (fen: string, color: 'w' | 'b', target: string) => Object.fromEntries(knightStepsTo(boardFromFen(fen), color, target).map((k) => [k.square, k.n]));
const TRAP = 'rnb1kb1r/pp2pppp/2p2n2/3p4/3P1B2/P1N1P3/1qP2PPP/R2QKBNR w KQkq - 0 6';

describe('how far each knight of a side is from a square', () => {
  test('both knights are counted, each on its own', () => {
    expect(steps('4k3/8/8/8/8/8/8/1N2K1N1 w - - 0 1', 'w', 'a4')).toEqual({ b1: 2, g1: 3 });
    // The only 3-jump way from g1 is e2, c3, a4: the other knight on c3 stands in it.
    expect(steps('4k3/8/8/8/8/2N5/8/4K1N1 w - - 0 1', 'w', 'a4')).toEqual({ c3: 1, g1: 5 });
  });
  test('only the asked colour counts', () => {
    expect(Object.keys(steps(TRAP, 'w', 'a4')).sort()).toEqual(['c3', 'g1']);
    expect(Object.keys(steps(TRAP, 'b', 'a4')).sort()).toEqual(['b8', 'f6']);
  });
  test('a knight cannot land on its own pieces on the way, so the road gets longer', () => {
    // a1 reaches the board through b3 and c2. Open, d4 is 2 jumps away; with both doors shut it cannot get out.
    expect(steps('4k3/8/8/8/8/8/8/N3K3 w - - 0 1', 'w', 'd4')).toEqual({ a1: 2 });
    expect(steps('4k3/8/8/8/8/1P6/2P5/N3K3 w - - 0 1', 'w', 'd4')).toEqual({ a1: null });
  });
  test('it may take on the way, but never a king', () => {
    expect(steps('4k3/8/8/8/8/1p6/2P5/N3K3 w - - 0 1', 'w', 'd4')).toEqual({ a1: 2 });
    expect(steps('8/8/8/8/8/1k6/2P5/N3K3 w - - 0 1', 'w', 'd4')).toEqual({ a1: null });
  });
  test('a square held by an own piece still has a distance: how far the help is', () => {
    expect(steps(TRAP, 'w', 'd1').c3).toBe(1);
  });
  test('the side with no knights gives way to the other', () => {
    const b = boardFromFen('4k1n1/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(knightSide(b, 'w')).toBe('b');
    expect(knightSide(boardFromFen(TRAP), 'w')).toBe('w');
    expect(knightSide(boardFromFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), 'w')).toBe('w');
  });
});
