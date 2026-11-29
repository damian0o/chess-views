/**
 * Hints for the lone king's box: which way to push the king (to the nearest edge inside the box), where the
 * attacking king can stand to push it, and how much each move of a picked piece shrinks the box.
 */
import { boardFromFen, kingBox, type Board, type KingBox } from './analysis/index';
import { loadGame, playMove } from './chess/rules';
import type { Fen, Square } from './types';

export type Edge = 'n' | 's' | 'e' | 'w';
export type BoxPush = {
  edge: Edge;
  /** The nearest box square on that edge; null when the king is on it already. */
  to: Square | null;
  /**
   * Where the attacking king helps push: the three squares two steps behind the lone king (facing it, and one
   * to each side), leaving out squares off the board or taken by a piece other than that king.
   */
  helpers: Square[];
};
export type BoxGain = { to: Square; size: number; delta: number; mate?: true; warn?: 'hanging' | 'stalemate' };

type RC = [number, number];
const rc = (sq: Square): RC => [8 - Number(sq[1]), sq.charCodeAt(0) - 97];
const name = ([r, c]: RC) => `${'abcdefgh'[c]}${8 - r}` as Square;
const kdist = (a: RC, b: RC) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const ON_EDGE: Record<Edge, (p: RC) => boolean> = { n: ([r]) => r === 0, s: ([r]) => r === 7, w: ([, c]) => c === 0, e: ([, c]) => c === 7 };
const STEP: Record<Edge, RC> = { n: [-1, 0], s: [1, 0], w: [0, -1], e: [0, 1] };

/** Null when the box touches no edge of the board. */
export function boxPush(board: Board, box: KingBox): BoxPush | null {
  const king = rc(box.king);
  // Steps from the king to every box square, walking inside the box.
  const inBox = new Set<string>(box.cells);
  const dist = new Map<string, number>([[box.king, 0]]);
  const queue: RC[] = [king];
  while (queue.length) {
    const p = queue.shift()!;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const n: RC = [p[0] + dr, p[1] + dc];
      const sq = name(n);
      if ((dr || dc) && n[0] >= 0 && n[0] < 8 && n[1] >= 0 && n[1] < 8 && inBox.has(sq) && !dist.has(sq)) { dist.set(sq, dist.get(name(p))! + 1); queue.push(n); }
    }
  }
  const them = box.color === 'w' ? 'b' : 'w';
  let other: RC | null = null;
  board.forEach((row, r) => row.forEach((c, col) => { if (c?.type === 'k' && c.color === them) other = [r, col]; }));
  const away = (p: RC) => (other ? kdist(p, other) : 0);
  // For each edge, its nearest box square: fewest steps, then in a straight line from the king, then far from the other king.
  const best = (['n', 's', 'e', 'w'] as const).map((edge) => {
    const cands = box.cells.map(rc).filter(ON_EDGE[edge]).map((p) => ({ p, d: dist.get(name(p))!, straight: p[0] === king[0] || p[1] === king[1] }));
    cands.sort((a, b) => a.d - b.d || Number(b.straight) - Number(a.straight) || away(b.p) - away(a.p));
    return cands[0] ? { edge, ...cands[0] } : null;
  }).filter((x) => x !== null);
  best.sort((a, b) => a.d - b.d || away(b.p) - away(a.p));
  const pick = best[0];
  if (!pick) return null;
  const [sr, sc] = STEP[pick.edge];
  const base: RC = [king[0] - 2 * sr, king[1] - 2 * sc];
  const helpers = [-1, 0, 1]
    .map((k): RC => (sr !== 0 ? [base[0], base[1] + k] : [base[0] + k, base[1]]))
    .filter(([r, c]) => r >= 0 && r < 8 && c >= 0 && c < 8 && (!board[r]![c] || (board[r]![c]!.type === 'k' && board[r]![c]!.color === them)))
    .map(name);
  return { edge: pick.edge, to: pick.d === 0 ? null : name(pick.p), helpers };
}

/** The box after each legal move of the piece on `from` (a piece of the side boxing a lone king). */
export function boxGains(fen: Fen, from: Square): BoxGain[] {
  const board = boardFromFen(fen);
  const box = kingBox(board);
  const [r, c] = rc(from);
  const piece = board[r]![c];
  if (!box || !piece || piece.color === box.color) return [];
  const before = box.cells.length;
  return loadGame({ kind: 'fen', fen }).legalMoves(fen, from).map((m) => {
    const after = playMove(fen, `${m.from}${m.to}${m.promotion ?? ''}`)!;
    const next = kingBox(boardFromFen(after.fen));
    const size = after.status === 'mate' ? 0 : next?.cells.length ?? 0;
    const warn = after.status === 'stalemate' ? 'stalemate' as const : next?.hanging.includes(m.to as Square) ? 'hanging' as const : undefined;
    return { to: m.to as Square, size, delta: size - before, ...(after.status === 'mate' ? { mate: true as const } : {}), ...(warn ? { warn } : {}) };
  });
}
