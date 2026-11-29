import { describe, expect, test } from 'vitest';
import { kpkResult, pawnSquare } from '@core/flash/kpk';
import { playMove } from '@core/chess/rules';
import type { Fen, Square } from '@core/types';

const sq = (s: string) => s as Square;
const r = (wk: string, bk: string, p: string, toMove: 'w' | 'b') => kpkResult(sq(wk), sq(bk), sq(p), toMove);

describe('kpkResult', () => {
  test('the table is built in under 1 s', () => {
    const t0 = performance.now();
    r('e6', 'e8', 'e5', 'w');
    expect(performance.now() - t0).toBeLessThan(1000);
  });
  test('king on the sixth in front of the pawn wins with either side to move', () => {
    expect(r('e6', 'e8', 'e5', 'w')).toBe('win');
    expect(r('e6', 'e8', 'e5', 'b')).toBe('win');
  });
  test('the corner draws against a rook pawn', () => {
    expect(r('h6', 'h8', 'h5', 'w')).toBe('draw');
    expect(r('h6', 'h8', 'h5', 'b')).toBe('draw');
  });
  test('opposition: king in front on the fifth wins only with Black to move', () => {
    expect(r('e5', 'e7', 'e4', 'b')).toBe('win');
    expect(r('e5', 'e7', 'e4', 'w')).toBe('draw');
  });
  test('the rule of the square', () => {
    expect(r('h1', 'e5', 'a5', 'w')).toBe('win');
    expect(r('h1', 'e5', 'a5', 'b')).toBe('draw');
  });
  test('illegal positions are null', () => {
    expect(r('e4', 'e5', 'a2', 'w')).toBeNull();          // kings adjacent
    expect(r('e4', 'e6', 'a1', 'w')).toBeNull();          // pawn on rank 1
    expect(r('e4', 'e6', 'a8', 'b')).toBeNull();          // pawn on rank 8
    expect(r('e4', 'e4', 'a2', 'w')).toBeNull();          // two pieces on one square
    expect(r('e4', 'e6', 'e4', 'w')).toBeNull();
    expect(r('e4', 'e6', 'e6', 'b')).toBeNull();
    expect(r('e1', 'd3', 'e2', 'b')).not.toBeNull();      // Black in check, Black to move: legal
    expect(r('d1', 'e3', 'd2', 'w')).toBeNull();          // Black in check with White to move
  });
});

describe('pawnSquare', () => {
  const names = (files: string, from: number, to: number) =>
    [...files].flatMap((f) => Array.from({ length: to - from + 1 }, (_, i) => `${f}${from + i}`)).sort();
  test('Black to move: the square starts at the pawn', () => {
    expect([...pawnSquare(sq('a5'), 'b', sq('e5'))].sort()).toEqual(names('abcd', 5, 8));
  });
  test('White to move: the pawn steps first', () => {
    expect([...pawnSquare(sq('a5'), 'w', sq('e5'))].sort()).toEqual(names('abc', 6, 8));
  });
  test('a pawn on rank 2 counts as rank 3', () => {
    expect([...pawnSquare(sq('a2'), 'b', sq('h8'))].sort()).toEqual([...pawnSquare(sq('a3'), 'b', sq('h8'))].sort());
    expect([...pawnSquare(sq('a2'), 'w', sq('h8'))].sort()).toEqual([...pawnSquare(sq('a3'), 'w', sq('h8'))].sort());
  });
  test('the square runs toward the black king', () => {
    expect([...pawnSquare(sq('d5'), 'b', sq('a7'))].sort()).toEqual(names('abcd', 5, 8));
    expect([...pawnSquare(sq('d5'), 'b', sq('h7'))].sort()).toEqual(names('defg', 5, 8));
  });
  test("a king on the pawn's file: toward the centre; the square stays on the board", () => {
    expect([...pawnSquare(sq('h5'), 'b', sq('h8'))].sort()).toEqual(names('efgh', 5, 8));
    expect([...pawnSquare(sq('a5'), 'b', sq('a8'))].sort()).toEqual(names('abcd', 5, 8));
    expect(pawnSquare(sq('d2'), 'b', sq('h8'))).toHaveLength(30);   // d3–h8, clipped at the h-file
    expect(pawnSquare(sq('b3'), 'b', sq('a8'))).toHaveLength(12);   // a3–b8, clipped at the a-file
  });
});

