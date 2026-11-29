import { useId } from 'react';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];

/** A brick wall on the given squares, one pattern for all of them, so the pieces' walls read as one. */
export function Bricks({ squares, xy }: { squares: readonly Square[]; xy: XY }) {
  const id = `brick${useId().replace(/:/g, '')}`;
  return (
    <g>
      <defs>
        <pattern id={id} width={0.5} height={0.25} patternUnits="userSpaceOnUse">
          <rect width={0.5} height={0.25} fill="#b45309" />
          <path d="M0 0.125H0.5M0.25 0V0.125M0 0.125V0.25M0.5 0.125V0.25" stroke="#fde68a" strokeWidth={0.03} fill="none" />
        </pattern>
      </defs>
      {squares.map((sq) => {
        const [x, y] = xy(sq);
        return <rect key={sq} data-wall-square={sq} x={x - 0.5} y={y - 0.5} width={1} height={1} fill={`url(#${id})`} opacity={0.5} />;
      })}
    </g>
  );
}
