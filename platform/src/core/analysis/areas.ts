import type { Color } from '../types';
import type { Board } from './board';
import { attacksFrom } from './attacks';
import { emptyGrid, onBoard } from './internal';

export type Areas = {
  /** owner[row][col]: the side that gets there in fewer moves; null when both take as many (contested). */
  owner: (Color | null)[][];
  counts: { w: number; b: number; none: number };
};

const FAR = 99;

/** Moves for every square one piece can reach from (r, c), the rest of the board standing still. */
function reach(board: Board, r0: number, c0: number): number[][] {
  const piece = board[r0]![c0]!;
  const dist = emptyGrid(FAR);
  dist[r0]![c0] = 0;
  let layer: [number, number][] = [[r0, c0]];
  for (let d = 1; layer.length && d < 16; d++) {
    const next: [number, number][] = [];
    for (const [r, c] of layer) {
      // The piece alone on (r, c): it left its first square.
      const b = board.map((row) => row.slice());
      b[r0]![c0] = null;
      b[r]![c] = piece;
      const targets: [number, number][] = [];
      if (piece.type === 'p') {
        const dr = piece.color === 'w' ? -1 : 1, start = piece.color === 'w' ? 6 : 1;
        if (onBoard(r + dr, c) && !b[r + dr]![c]) {
          targets.push([r + dr, c]);
          if (r === start && !b[r + 2 * dr]![c]) targets.push([r + 2 * dr, c]);
        }
        for (const dc of [-1, 1]) if (onBoard(r + dr, c + dc)) targets.push([r + dr, c + dc]);
      } else {
        targets.push(...attacksFrom(b, r, c));
      }
      for (const [tr, tc] of targets) {
        const there = b[tr]![tc];
        if (there && there.color === piece.color) continue;   // its own piece is in the way
        if (dist[tr]![tc]! <= d) continue;
        dist[tr]![tc] = d;
        // A capture, or a pawn's diagonal: it can get there, but not on through.
        const goesOn = !there && !(piece.type === 'p' && tc !== c);
        if (goesOn) next.push([tr, tc]);
      }
    }
    layer = next;
  }
  return dist;
}

/** Areas, as in go: every square goes to the side whose piece gets there first; a piece's own square is its side's. */
export function areas(board: Board): Areas {
  const best: Record<Color, number[][]> = { w: emptyGrid(FAR), b: emptyGrid(FAR) };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r]![c];
    if (!p) continue;
    const d = reach(board, r, c);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) best[p.color][i]![j] = Math.min(best[p.color][i]![j]!, d[i]![j]!);
  }
  const owner = emptyGrid<Color | null>(null);
  const counts = { w: 0, b: 0, none: 0 };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r]![c];
    const w = best.w[r]![c]!, b = best.b[r]![c]!;
    const o: Color | null = p ? p.color : w < b ? 'w' : b < w ? 'b' : null;
    owner[r]![c] = o;
    if (o) counts[o]++; else counts.none++;
  }
  return { owner, counts };
}
