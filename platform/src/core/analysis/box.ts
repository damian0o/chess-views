import type { Color, Square } from '../types';
import { squareName, type Board } from './board';
import { attacksFrom } from './attacks';
import { BISHOP_DIRS, KING_OFFSETS, ROOK_DIRS, emptyGrid, onBoard } from './internal';

/** One direction of an attacker's line that walls the box: from the piece up to `to` (the first occupied square or the edge). */
export type BoxLine = { from: Square; to: Square; /** `to` holds a piece (else the line runs to the edge). */ blocked: boolean; hole?: { to: Square } };
export type KingBox = {
  king: Square; color: Color; cells: Square[];
  /** Box squares the king reaches only through holes (lines blocked by their own side's pieces) and that lead past the line. */
  escape: Square[];
  /** Box squares the king reaches only through a hole in a line along the board's edge: a gap in the wall with nothing
   * behind it, a pocket, not a way out. */
  gap: Square[];
  lines: BoxLine[];
  /** The attacking king and the squares around it: a wall too. */
  guard: { king: Square; cells: Square[] } | null;
  /** Squares next to both kings, where neither king may step. */
  noMansLand: Square[];
  /** Attacking pieces next to the lone king that nothing defends: it can take them. */
  hanging: Square[];
  /** The wall: squares just outside the box (a king step from it) that shut the king in, whoever guards them. */
  wall: Square[];
};

/**
 * The box of a lone king (its side has only the king, the other side more): every square that king could
 * walk to if the other side stood still, stepping only on empty squares the other side does not attack.
 * Attacks are counted with the lone king lifted off the board, so a line runs on past it. The king's own
 * square is in the box. No lone king, or two, gives null.
 */
type RC = [number, number];
const rc = (sq: Square): RC => [8 - Number(sq[1]), sq.charCodeAt(0) - 97];
const near = (a: RC, b: RC) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1;

/** The squares a king can walk to from `from`, stepping only on squares that are not walls. */
function walk(from: RC, wall: boolean[][]): Square[] {
  const seen = emptyGrid(false);
  seen[from[0]]![from[1]] = true;
  const queue: RC[] = [from];
  const out: Square[] = [];
  while (queue.length) {
    const [r, c] = queue.shift()!;
    out.push(squareName(r, c));
    for (const [dr, dc] of KING_OFFSETS) {
      const nr = r + dr, nc = c + dc;
      if (!onBoard(nr, nc) || seen[nr]![nc] || wall[nr]![nc]) continue;
      seen[nr]![nc] = true;
      queue.push([nr, nc]);
    }
  }
  return out;
}

/** Walls: every piece's square and the squares it attacks. `solo` sees each piece alone on the board. */
function walls(board: Board, color: Color, solo: boolean): boolean[][] {
  const wall = emptyGrid(false);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r]![c];
    if (!p || p.color !== color) continue;
    const view = solo ? board.map((row, ri) => row.map((x, ci) => (ri === r && ci === c ? x : x && x.color !== color ? x : null))) : board;
    wall[r]![c] = true;
    for (const [ar, ac] of attacksFrom(view, r, c)) wall[ar]![ac] = true;
  }
  return wall;
}

/**
 * The box of a lone king (its side has only the king, the other side more): every square that king could
 * walk to if the other side stood still, stepping only on empty squares the other side does not attack.
 * Attacks are counted with the lone king lifted off the board, so a line runs on past it. The king's own
 * square is in the box. No lone king, or two, gives null.
 * Also what walls it: the attacker's lines (with the holes its own pieces make in them), its king, and the
 * escape route, the box squares the king could not reach if the lines saw through their own pieces.
 */
