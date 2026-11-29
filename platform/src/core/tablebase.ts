/**
 * Exact distance to mate for king and queen, or king and rook, against a lone king: a small tablebase
 * worked out in the browser (retrograde analysis), once per piece, then kept in memory. Nothing is saved.
 */
import { boardFromFen } from './analysis/index';
import { playMove } from './chess/rules';
import type { Fen } from './types';

export type Heavy = 'q' | 'r';
/** dtm.w[i]: White to move mates in that many White moves; dtm.b[i]: Black to move is mated in that many. -1: no mate (draw, or not a legal position). */
export type Table = { w: Int8Array; b: Int8Array };

const N = 64 * 64 * 64;
const idx = (wk: number, bk: number, x: number) => (wk << 12) | (bk << 6) | x;
const row = (s: number) => s >> 3, col = (s: number) => s & 7;
const kd = (a: number, b: number) => Math.max(Math.abs(row(a) - row(b)), Math.abs(col(a) - col(b)));
const KING: number[][] = Array.from({ length: 64 }, (_, s) => {
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = row(s) + dr, c = col(s) + dc;
    if ((dr || dc) && r >= 0 && r < 8 && c >= 0 && c < 8) out.push(r * 8 + c);
  }
  return out;
});
const DIRS: Record<Heavy, [number, number][]> = {
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  q: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
};

/** Squares the heavy piece on x moves to or attacks; `block` stops a line (and is not included). */
function rays(p: Heavy, x: number, block: (s: number) => boolean, out: number[]): void {
  out.length = 0;
  for (const [dr, dc] of DIRS[p]) {
    let r = row(x) + dr, c = col(x) + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const s = r * 8 + c;
      if (block(s)) break;
      out.push(s);
      r += dr; c += dc;
    }
  }
}

function attacks(p: Heavy, x: number, wk: number, target: number): boolean {
  if (x === target) return false;
  const dr = Math.sign(row(target) - row(x)), dc = Math.sign(col(target) - col(x));
  const straight = row(target) === row(x) || col(target) === col(x);
  const diag = Math.abs(row(target) - row(x)) === Math.abs(col(target) - col(x));
  if (!(straight || (p === 'q' && diag))) return false;
  for (let r = row(x) + dr, c = col(x) + dc; r * 8 + c !== target; r += dr, c += dc) if (r * 8 + c === wk) return false;
  return true;
}

const cache: Partial<Record<Heavy, Table>> = {};

/** The table for one piece, worked out on first use. */
export function table(p: Heavy): Table {
  const hit = cache[p];
  if (hit) return hit;
  const w = new Int8Array(N).fill(-1), b = new Int8Array(N).fill(-1);
  const legal = (wk: number, bk: number, x: number) => wk !== bk && wk !== x && bk !== x && kd(wk, bk) > 1;
  // Black to move: its moves (as indices of White-to-move positions); null when one takes the piece (a draw).
  const blackMoves = (wk: number, bk: number, x: number): number[] | null => {
    const out: number[] = [];
    for (const n of KING[bk]!) {
      if (kd(n, wk) <= 1) continue;
      if (n === x) { if (kd(wk, x) > 1) return null; continue; }
      if (attacks(p, x, wk, n)) continue;
      out.push(idx(wk, n, x));
    }
    return out;
  };
  // Mates: Black to move, in check, with no move.
  for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
    if (!legal(wk, bk, x)) continue;
    const m = blackMoves(wk, bk, x);
    if (m && m.length === 0 && attacks(p, x, wk, bk)) b[idx(wk, bk, x)] = 0;
  }
  const tmp: number[] = [];
  for (let n = 1; n < 64; n++) {
    let changed = false;
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) {
      if (wk === bk || kd(wk, bk) <= 1) continue;
      for (let x = 0; x < 64; x++) {
        const i = idx(wk, bk, x);
        if (w[i] !== -1 || x === wk || x === bk || attacks(p, x, wk, bk)) continue;   // White to move: Black not in check
        let hit = false;
        for (const k of KING[wk]!) if (k !== x && kd(k, bk) > 1 && b[idx(k, bk, x)] === n - 1) { hit = true; break; }
        if (!hit) {
          rays(p, x, (s) => s === wk || s === bk, tmp);
          for (const s of tmp) if (b[idx(wk, bk, s)] === n - 1) { hit = true; break; }
        }
        if (hit) { w[i] = n; changed = true; }
      }
    }
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) {
      if (wk === bk || kd(wk, bk) <= 1) continue;
      for (let x = 0; x < 64; x++) {
        const i = idx(wk, bk, x);
        if (b[i] !== -1 || x === wk || x === bk) continue;
        const m = blackMoves(wk, bk, x);
        if (!m || m.length === 0) continue;
        let worst = 0, all = true;
        for (const j of m) { const v = w[j]!; if (v === -1) { all = false; break; } if (v > worst) worst = v; }
        if (all) { b[i] = worst; changed = true; }
      }
    }
    if (!changed) break;
  }
  return (cache[p] = { w, b });
}

/**
 * Mate in N (moves of the side with the piece) for a position with king and queen, or king and rook, against
 * a lone king; null for any other material, a draw, or an illegal position.
 */
export function mateDistance(fen: Fen): number | null {
  const board = boardFromFen(fen);
  const pieces = board.flatMap((r, ri) => r.map((c, ci) => (c ? { ...c, s: ri * 8 + ci } : null))).filter((c) => c !== null);
  if (pieces.length !== 3) return null;
  const heavy = pieces.find((c) => c.type === 'q' || c.type === 'r');
  if (!heavy) return null;
  const strong = heavy.color;
  const wk = pieces.find((c) => c.type === 'k' && c.color === strong)?.s;
  const bk = pieces.find((c) => c.type === 'k' && c.color !== strong)?.s;
  if (wk === undefined || bk === undefined) return null;
  // The table is from the side with the piece; a black piece is the same by symmetry (turn the board over).
  const flip = (s: number) => (strong === 'w' ? s : (7 - row(s)) * 8 + col(s));
  const t = table(heavy.type as Heavy);
  const i = idx(flip(wk), flip(bk), flip(heavy.s));
  const strongToMove = (fen.split(' ')[1] ?? 'w') === strong;
  const v = strongToMove ? t.w[i]! : t.b[i]!;
  return v < 0 ? null : v;
}

/** The piece a king-and-piece against king position is about, or null for any other material. */
export function heavyOf(fen: Fen): Heavy | null {
  const placement = fen.split(' ')[0] ?? '';
  const letters = placement.replace(/[^a-zA-Z]/g, '');
  if (letters.length !== 3) return null;
  const q = /q/i.test(letters), r = /r/i.test(letters);
  return q && !r ? 'q' : r && !q ? 'r' : null;
}

/** Mate in N counting the move just made (UCI) from `fen`: 1 when it mates; null for no mate or other material. */
export function tablesMateAfter(fen: Fen, uci: string): number | null {
  const after = playMove(fen, uci);
  if (!after) return null;
  if (after.status === 'mate') return 1;
  const left = mateDistance(after.fen);
  return left === null ? null : left + 1;
}
