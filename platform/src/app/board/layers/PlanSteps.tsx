import type { PlanStep } from '@core/boxhints';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];
const PLAN = '#0e7490';

/** The plan's moves: a dashed line from where the piece stands, a faint piece where it goes, and its number. */
export function PlanSteps({ steps, image, xy }: { steps: PlanStep[]; image: (s: PlanStep) => string | undefined; xy: XY }) {
  return (
    <g>
      {steps.map((s) => {
        const [x1, y1] = xy(s.from), [x2, y2] = xy(s.to);
        const img = image(s);
        return (
          <g key={s.n} data-plan-step={s.n} data-plan-move={`${s.from}${s.to}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth={0.16} strokeDasharray="0.2 0.12" strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={PLAN} strokeWidth={0.08} strokeDasharray="0.2 0.12" strokeLinecap="round" />
            {img && <image href={img} x={x2 - 0.36} y={y2 - 0.36} width={0.72} height={0.72} opacity={0.55} />}
            <circle cx={x2 - 0.3} cy={y2 - 0.3} r={0.17} fill={PLAN} stroke="#ffffff" strokeWidth={0.05} />
            <text x={x2 - 0.3} y={y2 - 0.3} dy="0.08" textAnchor="middle" fontSize={0.24} fontWeight={900} fill="#ffffff">{s.n}</text>
          </g>
        );
      })}
    </g>
  );
}
