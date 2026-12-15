import { describe, expect, test } from 'vitest';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { compileContent } from '../../src/content/compile';

const out = compileContent(fileURLToPath(new URL('../../content', import.meta.url)));
const lesson = out.lessons.pl.find((l) => l.id === 'french-lesson')!;
/** The board of a step, and the moves of its game after it. */
const at = (id: string) => {
  const p = lesson.steps.find((s) => s.id === id)!.scene.position;
  if (p.kind !== 'pgn') throw new Error(`${id} has no game`);
  const game = new Chess(); game.loadPgn(p.pgn);
  const moves = game.history(); const board = new Chess();
  for (const m of moves.slice(0, p.ply)) board.move(m);
  return { board, next: moves[p.ply] };
};

describe('what the French lesson says is true on its boards', () => {
  test('Black is at the bottom on every step', () => {
    expect(lesson.steps.filter((s) => !s.scene.flip).map((s) => s.id)).toEqual([]);
  });
  test('d4: two black attackers after Nc6; the queen on b6 aims at b2', () => {
    expect(at('s06-two').board.attackers('d4', 'b').sort()).toEqual(['c5', 'c6']);
    expect(at('s07-queen').board.attackers('b2', 'b')).toEqual(['b6']);
  });
  test('the trap: only the knight guards d4, then Bb5 is check and uncovers the queen', () => {
    expect(at('s08-free').board.attackers('d4', 'w')).toEqual(['f3']);
    expect(at('s09-trap').next).toBe('Bb5+');
    expect(at('s10-uncover').board.inCheck()).toBe(true);
    expect(at('s10-uncover').board.attackers('d4', 'w')).toEqual(['d1']);
  });
  test('after Bd7 the same Bb5 is no check', () => {
    expect(at('s11-first').next).toBe('Bd7');
    const { board } = at('s12-now');
    expect(board.moves()).toContain('Bb5');
  });
  test('two against two on d4, then Nf5 makes it three, and Black comes out a pawn up', () => {
    const before = at('s14-third').board, after = at('s15-count').board;
    expect([before.attackers('d4', 'b').length, before.attackers('d4', 'w').length]).toEqual([2, 2]);
    expect([after.attackers('d4', 'b').length, after.attackers('d4', 'w').length]).toEqual([3, 2]);
    const end = at('s16-won').board.fen().split(' ')[0]!;
    expect([end.split('p').length - 1, end.split('P').length - 1]).toEqual([7, 6]);
  });
  test('the c3 knight is pinned', () => {
    const f = at('s19-pin').board;
    expect(f.moves({ square: 'c3' })).toEqual([]);
  });
});
