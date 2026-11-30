/**
 * Moves as pictures for 8–12: the piece's picture, where from and where to, what it takes, check or mate.
 * Older players keep the letters (Hxe7). Each picture move reads as a whole sentence to a screen reader.
 */
import { Fragment, type ReactNode } from 'react';
import { infoFromSan, moveInfo, splitMoves, type MoveInfo, type PieceType } from '@core/moveinfo';
import type { MessageKey } from '@core/i18n/index';
import type { Color, Fen } from '@core/types';
import { usePlayer, useT } from '../i18n';
import { PIECES } from './pieces';

/** Whether moves show as pictures: on for 8–12. */
export function useMovePictures(): boolean { return (usePlayer()?.age ?? 'kids') === 'kids'; }

const img = (color: Color, p: PieceType) => PIECES[`${color}${p.toUpperCase()}`];
const name = (color: Color, p: PieceType) => `piece${color.toUpperCase()}${p.toUpperCase()}` as MessageKey;

export function MoveChip({ info, takes }: { info: MoveInfo; takes?: boolean }) {
  const t = useT();
  const other: Color = info.color === 'w' ? 'b' : 'w';
  const label = [
    info.castle ? t(info.castle === 'k' ? 'moveCastleShort' : 'moveCastleLong') : t(name(info.color, info.piece)),
    info.from && !info.castle ? t('moveFrom', { sq: info.from }) : '',
    info.castle ? '' : t('moveTo', { sq: info.to }),
    info.captured ? t('moveTakes', { piece: t(name(other, info.captured)) }) : takes ? t('moveTakesSome') : '',
    info.promotion ? t('movePromotes', { piece: t(name(info.color, info.promotion)) }) : '',
    info.mate ? t('moveMate') : info.check ? t('moveCheck') : '',
  ].filter(Boolean).join(' ');
  return (
    <span data-move-chip role="img" aria-label={label} className="inline-flex items-center gap-0.5 whitespace-nowrap align-middle font-bold">
      <img src={img(info.color, info.piece)} alt="" className="inline h-[1.4em] w-[1.4em]" />
      {info.castle
        ? <><img src={img(info.color, 'r')} alt="" className="inline h-[1.2em] w-[1.2em]" /><span aria-hidden="true">{info.castle === 'k' ? '⇄' : '⇆'}</span></>
        : <span aria-hidden="true">{info.from ? `${info.from}→` : '→'}{info.to}</span>}
      {info.promotion && <><span aria-hidden="true">⇒</span><img src={img(info.color, info.promotion)} alt="" className="inline h-[1.2em] w-[1.2em]" /></>}
      {info.captured
        ? <span aria-hidden="true" className="inline-flex items-center"><span className="text-bad">✖</span><img src={img(other, info.captured)} alt="" className="inline h-[1.2em] w-[1.2em]" /></span>
        : takes ? <span aria-hidden="true" className="text-bad">✖</span> : null}
      {info.mate ? <span aria-hidden="true">⭐</span> : info.check ? <span aria-hidden="true" className="text-bad">⚡</span> : null}
    </span>
  );
}

/**
 * A move from its SAN: in `fen` when given (the square it came from and what it takes), else from the SAN alone.
 * Check and mate show only as written, so a question's answers never give them away.
 */
export function SanChip({ san, fen, color }: { san: string; fen?: string | readonly string[] | undefined; color?: Color }) {
  const fens = fen === undefined ? [] : typeof fen === 'string' ? [fen] : fen;
  let found: ReturnType<typeof moveInfo> = null;
  for (const f of fens) { found = moveInfo(f as Fen, san); if (found) break; }
  const info = found ? { ...found, check: san.endsWith('+'), mate: san.endsWith('#') } : null;
  if (info) return <MoveChip info={info} />;
  const bare = infoFromSan(san, color);
  return bare ? <MoveChip info={bare} takes={bare.takes} /> : <>{san}</>;
}

/** A sentence with its moves as pictures (for 8–12); as it is for older players, and when the board hides its pieces (`plain`). */
export function ChessText({ text, fen, plain = false }: { text: string; /** The position, or several (a lesson's game), or a function giving them (asked only when the text has a move): a move is read in the first where it is legal. */ fen?: string | readonly string[] | (() => readonly string[]) | undefined; plain?: boolean }): ReactNode {
  const on = useMovePictures() && !plain;
  const locale = usePlayer()?.locale ?? 'pl';
  if (!on) return text;
  const parts = splitMoves(text, locale);
  if (parts.every((p) => typeof p === 'string')) return text;
  const at = typeof fen === 'function' ? fen() : fen;
  return <>{parts.map((p, i) => <Fragment key={i}>{typeof p === 'string' ? p : <SanChip san={p.san} fen={at} />}</Fragment>)}</>;
}
