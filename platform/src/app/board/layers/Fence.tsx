import { squareIndex } from '@core/analysis';
import type { Square } from '@core/types';

/**
 * The box's fence: a thick line on every side of a box square that borders a square outside the box or
 * the board's edge. Drawn in board units (0..8), turned with the board.
 */
export function Fence({ cells, flip }: { cells: readonly Square[]; flip: boolean }) {
  const inBox = new Set(cells.map((sq) => { const { row, col } = squareIndex(sq); return row * 8 + col; }));
  const has = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8 && inBox.has(r * 8 + c);
  const p = (x: number, y: number): [number, number] => (flip ? [8 - x, 8 - y] : [x, y]);
  const edges: [number, number, number, number][] = [];
  for (const k of inBox) {
    const r = Math.floor(k / 8), c = k % 8;
    if (!has(r - 1, c)) edges.push([...p(c, r), ...p(c + 1, r)]);
    if (!has(r + 1, c)) edges.push([...p(c, r + 1), ...p(c + 1, r + 1)]);
    if (!has(r, c - 1)) edges.push([...p(c, r), ...p(c, r + 1)]);
    if (!has(r, c + 1)) edges.push([...p(c + 1, r), ...p(c + 1, r + 1)]);
  }
  return (
    <g strokeLinecap="round">
      {edges.map(([x1, y1, x2, y2], i) => <line key={`h${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth={0.17} />)}
      {edges.map(([x1, y1, x2, y2], i) => <line key={`f${i}`} data-fence x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ea580c" strokeWidth={0.09} />)}
    </g>
  );
}
