/**
 * Hints for the lone king's box: which way to push the king (to the nearest edge inside the box), where the
 * attacking king can stand to push it, and how much each move of a picked piece shrinks the box.
 */
import { boardFromFen, kingBox, type Board, type KingBox } from './analysis/index';
import { loadGame, playMove } from './chess/rules';
import type { Fen, Square } from './types';
import type { PieceType } from './analysis/board';

export type Edge = 'n' | 's' | 'e' | 'w';
export type BoxPush = {
  edge: Edge;
  /** The nearest box square on that edge; null when the king is on it already. */
  to: Square | null;
};
export type BoxGain = {
  to: Square; size: number; delta: number; mate?: true; warn?: 'hanging' | 'stalemate';
  /** After the move the lone king can attack the moved piece next move, and nothing defends it. */
  threat?: true;
};

type RC = [number, number];
const rc = (sq: Square): RC => [8 - Number(sq[1]), sq.charCodeAt(0) - 97];
const name = ([r, c]: RC) => `${'abcdefgh'[c]}${8 - r}` as Square;
const kdist = (a: RC, b: RC) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const ON_EDGE: Record<Edge, (p: RC) => boolean> = { n: ([r]) => r === 0, s: ([r]) => r === 7, w: ([, c]) => c === 0, e: ([, c]) => c === 7 };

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
  return { edge: pick.edge, to: pick.d === 0 ? null : name(pick.p) };
}

/** The same position with the side boxing the lone king to move (the hints are about its moves). */
function boxersTurn(fen: Fen, box: KingBox): Fen {
  const parts = fen.split(' ');
  parts[1] = box.color === 'w' ? 'b' : 'w';
  parts[3] = '-';
  return parts.join(' ') as Fen;
}

/**
 * The attacking king's best next steps: its legal moves that neither grow the box (by standing in its own
 * piece's way) nor give stalemate; of those, the ones leaving the smallest box, then the closest to the lone king.
 */
export function kingHelpers(fen: Fen): Square[] {
  const box = kingBox(boardFromFen(fen));
  if (!box || !box.guard || mateMoves(fen).length) return [];   // a mate in one comes first
  const own = boxersTurn(fen, box);
  const lone = rc(box.king);
  const scored = loadGame({ kind: 'fen', fen: own }).legalMoves(own, box.guard.king).flatMap((m) => {
    const after = playMove(own, `${m.from}${m.to}`);
    if (!after || after.status === 'stalemate') return [];
    const size = after.status === 'mate' ? 0 : kingBox(boardFromFen(after.fen))?.cells.length ?? 0;
    if (size > box.cells.length) return [];
    return [{ to: m.to as Square, size, d: kdist(rc(m.to as Square), lone) }];
  });
  const best = scored.reduce((b, x) => Math.min(b, x.size * 10 + x.d), Infinity);
  return scored.filter((x) => x.size * 10 + x.d === best).map((x) => x.to);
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
    const threat = !warn && piece.type !== 'k' && after.status !== 'mate' && threatened(after.fen, m.to as Square);
    return { to: m.to as Square, size, delta: size - before, ...(after.status === 'mate' ? { mate: true as const } : {}), ...(warn ? { warn } : {}), ...(threat ? { threat: true as const } : {}) };
  });
}

/** The moves that mate at once, for the side boxing the lone king; none when the other side is to move. */
export function mateMoves(fen: Fen): { from: Square; to: Square; piece: PieceType }[] {
  const board = boardFromFen(fen);
  const box = kingBox(board);
  if (!box || fen.split(' ')[1] === box.color) return [];
  return loadGame({ kind: 'fen', fen }).legalMoves(fen)
    .filter((m) => playMove(fen, `${m.from}${m.to}${m.promotion ?? ''}`)?.status === 'mate')
    .map((m) => { const [r, c] = rc(m.from as Square); return { from: m.from as Square, to: m.to as Square, piece: board[r]![c]!.type as PieceType }; });
}

