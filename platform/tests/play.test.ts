import { describe, expect, test } from 'vitest';
import { playEnd, playUci, startPlay, toMove, undoPlay } from '@core/play';
import { drawReason } from '@core/chess/rules';
import type { Fen } from '@core/types';

const QUEEN = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' as Fen;

describe('playing a position against the computer', () => {
  test('the child plays the side to move; moves add up with their SAN', () => {
    const s0 = startPlay(QUEEN);
    expect(s0.me).toBe('w');
    const s1 = playUci(s0, 'd1d4')!;
    expect(s1.sans).toEqual(['Qd4+']);
    expect(toMove(s1)).toBe('b');
    expect(playUci(s1, 'a1a2')).toBeNull();
    expect(playEnd(s1)).toBeNull();
  });
  test('undo takes back the reply and the child\'s move, or only the child\'s move', () => {
    const s1 = playUci(startPlay(QUEEN), 'd1d4')!;
    const s2 = playUci(s1, 'e5e6')!;
    expect(undoPlay(s2).fens).toEqual([QUEEN]);
    expect(undoPlay(s1).fens).toEqual([QUEEN]);
    expect(undoPlay(startPlay(QUEEN)).fens).toEqual([QUEEN]);
  });
  test('undo while the computer is to move takes back only the child\'s last move', () => {
    const s3 = playUci(playUci(playUci(startPlay(QUEEN), 'd1d3')!, 'e5e6')!, 'd3d4')!;
    expect(undoPlay(s3).fens).toHaveLength(3);
    expect(undoPlay(s3).sans).toEqual(['Qd3', 'Ke6']);
  });
  test('a mate ends the game with the winner', () => {
    const s = playUci(startPlay('7k/8/6K1/8/8/8/8/3Q4 w - - 0 1' as Fen), 'd1d8')!;
    expect(playEnd(s)).toEqual({ kind: 'mate', winner: 'w' });
  });
  test('a stalemate ends the game', () => {
    const s = playUci(startPlay('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1' as Fen), 'g1g6')!;
    expect(playEnd(s)).toEqual({ kind: 'stalemate' });
  });
  test('taking the last piece leaves too little to mate: a draw', () => {
    const s = playUci(startPlay('8/8/8/8/8/3k4/3Q4/7K b - - 0 1' as Fen), 'd3d2')!;
    expect(playEnd(s)).toEqual({ kind: 'draw', reason: 'insufficient' });
  });
  test('fifty moves without a capture or a pawn move is a draw', () => {
    expect(drawReason('8/8/8/4k3/8/8/8/3QK3 w - - 100 80' as Fen)).toBe('fifty');
    expect(drawReason(QUEEN)).toBeNull();
  });
});
