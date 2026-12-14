import { useRef } from 'react';
import type { Color } from '@core/types';
import { barPercent, evalNumber, evalWords, toWhite, type Score } from '@core/engine/coach';
import { usePlayer } from '../i18n';

/**
 * The evaluation as a column as tall as the board, standing beside it: White's share grows from White's side,
 * the bottom, or the top of a turned board. `score` is from the side to move; null while there is none. Then
 * the last one stays, faded, so the bar does not jump between moves; `secret` hides it too (the guess game).
 */
export function EvalBar({ score, turn, flip = false, secret = false }: { score: Score | null; turn: Color; flip?: boolean; secret?: boolean }) {
  const p = usePlayer();
  const last = useRef<number | null>(null);
  const white = score && !secret ? toWhite(score, turn) : null;
  if (white) last.current = barPercent(white);
  const share = secret ? null : last.current;
  return (
    <div data-eval-bar {...(white ? { role: 'img', 'aria-label': evalWords(white, p?.age ?? 'kids', p?.locale ?? 'pl') } : { 'aria-hidden': true })}
      className={`relative w-4 shrink-0 overflow-hidden rounded-full ring-2 ring-ink/25 transition-opacity md:w-5 ${share === null ? 'bg-ink-soft/30' : 'bg-board-ink'} ${white ? '' : 'opacity-50'}`}>
      {share !== null && <div data-testid="eval-white" className={`absolute inset-x-0 bg-white transition-[height] duration-500 ${flip ? 'top-0' : 'bottom-0'}`} style={{ height: `${share}%` }} />}
      <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-ink-soft/70" />
    </div>
  );
}

/** The same evaluation in words for kids and teens, and the number. */
export function EvalWords({ score, turn }: { score: Score; turn: Color }) {
  const p = usePlayer();
  const age = p?.age ?? 'kids', locale = p?.locale ?? 'pl';
  const white = toWhite(score, turn);
  return (
    <p data-eval-words className="flex items-center gap-2">
      <span className="font-black">{evalWords(white, age, locale)}</span>
      {age !== 'adults' && <span className="text-sm text-ink-soft">({evalNumber(white)})</span>}
    </p>
  );
}