// mulberry32: a small seeded RNG for reproducible random positions.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FILES = 'abcdefgh';
const name = (i: number) => sq(`${FILES[i % 8]}${Math.floor(i / 8) + 1}`);
const idx = (s: string) => FILES.indexOf(s[0]!) + 8 * (Number(s[1]) - 1);
const fenOf = (wk: string, bk: string, p: string, toMove: 'w' | 'b', piece = 'P') => {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = ''; let empty = 0;
    for (let file = 0; file < 8; file++) {
      const i = file + 8 * rank;
      const c = i === idx(wk) ? 'K' : i === idx(bk) ? 'k' : i === idx(p) ? piece : '';
      if (c) { if (empty) row += empty; empty = 0; row += c; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} ${toMove} - - 0 1` as Fen;
};
const around = (s: string) => {
  const f = idx(s) % 8, rk = Math.floor(idx(s) / 8), out: string[] = [];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if ((df || dr) && f + df >= 0 && f + df < 8 && rk + dr >= 0 && rk + dr < 8) out.push(name(f + df + 8 * (rk + dr)));
  }
  return out;
};

/** Black to move after a promotion to `piece` on `to`: a win unless Black is stalemated or takes the piece. */
function promotionWins(fen: Fen, status: string, bk: string, to: string) {
  if (status === 'mate') return true;
  if (status === 'stalemate') return false;
  return playMove(fen, `${bk}${to}`) === null;
}

/** White's best result over its legal moves, by chess.js move legality and the table for what follows. */
function whiteBest(wk: string, bk: string, p: string): 'win' | 'draw' {
  const fen = fenOf(wk, bk, p, 'w');
  for (const to of around(wk)) {
    if (playMove(fen, `${wk}${to}`) && r(to, bk, p, 'b') === 'win') return 'win';
  }
  const pi = idx(p);
  const pushes = [pi + 8, ...(pi < 16 ? [pi + 16] : [])].map(name);
  for (const to of pushes) {
    if (Number(to[1]) === 8) {
      for (const piece of ['q', 'r']) {
        const res = playMove(fen, `${p}${to}${piece}`);
        if (res && promotionWins(res.fen, res.status, bk, to)) return 'win';
      }
    } else if (playMove(fen, `${p}${to}`) && r(wk, bk, to, 'b') === 'win') return 'win';
  }
  return 'draw';
}

/** Black's best result (from White's side) over its legal moves. */
function blackBest(wk: string, bk: string, p: string): 'win' | 'draw' {
  const fen = fenOf(wk, bk, p, 'b');
  let moves = 0;
  for (const to of around(bk)) {
    const res = playMove(fen, `${bk}${to}`);
    if (!res) continue;
    moves++;
    if (to === p) return 'draw';                           // took the pawn
    if (r(wk, to, p, 'w') !== 'win') return 'draw';
  }
  return moves > 0 ? 'win' : 'draw';                       // no moves: stalemate (K+P cannot mate)
}

test('the table is consistent with the rules of chess for 200 random positions', () => {
  const rand = mulberry32(20261129);
  const pick = (n: number) => Math.floor(rand() * n);
  let checked = 0, wins = 0, draws = 0;
  while (checked < 200) {
    const wk = name(pick(64)), bk = name(pick(64)), p = name(8 + pick(48));
    const toMove = rand() < 0.5 ? 'w' : 'b';
    const res = r(wk, bk, p, toMove);
    const [w, b, q] = [idx(wk), idx(bk), idx(p)];
    const legal = w !== b && w !== q && b !== q && kingsApart(w, b) && !(toMove === 'w' && pawnChecks(q, b));
    expect(res !== null).toBe(legal);
    if (res === null) continue;
    checked++;
    if (res === 'win') wins++; else draws++;
    expect(toMove === 'w' ? whiteBest(wk, bk, p) : blackBest(wk, bk, p)).toBe(res);
  }
  expect(wins).toBeGreaterThan(20);
  expect(draws).toBeGreaterThan(20);
});

const kingsApart = (a: number, b: number) => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3))) > 1;
const pawnChecks = (p: number, k: number) => (k >> 3) === (p >> 3) + 1 && Math.abs((k % 8) - (p % 8)) === 1;
