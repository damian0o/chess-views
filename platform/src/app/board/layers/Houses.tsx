import type { KingHouses } from '@core/analysis';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/** Each king's house as one area: a light even wash and one rounded outline around it, under the pieces. */
export function Houses({ kings, xy }: { kings: KingHouses; xy: XY }) {
  return (
    <g>
      {(['w', 'b'] as const).map((color) => {
        const h = kings[color];
        if (!h) return null;
        const pts = h.cells.map((c) => xy(c.square));
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x = Math.min(...xs) - 0.5, y = Math.min(...ys) - 0.5, w = Math.max(...xs) + 0.5 - x, hgt = Math.max(...ys) + 0.5 - y;
        const r = { x: x + 0.05, y: y + 0.05, width: w - 0.1, height: hgt - 0.1, rx: 0.14 };
        return (
          <g key={color} data-house-area={color}>
            <rect {...r} fill="var(--board-house)" fillOpacity={0.16} stroke="#ffffff" strokeWidth={0.14} />
            <rect {...r} fill="none" stroke="var(--board-house)" strokeWidth={0.08} />
          </g>
        );
      })}
    </g>
  );
}
