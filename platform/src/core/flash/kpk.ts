/**
 * King and pawn against king: the exact result for every position, by retrograde analysis
 * (after Stockfish's KPK bitbase). The pawn is always White's. Built once, on first use.
 */
import type { Square } from '../types';

const UNKNOWN = 0, DRAW = 1, WIN = 2, INVALID = 3;
const W = 0, B = 1;

const fileOf = (s: number) => s & 7;
const rankOf = (s: number) => s >> 3;
const dist = (a: number, b: number) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));

/** King steps from each square. */
const KING = Array.from({ length: 64 }, (_, s) => {
  const out: number[] = [];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    const f = fileOf(s) + df, r = rankOf(s) + dr;
    if ((df || dr) && f >= 0 && f < 8 && r >= 0 && r < 8) out.push(f + 8 * r);
  }
  return out;
});

/** Does the white pawn on p attack square s? */
const pawnAttacks = (p: number, s: number) => rankOf(s) === rankOf(p) + 1 && Math.abs(fileOf(s) - fileOf(p)) === 1;

/** Pawn on squares 8..55 (ranks 2–7). */
const index = (side: number, wk: number, bk: number, p: number) => (((side * 48 + (p - 8)) * 64 + wk) * 64 + bk);

/** Is a square on the line from `from` in step (df, dr) up to `to`, not blocked by `block`, reached? */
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
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const QUEEN_DIRS = [...ROOK_DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/**
 * White has just promoted on `q` (queen or rook), Black to move. A win unless Black takes the
 * undefended piece or is stalemated (K+Q or K+R v K wins from any other such position).
 */
function promotionWins(wk: number, bk: number, q: number, dirs: readonly (readonly [number, number])[]): boolean {
  let hasMove = false;
  for (const to of KING[bk]!) {
    if (to === wk || dist(to, wk) <= 1) continue;
    if (to === q) return false;                                       // takes the undefended piece
    if (slides(q, to, wk, dirs)) continue;                            // the piece guards it (the king may block)
    hasMove = true;
  }
  return hasMove || slides(q, bk, wk, dirs);                          // no moves: mate wins, stalemate draws
}

function classifyInitial(side: number, wk: number, bk: number, p: number): number {
  if (wk === bk || wk === p || bk === p || dist(wk, bk) <= 1) return INVALID;
  if (side === W && pawnAttacks(p, bk)) return INVALID;
  if (side === W && rankOf(p) === 6) {
    const q = p + 8;
    if (q !== wk && q !== bk && (promotionWins(wk, bk, q, QUEEN_DIRS) || promotionWins(wk, bk, q, ROOK_DIRS))) return WIN;
  }
  if (side === B) {
    let hasMove = false;
    for (const to of KING[bk]!) {
      if (dist(to, wk) <= 1 || pawnAttacks(p, to)) continue;
      if (to === p) return DRAW;                                      // takes the undefended pawn
      hasMove = true;
    }
    if (!hasMove) return pawnAttacks(p, bk) ? WIN : DRAW;             // mate (never in practice) or stalemate
  }
  return UNKNOWN;
}

function classify(table: Uint8Array, side: number, wk: number, bk: number, p: number): number {
  if (side === W) {
    let allDraw = true;
    const take = (v: number) => { if (v === WIN) return true; if (v !== DRAW) allDraw = false; return false; };
    for (const to of KING[wk]!) {
      if (to === p || dist(to, bk) <= 1) continue;
      if (take(table[index(B, to, bk, p)]!)) return WIN;
    }
    const one = p + 8;
    if (one !== wk && one !== bk) {
      if (rankOf(one) === 7) { /* promotion: a win was found in classifyInitial if there is one */ }
      else {
        if (take(table[index(B, wk, bk, one)]!)) return WIN;
        const two = p + 16;
        if (rankOf(p) === 1 && two !== wk && two !== bk && take(table[index(B, wk, bk, two)]!)) return WIN;
      }
    }
    return allDraw ? DRAW : UNKNOWN;
  }
  let allWin = true;
  for (const to of KING[bk]!) {
    if (dist(to, wk) <= 1 || pawnAttacks(p, to)) continue;
    const v = table[index(W, wk, to, p)]!;
    if (v === DRAW) return DRAW;
    if (v !== WIN) allWin = false;
  }
  return allWin ? WIN : UNKNOWN;
}

let TABLE: Uint8Array | null = null;

function build(): Uint8Array {
  const table = new Uint8Array(2 * 48 * 64 * 64);
  for (let side = 0; side < 2; side++) for (let p = 8; p < 56; p++) for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) {
    table[index(side, wk, bk, p)] = classifyInitial(side, wk, bk, p);
  }
  for (let changed = true; changed;) {
    changed = false;
    for (let side = 0; side < 2; side++) for (let p = 8; p < 56; p++) for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) {
      const i = index(side, wk, bk, p);
      if (table[i] !== UNKNOWN) continue;
      const v = classify(table, side, wk, bk, p);
      if (v !== UNKNOWN) { table[i] = v; changed = true; }
    }
  }
  for (let i = 0; i < table.length; i++) if (table[i] === UNKNOWN) table[i] = DRAW;   // no forced win: a draw
  return table;
}

const sqIndex = (s: Square) => (s.charCodeAt(0) - 97) + 8 * (s.charCodeAt(1) - 49);
const sqName = (i: number) => `${String.fromCharCode(97 + fileOf(i))}${rankOf(i) + 1}` as Square;

/** Win or draw for White (the pawn is always White's) with best play; null when the position is not legal. */
export function kpkResult(wk: Square, bk: Square, pawn: Square, toMove: 'w' | 'b'): 'win' | 'draw' | null {
  const p = sqIndex(pawn);
  if (p < 8 || p >= 56) return null;
  TABLE ??= build();
  const v = TABLE[index(toMove === 'w' ? W : B, sqIndex(wk), sqIndex(bk), p)];
  return v === WIN ? 'win' : v === DRAW ? 'draw' : null;
}

/**
 * The squares of the "square of the pawn", for the hint: from the pawn's rank (a pawn on rank 2
 * counts as rank 3; with White to move the pawn steps first) up to the eighth rank, and as many files
 * wide, toward the black king's side of the pawn (toward the centre when the king is on the pawn's file),
 * clipped at the board's edge: the hint shows whether the king is inside the square.
 */
export function pawnSquare(pawn: Square, toMove: 'w' | 'b', bk: Square): Square[] {
  const p = sqIndex(pawn), k = sqIndex(bk);
  const from = Math.max(rankOf(p), 2) + (toMove === 'w' ? 1 : 0);
  const size = 8 - from;
  const step = fileOf(k) !== fileOf(p) ? Math.sign(fileOf(k) - fileOf(p)) : fileOf(p) < 4 ? 1 : -1;
  const out: Square[] = [];
  for (let k = 0; k < size; k++) {
    const f = fileOf(p) + step * k;
    if (f < 0 || f > 7) break;
    for (let r = from; r < 8; r++) out.push(sqName(f + 8 * r));
  }
  return out;
}
