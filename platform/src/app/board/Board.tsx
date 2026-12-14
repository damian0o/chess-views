/**
 * The board: 64 cells, the pieces or their blocks, and the scene's layers drawn from the core's data.
 * With `onSquare` the board takes one tab stop and arrow keys move between squares; without it the
 * cells take no focus. It decides nothing about chess.
 */
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type React from 'react';
import { boardFromFen, defaultKnightSquare, diamondRows, knightDistances, knightSide, knightStepsTo, squareIndex, squareName, type Cell } from '@core/analysis';
import type { ResolvedScene } from '@core/scene';
import type { Color, Fen, Square } from '@core/types';
import type { MessageKey } from '@core/i18n/index';
import { usePlayer, useT } from '../i18n';
import { PIECES } from './pieces';
import { Block } from './layers/Blocks';
import { Roads } from './layers/Roads';
import { BoxWalls } from './layers/BoxWalls';
import { Houses } from './layers/Houses';
import { Areas } from './layers/Areas';
import { KnightJumps, knightColor } from './layers/KnightJumps';
import { Picked, type DotGain } from './layers/Picked';
import { boxPush, kingHelpers, mateMoves, type PlanStep } from '@core/boxhints';
import { PlanSteps } from './layers/PlanSteps';
import { Bricks } from './layers/Bricks';
import { Letter } from './layers/Letter';
import { BOX_TINT, ownerOf, TINT } from './layers/Territory';
import { houseOf } from './layers/Kings';

const pieceKey = (c: Cell) => `piece${c.color.toUpperCase()}${c.type.toUpperCase()}` as MessageKey;

export interface BoardProps {
  scene: ResolvedScene;
  onSquare?: ((sq: Square) => void) | undefined;
  flip?: boolean;
  tapMarks?: { right?: Square; wrong?: Square };
  /** A picked piece and the squares it can go to: a ring and dots drawn above every other drawing. */
  picked?: { from: Square; to: Square[]; gains?: Partial<Record<Square, DotGain>> };
  /** The engine's plan: the boxing side's next moves, numbered. */
  plan?: PlanStep[];
  /** The square tapped in the knight view: how far our knights are from it, or where the virtual knight stands. */
  knightSquare?: Square | undefined;
  /** Whose knights are ours (default: the side at the bottom). */
  knightsOf?: Color | undefined;
  /** 'letters' draws the paper symbols (K, Q', o, x …) instead of piece images. */
  /** Show each square's name ("e4") small in its top-left corner. */
  squareNames?: boolean | undefined;
  /** Rank numbers and file letters on the board's edges when square names are off (not on small previews). */
  edges?: boolean | undefined;
  /** Extra marks drawn over the board in its 8×8 coordinates (engine arrows). */
  overlay?: ReactNode;
  /** A long press (or a right click) on a square: the tap that follows it is swallowed. */
  onLongPress?: ((sq: Square) => void) | undefined;
  /** A piece moved only for a look (the preview): drawn faded. */
  ghost?: Square | undefined;
}

const LONG_PRESS_MS = 450;

