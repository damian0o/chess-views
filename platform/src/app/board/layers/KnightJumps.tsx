import { knightTracks, type Board } from '@core/analysis';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/** One colour per knight of a side, so a jump or a number says whose it is. */
const COLORS = ['#1d4ed8', '#b45309', '#7e22ce', '#0f766e'] as const;
export const knightColor = (i: number): string => COLORS[i % COLORS.length]!;

/**
 * Where each knight can jump right now: a frame round the knight and a dot of the same colour on every free
 * square, a ring round every piece it can take. Two knights that meet on a square stand side by side there.
 */
export function KnightJumps({ board, knights, only, xy }: { board: Board; knights: Square[]; only?: Square | undefined; xy: XY }) {
  const jumps = knights.map((from, i) => ({
    from, color: knightColor(i),
    to: only && only !== from ? [] : knightTracks(board, from).flatMap((tr) => tr.hops.slice(0, 1)).filter((h) => h.status !== 'own'),
  }));
  const onSquare = (sq: Square) => jumps.filter((j) => j.to.some((h) => h.square === sq)).map((j) => j.from);
  return (
    <g>
      {jumps.filter((j) => !only || only === j.from).map(({ from, color, to }) => {
        const [kx, ky] = xy(from);
        return (
          <g key={from}>
            <rect x={kx - 0.46} y={ky - 0.46} width={0.92} height={0.92} rx={0.14} fill="none" stroke={color} strokeWidth={0.07} />
            {to.map(({ square, status }) => {
              const [x, y] = xy(square);
              const all = onSquare(square), k = all.indexOf(from);
              return status === 'enemy'
                ? <circle key={square} data-jump={square} data-jump-from={from} cx={x} cy={y} r={0.44 - k * 0.07} fill="none" stroke={color} strokeWidth={0.07} />
                : <circle key={square} data-jump={square} data-jump-from={from} cx={x + (k - (all.length - 1) / 2) * 0.34} cy={y} r={0.15} fill={color} stroke="#ffffff" strokeWidth={0.04} />;
            })}
          </g>
        );
      })}
    </g>
  );
}
