import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/** The picked piece: a thick ring with a white halo, and a dot on every square it can go to. Drawn above everything. */
/** A dot's label: how much the box changes (−8), Mat, or Pat; red when the move is a danger, green for mate. */
export type DotGain = { text: string; tone?: 'danger' | 'warn' | 'good' };
const TONE = { danger: '#dc2626', warn: '#c2410c', good: 'var(--board-good)' } as const;

export function Picked({ from, to, gains, xy }: { from: Square; to: Square[]; gains?: Partial<Record<Square, DotGain>>; xy: XY }) {
  const [cx, cy] = xy(from);
  return (
    <g>
      <g data-picked={from}>
        <rect x={cx - 0.46} y={cy - 0.46} width={0.92} height={0.92} rx={0.14} fill="none" stroke="#ffffff" strokeWidth={0.16} />
        <rect x={cx - 0.46} y={cy - 0.46} width={0.92} height={0.92} rx={0.14} fill="none" stroke="var(--board-pick)" strokeWidth={0.09} />
      </g>
      {to.map((sq) => {
        const [x, y] = xy(sq);
        const g = gains?.[sq];
        return (
          <g key={sq}>
            <circle data-target={sq} cx={x} cy={y} r={0.15} fill="var(--board-pick)" stroke="#ffffff" strokeWidth={0.05} opacity={0.9} />
            {g && (
              <text data-gain={sq} x={x} y={y - 0.2} textAnchor="middle" fontSize={0.32} fontWeight={900}
                fill={g.tone ? TONE[g.tone] : 'var(--board-pick)'} stroke="#ffffff" strokeWidth={0.07} paintOrder="stroke">{g.text}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}
