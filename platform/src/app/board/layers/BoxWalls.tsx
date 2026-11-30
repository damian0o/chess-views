import { useId } from 'react';
import type { KingBox } from '@core/analysis';
import type { BoxPush } from '@core/boxhints';
import type { Square } from '@core/types';

type XY = (sq: Square) => [number, number];
const WALL = '#ea580c', HOLE = '#dc2626', PUSH = '#7c3aed';

/** Runs a line on half a square when it ends on the board's edge, so a cut reads as reaching the edge. */
function toEdge([x1, y1]: [number, number], [x2, y2]: [number, number]): [number, number] {
  const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
  const off = (v: number, d: number) => d !== 0 && (v + d < 0 || v + d > 8);
  return off(x2, dx) || off(y2, dy) ? [x2 + dx * 0.5, y2 + dy * 0.5] : [x2, y2];
}

/** Moves a point `by` along the line from a to b, so a line starts or stops at a piece's square edge, not across it. */
function step([x1, y1]: [number, number], [x2, y2]: [number, number], by: number): [number, number] {
  return [x1 + Math.sign(x2 - x1) * by, y1 + Math.sign(y2 - y1) * by];
}

/**
 * What walls the lone king's box: straight lines where the attacker's pieces cut the board, a red dashed
 * line where its own piece blocks one (a hole), a light red wash with a dashed frame on the squares the holes open (the escape route), the attacking
 * king's 3×3 outlined, grey hatching where both kings meet, and a red ring on a piece the lone king can take.
 */
