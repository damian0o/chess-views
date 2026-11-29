import type { Color, Square } from '../types';
import { squareName, type Board } from './board';
import { attacksFrom } from './attacks';
import { KING_OFFSETS, emptyGrid, onBoard } from './internal';

export type KingBox = { king: Square; color: Color; cells: Square[] };

/**
 * The box of a lone king (its side has only the king, the other side more): every square that king could
 * walk to if the other side stood still, stepping only on empty squares the other side does not attack.
 * Attacks are counted with the lone king lifted off the board, so a line runs on past it. The king's own
 * square is in the box. No lone king, or two, gives null.
 */
export function kingBox(board: Board): KingBox | null {
  const cells = board.flat().filter((c) => c !== null);
  const lone = (['w', 'b'] as const).filter((col) => cells.every((c) => c.color !== col || c.type === 'k'));
  if (lone.length !== 1) return null;
  const color = lone[0]!;
  const king = cells.find((c) => c.color === color && c.type === 'k');
  if (!king) return null;
  const lifted = board.map((row) => row.map((c) => (c === king ? null : c)));
  const wall = emptyGrid(false);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = lifted[r]![c];
    if (!p) continue;
    wall[r]![c] = true;
    for (const [ar, ac] of attacksFrom(lifted, r, c)) wall[ar]![ac] = true;
  }
  const start = { row: 8 - Number(king.square[1]), col: king.square.charCodeAt(0) - 97 };
  const seen = emptyGrid(false);
  seen[start.row]![start.col] = true;
  const queue: [number, number][] = [[start.row, start.col]];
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
  return { king: king.square, color, cells: out };
}