export function kingBox(board: Board): KingBox | null {
  const cells = board.flat().filter((c) => c !== null);
  const lone = (['w', 'b'] as const).filter((col) => cells.every((c) => c.color !== col || c.type === 'k'));
  if (lone.length !== 1) return null;
  const color = lone[0]!;
  const them: Color = color === 'w' ? 'b' : 'w';
  const king = cells.find((c) => c.color === color && c.type === 'k');
  if (!king) return null;
  const lifted = board.map((row) => row.map((c) => (c === king ? null : c)));
  const start = rc(king.square);
  const out = walk(start, walls(lifted, them, false));
  const ideal = new Set(walk(start, walls(lifted, them, true)));
  const escape = out.filter((sq) => !ideal.has(sq));
  const escapes = new Set<string>(escape);

  const lines: BoxLine[] = [];
  const edgeHoles = new Set<string>();
  const touches = (r: number, c: number) => out.some((sq) => near(rc(sq), [r, c]));
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = lifted[r]![c];
    if (!p || p.color !== them || !'qrb'.includes(p.type)) continue;
    const dirs = p.type === 'q' ? [...BISHOP_DIRS, ...ROOK_DIRS] : p.type === 'r' ? ROOK_DIRS : BISHOP_DIRS;
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc, last: RC | null = null, border = false;
      while (onBoard(nr, nc)) {
        last = [nr, nc];
        if (touches(nr, nc)) border = true;
        if (lifted[nr]![nc]) break;
        nr += dr; nc += dc;
      }
      if (!last) continue;
      const blocker = lifted[last[0]]![last[1]];
      let hole: { to: Square } | undefined;
      if (blocker && blocker.color === them) {
        // On past every piece of its own side (the other side has only the lifted king), as the ideal box sees it.
        let hr = last[0] + dr, hc = last[1] + dc, end: RC | null = null, opens = false;
        while (onBoard(hr, hc)) {
          end = [hr, hc];
          if (escapes.has(squareName(hr, hc))) opens = true;
          hr += dr; hc += dc;
        }
        if (end && opens) hole = { to: squareName(end[0], end[1]) };
      }
      // A hole running along the board's edge (a rank or file line on the rim) has nothing behind it.
      if (hole && ((dr === 0 && (r === 0 || r === 7)) || (dc === 0 && (c === 0 || c === 7)))) {
        let hr = last[0] + dr, hc = last[1] + dc;
        while (onBoard(hr, hc)) { edgeHoles.add(squareName(hr, hc)); hr += dr; hc += dc; }
      }
      if (border || hole) lines.push({ from: squareName(r, c), to: squareName(last[0], last[1]), blocked: !!blocker, ...(hole ? { hole } : {}) });
    }
  }

  const theirKing = cells.find((c) => c.color === them && c.type === 'k');
  const around = (k: RC) => KING_OFFSETS.map(([dr, dc]) => [k[0] + dr, k[1] + dc] as RC).filter(([a, b]) => onBoard(a, b));
  const guard = theirKing ? { king: theirKing.square, cells: around(rc(theirKing.square)).map(([a, b]) => squareName(a, b)).sort() } : null;
  const noMansLand = theirKing ? around(start).filter((x) => near(x, rc(theirKing.square)) && !lifted[x[0]]![x[1]]).map(([a, b]) => squareName(a, b)) : [];

  const hanging: Square[] = [];
  for (const [r, c] of around(start)) {
    const p = lifted[r]![c];
    if (!p || p.color !== them || p.type === 'k') continue;
    const others = lifted.map((row, ri) => row.map((x, ci) => (ri === r && ci === c ? null : x)));
    const defended = others.some((row, ri) => row.some((x, ci) => x?.color === them && attacksFrom(others, ri, ci).some(([a, b]) => a === r && b === c)));
    if (!defended) hanging.push(squareName(r, c));
  }
  const wallSquares: Square[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const sq = squareName(r, c);
    if (!escapes.has(sq) && !out.includes(sq) && touches(r, c)) wallSquares.push(sq);
  }
  // Through a hole in the middle of the board the king gets past the line; a hole along the edge only opens a pocket.
  return { king: king.square, color, cells: out, escape: escape.filter((sq) => !edgeHoles.has(sq)), gap: escape.filter((sq) => edgeHoles.has(sq)), lines, guard, noMansLand, hanging, wall: wallSquares };
}