export function BoxWalls({ box, xy, guard: showGuard = true, push, arrow = false, opposition = false, helpers = [], mates = [], kingImage }: {
  box: KingBox; xy: XY;
  /** Off when King houses already outline the king. */ guard?: boolean;
  push?: BoxPush | null; /** Draw the push arrow. */ arrow?: boolean; /** Show the attacking king's best next steps. */ opposition?: boolean; helpers?: Square[];
  /** Mating squares, each with the picture of the piece that mates there. */ mates?: { to: Square; image?: string }[];
  /** The attacking king's picture, for its ghosts. */ kingImage?: string;
}) {
  const id = useId().replace(/:/g, '');
  const sqRect = (sq: Square) => { const [x, y] = xy(sq); return { x: x - 0.5, y: y - 0.5, width: 1, height: 1 }; };
  const guard = showGuard && box.guard && (() => {
    const pts = [box.guard.king, ...box.guard.cells].map(xy);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x = Math.min(...xs) - 0.5, y = Math.min(...ys) - 0.5;
    return { x: x + 0.06, y: y + 0.06, width: Math.max(...xs) + 0.5 - x - 0.12, height: Math.max(...ys) + 0.5 - y - 0.12 };
  })();
  return (
    <g strokeLinecap="round">
      <defs>
        <pattern id={`nml${id}`} width={0.2} height={0.2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={0.05} height={0.2} fill="#6b7280" />
          <rect width={0.2} height={0.05} fill="#6b7280" />
        </pattern>
      </defs>
      {box.noMansLand.map((sq) => <rect key={`n${sq}`} data-no-mans-land={sq} {...sqRect(sq)} fill={`url(#nml${id})`} opacity={0.7} />)}
      {box.escape.map((sq) => {
        // An open square the king can run to: a light red wash and a dashed frame, nothing that reads as a barrier.
        const r = sqRect(sq);
        return <rect key={`e${sq}`} data-escape={sq} x={r.x + 0.08} y={r.y + 0.08} width={0.84} height={0.84} rx={0.12}
          fill="rgba(239,68,68,0.16)" stroke={HOLE} strokeWidth={0.07} strokeDasharray="0.16 0.1" />;
      })}
      {box.gap.map((sq) => {
        // A pocket on the holed line itself (along the edge): only a thin dashed frame, the yellow box shows through.
        const r = sqRect(sq);
        return <rect key={`g${sq}`} data-gap={sq} x={r.x + 0.12} y={r.y + 0.12} width={0.76} height={0.76} rx={0.12}
          fill="none" stroke={HOLE} strokeWidth={0.05} strokeDasharray="0.12 0.1" strokeOpacity={0.7} />;
      })}
      {guard && (
        <g data-guard={box.guard!.king}>
          <rect {...guard} rx={0.12} fill="none" stroke="#ffffff" strokeWidth={0.16} />
          <rect {...guard} rx={0.12} fill="none" stroke="var(--board-house)" strokeWidth={0.09} />
        </g>
      )}
      {box.lines.map((l) => {
        const from = xy(l.from), to = xy(l.to);
        const a = step(from, to, 0.42), b = l.blocked ? step(to, from, 0.42) : toEdge(from, to);
        return (
          <g key={`w${l.from}${l.to}`}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#ffffff" strokeWidth={0.2} />
            <line data-wall={`${l.from}-${l.to}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={WALL} strokeWidth={0.11} />
          </g>
        );
      })}
      {box.lines.filter((l) => l.hole).map((l) => {
        const at = xy(l.to), end = xy(l.hole!.to);
        const a = step(at, end, 0.42), b = toEdge(at, end);
        return (
          <g key={`h${l.from}${l.to}`}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#ffffff" strokeWidth={0.17} strokeDasharray="0.22 0.16" />
            <line data-hole={`${l.to}-${l.hole!.to}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={HOLE} strokeWidth={0.09} strokeDasharray="0.22 0.16" />
          </g>
        );
      })}
      {arrow && push?.to && (() => {
        const [x1, y1] = xy(box.king), [x2, y2] = xy(push.to);
        const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
        const sx = x1 + ux * 0.35, sy = y1 + uy * 0.35, hx = x2 + ux * 0.25, hy = y2 + uy * 0.25;   // head reaches into the edge square
        const bx = hx - ux * 0.4, by = hy - uy * 0.4, px = -uy * 0.26, py = ux * 0.26;
        return (
          <g data-push={`${box.king}-${push.to}`} opacity={0.85}>
            <line x1={sx} y1={sy} x2={bx} y2={by} stroke="#ffffff" strokeWidth={0.3} />
            <line x1={sx} y1={sy} x2={bx} y2={by} stroke={PUSH} strokeWidth={0.18} />
            <polygon points={`${hx},${hy} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={PUSH} stroke="#ffffff" strokeWidth={0.05} strokeLinejoin="round" />
          </g>
        );
      })()}
      {opposition && helpers.map((sq) => {
        // A faint ghost of the attacking king on each of its best next steps.
        const [cx, cy] = xy(sq);
        return (
          <g key={`k${sq}`} data-king-spot={sq}>
            <rect x={cx - 0.42} y={cy - 0.42} width={0.84} height={0.84} rx={0.14} fill="none" stroke="#ffffff" strokeWidth={0.12} />
            <rect x={cx - 0.42} y={cy - 0.42} width={0.84} height={0.84} rx={0.14} fill="none" stroke="var(--board-house)" strokeWidth={0.06} strokeDasharray="0.14 0.09" />
            {kingImage && <image href={kingImage} x={cx - 0.36} y={cy - 0.36} width={0.72} height={0.72} opacity={0.45} />}
          </g>
        );
      })}
      {mates.map((m) => {
        const [cx, cy] = xy(m.to);
        return (
          <g key={`m${m.to}`} data-mate-move={m.to}>
            <rect x={cx - 0.44} y={cy - 0.44} width={0.88} height={0.88} rx={0.14} fill="none" stroke="#ffffff" strokeWidth={0.16} />
            <rect x={cx - 0.44} y={cy - 0.44} width={0.88} height={0.88} rx={0.14} fill="color-mix(in srgb, var(--board-good) 25%, transparent)" stroke="var(--board-good)" strokeWidth={0.09} />
            {m.image && <image href={m.image} x={cx - 0.36} y={cy - 0.36} width={0.72} height={0.72} opacity={0.5} />}
          </g>
        );
      })}
      {box.hanging.map((sq) => {
        const [cx, cy] = xy(sq);
        return (
          <g key={`r${sq}`} data-hanging={sq}>
            <circle cx={cx} cy={cy} r={0.44} fill="none" stroke="#ffffff" strokeWidth={0.14} />
            <circle cx={cx} cy={cy} r={0.44} fill="none" stroke={HOLE} strokeWidth={0.08} />
          </g>
        );
      })}
    </g>
  );
}
