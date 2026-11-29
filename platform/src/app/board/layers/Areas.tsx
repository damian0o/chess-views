import type { ReactElement } from 'react';
import type { Areas as AreasData } from '@core/analysis';
import { squareName } from '@core/analysis';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];
const FILL = { w: 'rgba(251,146,60,0.32)', b: 'rgba(56,189,248,0.32)' } as const;
const EDGE = { w: '#c2410c', b: '#0369a1' } as const;

/**
 * Areas as in go: a warm wash on White's squares, a cool one on Black's, none on contested ones, and a line
 * wherever two squares side by side have different owners, so each area reads as one region.
 */
export function Areas({ areas, xy }: { areas: AreasData; xy: XY }) {
  const own = (r: number, c: number) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? areas.owner[r]![c] : undefined);
  const cells: ReactElement[] = [];
  const edges: ReactElement[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const o = own(r, c);
    if (!o) continue;
    const sq = squareName(r, c) as Square;
    const [x, y] = xy(sq);
    cells.push(<rect key={`a${sq}`} data-area-square={sq} data-area-owner={o} x={x - 0.5} y={y - 0.5} width={1} height={1} fill={FILL[o]} />);
    // Each side of the square that borders another owner (or the contested ground) gets a line in this side's colour.
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const n = own(r + dr, c + dc);
      if (n === undefined || n === o) continue;
      const [nx, ny] = xy(squareName(r + dr, c + dc) as Square);
      const mx = (x + nx) / 2, my = (y + ny) / 2, vertical = mx !== x;
      const inset = 0.05;   // each side draws just inside its own square, so two owners' lines sit side by side
      const ox = vertical ? Math.sign(x - nx) * inset : 0, oy = vertical ? 0 : Math.sign(y - ny) * inset;
      edges.push(
        <line key={`e${sq}${dr}${dc}`} data-area-border={o} x1={vertical ? mx + ox : x - 0.5} y1={vertical ? y - 0.5 : my + oy}
          x2={vertical ? mx + ox : x + 0.5} y2={vertical ? y + 0.5 : my + oy} stroke={EDGE[o]} strokeWidth={0.07} strokeLinecap="round" />,
      );
    }
  }
  return <g>{cells}{edges}</g>;
}
