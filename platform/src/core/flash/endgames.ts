/** Exact result of K+Q v K and K+R v K with Black to move: a draw only by stalemate or by taking the undefended piece. */
import { boardFromFen, validatePlacement } from '../analysis/board';
import type { Fen, Square } from '../types';

const fileOf = (s: number) => s & 7;
const rankOf = (s: number) => s >> 3;
const dist = (a: number, b: number) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
const name = (i: number) => `${String.fromCharCode(97 + fileOf(i))}${rankOf(i) + 1}` as Square;

const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const QUEEN_DIRS = [...ROOK_DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Does a slider on `from` reach `to`, with only `block` in the way? */
function slides(from: number, to: number, block: number, dirs: readonly (readonly [number, number])[]): boolean {
  for (const [df, dr] of dirs) {
    let f = fileOf(from) + df, r = rankOf(from) + dr;
    while (f >= 0 && f < 8 && r >= 0 && r < 8) {
      const s = f + 8 * r;
      if (s === to) return true;
      if (s === block) break;
      f += df; r += dr;
    }
  }
  return false;
}

export function heavyResult(fen: Fen): { result: 'win' | 'draw'; mark: Square[] } | null {
  const fields = fen.trim().split(/\s+/);
  if (fields[1] !== 'b' || validatePlacement(fields[0] ?? '') !== null) return null;
  let wk = -1, bk = -1, piece = -1, kind = '';
  let count = 0;
  for (const row of boardFromFen(fen)) for (const c of row) {
    if (!c) continue;
    count++;
    const i = (c.square.charCodeAt(0) - 97) + 8 * (c.square.charCodeAt(1) - 49);
    if (c.type === 'k') { if (c.color === 'w') wk = i; else bk = i; }
    else if (c.color === 'w' && (c.type === 'q' || c.type === 'r') && piece < 0) { piece = i; kind = c.type; }
    else return null;
  }
  if (count !== 3 || wk < 0 || bk < 0 || piece < 0 || dist(wk, bk) <= 1) return null;
  const dirs = kind === 'q' ? QUEEN_DIRS : ROOK_DIRS;
  let hasMove = false;
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    const f = fileOf(bk) + df, r = rankOf(bk) + dr;
    if ((!df && !dr) || f < 0 || f > 7 || r < 0 || r > 7) continue;
    const to = f + 8 * r;
    if (to === wk || dist(to, wk) <= 1) continue;
    if (to === piece) return { result: 'draw', mark: [name(piece)] };   // takes the undefended piece
    if (!slides(piece, to, wk, dirs)) hasMove = true;                    // the black king no longer blocks its own line
  }
  if (hasMove) return { result: 'win', mark: [] };
  return slides(piece, bk, wk, dirs) ? { result: 'win', mark: [] } : { result: 'draw', mark: [name(bk)] };
}
