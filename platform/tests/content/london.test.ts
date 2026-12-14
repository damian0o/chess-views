import { describe, expect, test } from 'vitest';
import { fileURLToPath } from 'node:url';
import { Chess, type Square } from 'chess.js';
import { compileContent } from '../../src/content/compile';

const out = compileContent(fileURLToPath(new URL('../../content', import.meta.url)));
const lesson = out.lessons.pl.find((l) => l.id === 'london-lesson')!;
/** The board of a step, and the moves of its game after it. */
const at = (id: string) => {
  const p = lesson.steps.find((s) => s.id === id)!.scene.position;
  if (p.kind !== 'pgn') throw new Error(`${id} has no game`);
  const game = new Chess(); game.loadPgn(p.pgn);
  const moves = game.history(); const board = new Chess();
  for (const m of moves.slice(0, p.ply)) board.move(m);
  return { board, next: moves[p.ply] };
};

describe('what the London lesson says is true on its boards', () => {
  test('e3 first shuts the bishop in; Bf4 first leaves it outside', () => {
    const c1 = (b: Chess) => { const f = b.fen().split(' '); f[1] = 'w'; f[3] = '-'; return new Chess(f.join(' ')).moves({ square: 'c1' as Square }); };
    expect(c1(at('s03-gate').board)).toEqual(['Bd2']);
    expect(at('s04-outside').board.get('f4')).toEqual({ type: 'b', color: 'w' });
  });
  test('the knight on h5 is free, and the queen on b6 aims at an unguarded b2', () => {
    expect(at('s09-chased').next).toBe('Qxh5');
    expect(at('s09-chased').board.attackers('h5', 'b')).toEqual([]);
    expect(at('s11-b2').board.attackers('b2', 'b')).toEqual(['b6']);
    expect(at('s11-b2').board.attackers('b2', 'w')).toEqual([]);
    expect(at('s13-queens').board.attackers('b2', 'w')).toEqual(['b3']);
    for (const [move, guards] of [['Qb3', true], ['Qd3', false], ['Nf3', false]] as const) {
      const { board } = at('s12-guard');
      board.move(move);
      expect(board.attackers('b2', 'w').length > 0, move).toBe(guards);
    }
  });
  test('h7: two against two, then the f6 knight leaves and only the king is left', () => {
    const { board } = at('s16-outpost');
    expect(board.attackers('h7', 'w').sort()).toEqual(['d3', 'h1']);
    expect(board.attackers('h7', 'b').sort()).toEqual(['f6', 'g8']);
    expect(at('s17-strike').board.attackers('h7', 'b')).toEqual(['g8']);
    expect(at('s18-guarded').board.moves()).not.toContain('Kxh7');
  });
  test('the bishop uncovers the rook, and the last move is mate', () => {
    expect(at('s19-uncover').board.attackers('h8', 'w')).toEqual(['h1']);
    const { board, next } = at('s20-mate');
    board.move(next!);
    expect(board.isCheckmate()).toBe(true);
    expect(at('s21-why').board.isCheckmate()).toBe(true);
  });
});
