import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/** The picked piece: a thick ring with a white halo, and a dot on every square it can go to. Drawn above everything. */
export function Picked({ from, to, xy }: { from: Square; to: Square[]; xy: XY }) {
  const [cx, cy] = xy(from);
  return (
    <g>
      <g data-picked={from}>
        <rect x={cx - 0.46} y={cy - 0.46} width={0.92} height={0.92} rx={0.14} fill="none" stroke="#ffffff" strokeWidth={0.16} />
        <rect x={cx - 0.46} y={cy - 0.46} width={0.92} height={0.92} rx={0.14} fill="none" stroke="var(--board-pick)" strokeWidth={0.09} />
      </g>
      {to.map((sq) => {
        const [x, y] = xy(sq);
        return <circle key={sq} data-target={sq} cx={x} cy={y} r={0.15} fill="var(--board-pick)" stroke="#ffffff" strokeWidth={0.05} opacity={0.9} />;
      })}
    </g>
  );
}
