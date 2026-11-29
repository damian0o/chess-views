import { describe, expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { heavyResult } from '@core/flash/endgames';
import { kpkResult } from '@core/flash/kpk';
import { generateTask, judge, taskFromKey, type FlashContent, type FlashTask } from '@core/flash/tasks';
import { SET_IDS, type SetId } from '@core/flash/types';
import { seeded } from '@core/random';
import { boardFromFen } from '@core/analysis/board';
import type { Fen, Square } from '@core/types';

const fen = (s: string) => s as Fen;
const sq = (s: string) => s as Square;
const content: FlashContent = { positions: [fen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')] };
const pieces = (f: string) => boardFromFen(f).flat().filter((c) => c !== null);
const make = (set: SetId, n = 50, seed = 1) => {
  const rand = seeded(seed);
  return Array.from({ length: n }, () => generateTask(set, rand, content)!);
};
const inCheckFromRank2Pawn = (t: FlashTask) => {
  const ps = pieces(t.fen);
  const bk = ps.find((c) => c.type === 'k' && c.color === 'b'), p = ps.find((c) => c.type === 'p');
  return !!bk && !!p && t.toMove === 'b' && p.square[1] === '2' && bk.square[1] === '3' && Math.abs(bk.square.charCodeAt(0) - p.square.charCodeAt(0)) === 1;
};

describe('heavyResult', () => {
  test('stalemate, hanging piece, win', () => {
    expect(heavyResult(fen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))).toEqual({ result: 'draw', mark: ['h8'] });
    expect(heavyResult(fen('8/8/8/8/3k4/3Q4/8/7K b - - 0 1'))).toEqual({ result: 'draw', mark: ['d3'] });
    expect(heavyResult(fen('7k/8/6K1/8/8/8/8/R7 b - - 0 1'))?.result).toBe('win');
  });

  test('matches chess.js on 2,000 legal K+Q and K+R v K positions with Black to move', () => {
    const rand = seeded(2026);
    const at = () => Math.floor(rand() * 64);
    const name = (i: number) => `${'abcdefgh'[i & 7]}${(i >> 3) + 1}`;
    let checked = 0, draws = 0;
    while (checked < 2000) {
      const [wk, bk, p] = [at(), at(), at()];
      if (wk === bk || wk === p || bk === p || Math.max(Math.abs((wk & 7) - (bk & 7)), Math.abs((wk >> 3) - (bk >> 3))) <= 1) continue;
      const board = Array.from({ length: 64 }, () => '');
      board[wk] = 'K'; board[bk] = 'k'; board[p] = rand() < 0.5 ? 'Q' : 'R';
      const rows = Array.from({ length: 8 }, (_, r) => board.slice((7 - r) * 8, (8 - r) * 8).map((c) => c || '1').join('').replace(/1+/g, (m) => String(m.length)));
      const f = fen(`${rows.join('/')} b - - 0 1`);
      const game = new Chess(f);
      const draw = (game.moves().length === 0 && !game.inCheck()) || game.moves({ verbose: true }).some((m) => m.captured);
      expect(heavyResult(f)?.result, `${f} (${name(p)})`).toBe(draw ? 'draw' : 'win');
      checked++;
      if (draw) draws++;
    }
    expect(draws).toBeGreaterThan(50);
  });
});

describe('generated tasks', () => {
  const count = (t: FlashTask) => pieces(t.fen).length;
  const shape: Record<SetId, (t: FlashTask) => boolean> = {
    'king-alone': (t) => count(t) === 1 && pieces(t.fen)[0]!.type === 'k',
    'one-piece': (t) => count(t) === 1,
    'few-pieces': (t) => count(t) >= 2 && count(t) <= 4 && pieces(t.fen).every((c) => c.type !== 'p' || (c.square[1] !== '1' && c.square[1] !== '8')),
    'lesson-positions': (t) => content.positions.includes(t.fen),
    'kqk-where': (t) => pieces(t.fen).map((c) => c.color + c.type).sort().join() === 'bk,wk,wq',
    'krk-where': (t) => pieces(t.fen).map((c) => c.color + c.type).sort().join() === 'bk,wk,wr',
    'kpk-where': (t) => pieces(t.fen).map((c) => c.color + c.type).sort().join() === 'bk,wk,wp' && t.toMove === 'b' && !inCheckFromRank2Pawn(t),
    'win-or-draw': (t) => ['bk,wk,wp', 'bk,wk,wq', 'bk,wk,wr'].includes(pieces(t.fen).map((c) => c.color + c.type).sort().join()) && !inCheckFromRank2Pawn(t),
  };
  for (const set of SET_IDS) {
    test(`${set}: material, after, key round trip, judge`, () => {
      for (const t of make(set)) {
        expect(shape[set](t)).toBe(true);
        if (t.ask.kind === 'where') {
          const ask = t.ask;
          const a = pieces(t.after).map((c) => c.square + c.color + c.type);
          const f = pieces(t.fen).map((c) => c.square + c.color + c.type).filter((x) => x !== ask.square + ask.piece.color + ask.piece.type);
          expect(a).toEqual(f);
          expect(judge(t, t.ask.square)).toBe(true);
          if (t.ask.square !== 'a1') expect(judge(t, sq('a1'))).toBe(false);
          if (set !== 'kpk-where') expect(t.hint).toEqual([t.ask.square]);
        } else expect(t.after).toBe(t.fen);
        expect(t.toMove).toBe(t.fen.split(' ')[1]);
        expect(taskFromKey(t.key, content)).toEqual(t);
        expect(t.key.startsWith(`${set}|${t.fen}|`)).toBe(true);
      }
    });
  }
  test('kpk-where: the hint frames the asked pawn first, then the square of the pawn', () => {
    const t = taskFromKey('kpk-where|8/8/8/8/k7/8/4P3/4K3 b - - 0 1|e2', content)!;
    expect(t.hint[0]).toBe('e2');
    for (const u of make('kpk-where', 200, 4)) {
      const ask = u.ask as Extract<FlashTask['ask'], { kind: 'where' }>;
      expect(u.hint[0]).toBe(ask.square);
      expect(u.hint.filter((s) => s === ask.square)).toHaveLength(1);
    }
  });
  test('where endgames have Black to move', () => {
    for (const set of ['kqk-where', 'krk-where'] as const) for (const t of make(set)) {
      expect(t.toMove).toBe('b');
      expect(t.ask).toMatchObject({ kind: 'where', piece: { type: 'k', color: 'b' } });
    }
  });
  test('few-pieces asks about a piece with no twin of the same type and colour on the board', () => {
    for (const t of make('few-pieces', 100)) {
      if (t.ask.kind !== 'where') throw new Error('where expected');
      const { type, color } = t.ask.piece;
      expect(pieces(t.fen).filter((c) => c.type === type && c.color === color)).toHaveLength(1);
    }
  });
  test('lesson-positions takes only the given positions and asks about a king', () => {
    for (const t of make('lesson-positions')) {
      expect(content.positions).toContain(t.fen);
      expect(t.ask).toMatchObject({ kind: 'where', piece: { type: 'k' } });
    }
    expect(generateTask('lesson-positions', seeded(1), { positions: [] })).toBeNull();
  });
  test('win-or-draw labels are exact and balanced', () => {
    const tasks = make('win-or-draw', 100);
    for (const t of tasks) {
      const ps = pieces(t.fen);
      const get = (ty: string, co: string) => ps.find((c) => c.type === ty && c.color === co)?.square as Square | undefined;
      const pawn = get('p', 'w');
      const expected = pawn ? kpkResult(get('k', 'w')!, get('k', 'b')!, pawn, t.toMove) : heavyResult(t.fen)?.result;
      expect(t.ask).toEqual({ kind: 'result', answer: expected });
      if (!pawn) expect(t.toMove).toBe('b');
      expect(judge(t, t.ask.kind === 'result' ? t.ask.answer : 'win')).toBe(true);
    }
    const wins = tasks.filter((t) => t.ask.kind === 'result' && t.ask.answer === 'win').length;
    expect(wins).toBeGreaterThanOrEqual(30);
    expect(100 - wins).toBeGreaterThanOrEqual(30);
    expect(tasks.some((t) => !t.fen.includes('P'))).toBe(true);
    expect(tasks.some((t) => t.toMove === 'w')).toBe(true);
  });
  test('twins differ by one step or the side to move, with the other result', () => {
    const withTwin = make('win-or-draw', 100).filter((t) => t.twin);
    expect(withTwin.length).toBeGreaterThan(10);
    for (const t of withTwin) {
      const twin = taskFromKey(t.twin!, content)!;
      expect(twin).not.toBeNull();
      expect(twin.ask).not.toEqual(t.ask);
      const a = pieces(t.fen), b = pieces(twin.fen);
      const moved = a.filter((c) => !b.some((d) => d.square === c.square && d.type === c.type && d.color === c.color));
      if (twin.toMove !== t.toMove) expect(moved).toHaveLength(0);
      else {
        expect(moved).toHaveLength(1);
        const to = b.find((d) => d.type === moved[0]!.type && d.color === moved[0]!.color)!;
        expect(Math.max(Math.abs(to.square.charCodeAt(0) - moved[0]!.square.charCodeAt(0)), Math.abs(to.square.charCodeAt(1) - moved[0]!.square.charCodeAt(1)))).toBe(1);
      }
    }
  });
});

describe('taskFromKey', () => {
  test('rejects bad keys', () => {
    expect(taskFromKey('nope|x|a1', content)).toBeNull();
    expect(taskFromKey('king-alone|bad fen|a1', content)).toBeNull();
    expect(taskFromKey('lesson-positions|4k3/8/8/8/8/8/8/4K3 w - - 0 1|e1', content)).toBeNull();
    expect(taskFromKey('king-alone|4k3/8/8/8/8/8/8/8 w - - 0 1|a1', content)).toBeNull();
  });
});
