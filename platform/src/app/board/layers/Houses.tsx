import type { KingHouses } from '@core/analysis';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/**
 * Each king's house as one area: a light even wash and one rounded outline around it, under the pieces; and on every
 * square of it (not the king's own) how many of its side's pieces guard it: 1 is the king alone, a weak square. Red when
 * more attack it than guard it.
 */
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
            {h.cells.filter((c) => c.square !== h.king).map((c) => {
              const [cx, cy] = xy(c.square);
              const weak = c.defenders <= 1;
              return (
                <g key={c.square} data-guards={c.square} data-count={c.defenders}>
                  <circle cx={cx + 0.32} cy={cy + 0.32} r={0.15} fill={c.danger ? '#dc2626' : weak ? '#c2410c' : 'var(--board-house)'} stroke="#ffffff" strokeWidth={0.04} />
                  <text x={cx + 0.32} y={cy + 0.32} dy="0.1" textAnchor="middle" fontSize={0.24} fontWeight={900} fill="#ffffff">{c.defenders}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