export function Board({ scene, onSquare, flip = false, tapMarks, picked, plan, knightSquare, knightsOf, squareNames = false, edges = true, overlay, onLongPress, ghost }: BoardProps) {
  const t = useT();
  const board = boardFromFen(scene.fen);
  const look = scene.look;
  const showPieces = look.pieces === 'pieces';
  const showBlocks = look.pieces === 'blocks';
  const showLetters = look.pieces === 'letters';
  const locale = usePlayer()?.locale ?? 'pl';
  const order = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const xy = (sq: Square): [number, number] => {
    const col = sq.charCodeAt(0) - 97, row = 8 - Number(sq[1]);
    return flip ? [7 - col + 0.5, 7 - row + 0.5] : [col + 0.5, row + 0.5];
  };
  const marks = look.strategy === 'territory' ? scene.data.territory?.mark : undefined;
  const boxed = new Set<string>(look.box ? scene.data.box?.cells ?? [] : []);
  const houses = look.strategy === 'kings' ? houseOf(scene.data.kings) : new Map<string, string>();
  const roads = look.moves === 'roads' ? scene.data.roads : undefined;
  const focus = new Set<string>(scene.focus);
  const reach = look.moves === 'reach' ? new Map((scene.data.reach?.pieces ?? []).map((p) => [p.square as string, p.count])) : null;
  const turn = (scene.fen.split(' ')[1] ?? 'w') as 'w' | 'b';
  const virtual = look.moves === 'knight' && !!look.virtual;
  const kFrom = virtual ? (knightSquare ?? (defaultKnightSquare(board, turn) as Square | null)) : null;
  const dist = kFrom ? knightDistances(kFrom) : null;
  // Our own knights: every jump they have now; with a square tapped, how far each is from it; with one of them tapped, its jumps alone.
  const ours = look.moves === 'knight' && !virtual ? knightSide(board, knightsOf ?? (flip ? 'b' : 'w')) : null;
  const knights = ours ? knightStepsTo(board, ours, knightSquare ?? '') : [];
  const tappedKnight = knights.some((k) => k.square === knightSquare);
  const target = ours && knightSquare && !tappedKnight ? knightSquare : null;
  const stepsOf = new Map(target ? knights.map((k, i) => [k.square as string, { n: k.n, color: knightColor(i) }]) : []);
  const diamond = !!look.diamond;
  // The diamond's cells are too small for a name, and its empty squares have no background to read it on.
  const names = squareNames && !diamond;
  const showEdges = edges && !squareNames && !diamond;

  // Roving focus: one cell is the tab stop; arrows move it (in screen order, so a flipped board still feels right).
  const [cursor, setCursor] = useState<[number, number]>([0, 0]);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const move = (e: KeyboardEvent, i: number, j: number) => {
    const d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (d) {
      e.preventDefault();
      const ni = Math.max(0, Math.min(7, i + d[0])), nj = Math.max(0, Math.min(7, j + d[1]));
      setCursor([ni, nj]);
      refs.current.get(`${ni}:${nj}`)?.focus();
    }
    // Enter and Space reach onSquare through the button's own click; handling them here too made
    // Firefox report the square twice.
  };

  // A long press: a timer from the finger going down, cancelled by lifting it early or sliding away.
  const press = useRef<{ timer: ReturnType<typeof setTimeout> | null; x: number; y: number; fired: boolean }>({ timer: null, x: 0, y: 0, fired: false });
  const cancelPress = () => { if (press.current.timer) clearTimeout(press.current.timer); press.current.timer = null; };
  const longPressProps = (sq: Square) => onLongPress ? {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      cancelPress();
      press.current = { timer: setTimeout(() => { press.current.timer = null; press.current.fired = true; onLongPress(sq); }, LONG_PRESS_MS), x: e.clientX, y: e.clientY, fired: false };
    },
    onPointerMove: (e: React.PointerEvent) => { if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) cancelPress(); },
    onPointerUp: cancelPress, onPointerCancel: cancelPress, onPointerLeave: cancelPress,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); cancelPress(); press.current.fired = false; onLongPress(sq); },
  } : {};

  const cell = (row: number, col: number, i: number, j: number) => {
              const sq = squareName(row, col);
      const piece = board[row]?.[col] ?? null;
      const owner = ownerOf(marks?.[row]?.[col]);
      const house = houses.get(sq);
      const dark = (row + col) % 2 === 1;
      const steps = stepsOf.get(sq);
      const jumps = dist?.[row]?.[col] ?? 0;
      const label = `${sq}${piece && (showPieces || showLetters) ? `, ${t(pieceKey(piece))}` : ''}${steps ? `, ${steps.n === null ? t('knightNoWay') : t('knightSteps', { count: steps.n })}` : ''}${jumps > 0 ? `, ${t('knightSteps', { count: jumps })}` : ''}`;
      const stop = !!onSquare && i === cursor[0] && j === cursor[1];
      return (
        <button type="button" role="gridcell" key={sq} aria-label={label} data-square={sq}
          ref={(el) => { if (el) refs.current.set(`${i}:${j}`, el); else refs.current.delete(`${i}:${j}`); }}
          tabIndex={stop ? 0 : -1} aria-disabled={onSquare ? undefined : true}
          data-owner={owner} data-box={boxed.has(sq) ? 'true' : undefined} data-house={house} data-focus={focus.has(sq) ? 'true' : undefined}
          data-tap={tapMarks?.right === sq ? 'right' : tapMarks?.wrong === sq ? 'wrong' : undefined}
          {...longPressProps(sq)}
          onClick={() => { setCursor([i, j]); if (press.current.fired) { press.current.fired = false; return; } onSquare?.(sq); }}
          onKeyDown={(e) => { if (onLongPress && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); onLongPress(sq); return; } move(e, i, j); }}
          className={[
            'relative flex items-center justify-center p-0 transition-colors duration-300 focus-visible:z-20 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[var(--board-focus)]',
            dark ? 'bg-board-dark' : 'bg-board-light',
            owner ? `after:absolute after:inset-0 after:content-[''] ${TINT[owner]}` : '',
            jumps === 1 ? `after:absolute after:inset-0 after:content-[''] after:bg-[var(--board-pick)]/45` : jumps === 2 ? `after:absolute after:inset-0 after:content-[''] after:bg-[var(--board-pick)]/15` : '',
            boxed.has(sq) ? `after:absolute after:inset-0 after:content-[''] ${BOX_TINT}` : '',
            (focus.has(sq) || kFrom === sq || target === sq) ? 'outline outline-4 -outline-offset-4 outline-[var(--board-focus)]' : '',
            tapMarks?.right === sq ? 'shadow-[inset_0_0_0_5px_var(--board-good)]' : tapMarks?.wrong === sq ? 'shadow-[inset_0_0_0_5px_var(--board-bad)]' : '',
          ].join(' ')}>
          {piece && showPieces && <img src={PIECES[`${piece.color}${piece.type.toUpperCase()}`]} alt={t(pieceKey(piece))} className={`relative z-10 h-[88%] w-[88%] ${ghost === sq ? 'opacity-55' : ''}`} draggable={false} />}
          {piece && showBlocks && <span className={`contents ${ghost === sq ? '[&>*]:opacity-55' : ''}`}><Block cell={piece} /></span>}
          {piece && showLetters && <span className={`contents ${ghost === sq ? '[&>*]:opacity-55' : ''}`}><Letter cell={piece} locale={locale} /></span>}
          {names && <span aria-hidden="true" data-square-name
            className={`pointer-events-none absolute left-0.5 top-0 z-20 text-[clamp(8px,2.2vw,11px)] font-bold leading-tight text-board-ink/70`}>{sq}</span>}
          {showEdges && j === 0 && <span aria-hidden="true" data-coord
            className="pointer-events-none absolute left-0.5 top-0 z-20 text-[clamp(8px,2.2vw,11px)] font-bold leading-tight text-board-ink/70">{sq[1]}</span>}
          {showEdges && i === 7 && <span aria-hidden="true" data-coord
            className="pointer-events-none absolute bottom-0 right-0.5 z-20 text-[clamp(8px,2.2vw,11px)] font-bold leading-tight text-board-ink/70">{sq[0]}</span>}
          {reach?.has(sq) && <span data-reach={reach.get(sq)} className="absolute right-0.5 top-0.5 z-20 rounded-full bg-board-ink px-1.5 text-xs font-black text-white">{reach.get(sq)}</span>}
          {virtual && kFrom === sq && piece?.type !== 'n' && <img data-virtual-knight src={PIECES.wN} alt="" className="pointer-events-none absolute inset-[6%] z-[11] h-[88%] w-[88%] opacity-60" draggable={false} />}
          {steps && <span data-knight-steps={steps.n ?? 'none'} aria-hidden="true" style={{ background: steps.color }} className="absolute right-0.5 top-0.5 z-20 min-w-6 rounded-full border-2 border-white px-1 text-center text-base font-black leading-tight text-white">{steps.n ?? '–'}</span>}
          {jumps > 0 && <span data-dist={jumps} aria-hidden="true" className={`absolute bottom-0.5 left-0.5 z-20 text-board-ink ${jumps === 1 ? 'text-lg font-black leading-none' : 'text-sm font-bold'}`}>{jumps}</span>}
        </button>
      );
  };

  const diamondRowsUi = diamond ? diamondRows(board).map((r, k) => (
    <div role="row" key={k} data-diamond-row className="flex justify-center" style={{ height: `${100 / 15}%` }}>
      {r.map((d) => { const { row, col } = squareIndex(d.square); const i = order.indexOf(row), j = order.indexOf(col); return <div key={d.square} className="grid aspect-square h-full">{cell(row, col, i, j)}</div>; })}
    </div>
  )) : null;

  return (
    <div data-board data-square-names={names ? 'true' : undefined} style={{ WebkitTouchCallout: 'none' }} className={`relative mx-auto aspect-square w-full max-w-[min(92vw,34rem)] select-none overflow-hidden shadow-card ${names ? 'rounded-lg' : 'rounded-card'}`}>
      {diamond ? (
        // Placed absolutely so its height is definite: the rows' percentage heights need it, or empty
        // squares (with nothing inside to give them a size) collapse to nothing.
        <div role="grid" aria-label={t('viewBoard')} className="absolute inset-0 flex flex-col">{diamondRowsUi}</div>
      ) : (
      <div role="grid" aria-label={t('viewBoard')} className="grid h-full w-full grid-cols-8 grid-rows-8">
        {order.map((row, i) => (
          <div role="row" key={row} className="contents">
            {order.map((col, j) => cell(row, col, i, j))}
          </div>
        ))}
      </div>
      )}
      {look.strategy === 'areas' && scene.data.areas && !diamond && (
        <svg data-layer="areas" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden="true">
          <Areas areas={scene.data.areas} xy={xy} />
        </svg>
      )}
      {look.strategy === 'kings' && scene.data.kings && !diamond && (
        // Under the pieces (z-10), over the squares' own washes.
        <svg data-layer="houses" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden="true">
          <Houses kings={scene.data.kings} xy={xy} />
        </svg>
      )}
      {look.box && look.wall && scene.data.box && !diamond && (
        // The wall under the pieces: bricks on every square that shuts the lone king in.
        <svg data-layer="wall" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[6] h-full w-full" aria-hidden="true">
          <Bricks squares={scene.data.box.wall} xy={xy} />
        </svg>
      )}
      {look.box && scene.data.box && !diamond && (
        <svg data-layer="box" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" aria-hidden="true">
          <BoxWalls box={scene.data.box} xy={xy} guard={look.strategy !== 'kings'}
            push={look.push ? boxPush(board, scene.data.box) : null} arrow={!!look.push} opposition={!!look.opp}
            helpers={look.opp ? kingHelpers(scene.fen as Fen) : []}
            mates={look.mate ? mateMoves(scene.fen as Fen).map((m) => ({ to: m.to, image: PIECES[`${scene.data.box!.color === 'w' ? 'b' : 'w'}${m.piece.toUpperCase()}`] })) : []}
            kingImage={PIECES[`${scene.data.box.color === 'w' ? 'b' : 'w'}K`]} />
        </svg>
      )}
      {plan && plan.length > 0 && !diamond && (
        <svg data-layer="plan" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[22] h-full w-full" aria-hidden="true">
          <PlanSteps steps={plan} xy={xy} image={(s) => (scene.data.box ? PIECES[`${scene.data.box.color === 'w' ? 'b' : 'w'}${s.piece.toUpperCase()}`] : undefined)} />
        </svg>
      )}
      {ours && !target && knights.length > 0 && (
        <svg data-layer="jumps" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" aria-hidden="true">
          <KnightJumps board={board} knights={knights.map((k) => k.square)} only={tappedKnight ? knightSquare : undefined} xy={xy} />
        </svg>
      )}
      {picked && !diamond && (
        <svg data-layer="picked" viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-[25] h-full w-full" aria-hidden="true">
          <Picked from={picked.from} to={picked.to} gains={picked.gains} xy={xy} />
        </svg>
      )}
      {overlay && !diamond && (
        <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-30 h-full w-full" aria-hidden="true">{overlay}</svg>
      )}
      {roads && !diamond && (
        // The Kredki filter goes on this HTML wrapper: on an svg, WebKit applies it in viewBox units, shifting every road.
        <div data-roads-wrap className="pointer-events-none absolute inset-0">
          <svg data-layer="roads" viewBox="0 0 8 8" className="h-full w-full" aria-hidden="true">
            <Roads rays={roads.rays} batteries={roads.batteries} rings={roads.rings} guards={roads.pawnGuards} xy={xy} />
          </svg>
        </div>
      )}
    </div>
  );
}