export type PlanStep = { n: number; from: Square; to: Square; piece: PieceType };
export type Plan = {
  /** The boxing side's next moves in the engine's line, numbered 1, 2, 3. */
  steps: PlanStep[];
  /** What moves first: the king ('k') or the piece holding the box. */
  first: PieceType | null;
  /** How many king moves the plan starts with. */
  kingRun: number;
  /** The piece holding the box (queen or rook), for the words under the board. */
  holder: PieceType | null;
  /** The line in SAN, Black's replies included, up to the last of the steps. */
  sans: string[];
};

/** The boxing side's next moves (up to `max`) from an engine line in UCI; empty when the other side is to move. */
export function planOf(fen: Fen, pv: readonly string[], max = 3): Plan {
  const board = boardFromFen(fen);
  const box = kingBox(board);
  const holder = box ? (board.flat().find((c) => c && c.color !== box.color && c.type !== 'k')?.type ?? null) : null;
  const empty: Plan = { steps: [], first: null, kingRun: 0, holder, sans: [] };
  if (!box || fen.split(' ')[1] === box.color) return empty;
  const steps: PlanStep[] = [];
  const sans: string[] = [];
  let cur = fen;
  for (let i = 0; i < pv.length && steps.length < max; i++) {
    const uci = pv[i]!;
    const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
    const piece = boardFromFen(cur)[8 - Number(from[1])]?.[from.charCodeAt(0) - 97]?.type;
    const next = playMove(cur, uci);
    if (!next || !piece) break;
    if (i % 2 === 0) steps.push({ n: steps.length + 1, from, to, piece });
    sans.push(next.san);
    cur = next.fen;
  }
  let kingRun = 0;
  while (kingRun < steps.length && steps[kingRun]!.piece === 'k') kingRun++;
  return { steps, first: steps[0]?.piece ?? null, kingRun, holder, sans };
}

/** Whether the lone king (to move in `fen`) can step next to the piece on `sq` while nothing defends it. */
function threatened(fen: Fen, sq: Square): boolean {
  return loadGame({ kind: 'fen', fen }).legalMoves(fen).some((m) => {
    const next = playMove(fen, `${m.from}${m.to}`);
    if (!next || m.to === sq) return false;
    return kingBox(boardFromFen(next.fen))?.hanging.includes(sq) ?? false;
  });
}

/**
 * King steps from the boxing king to the nearest square two steps from the lone king that does not grow the box,
 * keeping off squares next to the lone king and off other pieces. Null when there is no such square or no way.
 */
export function kingStepsToHelp(fen: Fen): number | null {
  const board = boardFromFen(fen);
  const box = kingBox(board);
  if (!box?.guard) return null;
  const lone = rc(box.king), start = rc(box.guard.king);
  const size = box.cells.length;
  const free = ([r, c]: RC) => r >= 0 && r < 8 && c >= 0 && c < 8 && kdist([r, c], lone) > 1 && (!board[r]![c] || (r === start[0] && c === start[1]));
  const goal = ([r, c]: RC) => {
    if (kdist([r, c], lone) !== 2) return false;
    const moved = board.map((row) => row.slice());
    moved[r]![c] = moved[start[0]]![start[1]]!;
    if (r !== start[0] || c !== start[1]) moved[start[0]]![start[1]] = null;
    const b = kingBox(moved);
    return !!b && b.cells.length <= size && b.cells.length > 1;
  };
  const seen = new Set<string>([String(start)]);
  let layer: RC[] = [start];
  for (let d = 0; layer.length && d < 16; d++) {
    if (layer.some(goal)) return d;
    const next: RC[] = [];
    for (const [r, c] of layer) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const n: RC = [r + dr, c + dc];
      if ((dr || dc) && free(n) && !seen.has(String(n))) { seen.add(String(n)); next.push(n); }
    }
    layer = next;
  }
  return null;
}

/** Mate in N for the move just played, from the engine's score of the position after it (the lone king's side to move). */
export function mateIn(score: { cp: number } | { mate: number }): number | null {
  return 'mate' in score && score.mate <= 0 ? -score.mate + 1 : null;
}
