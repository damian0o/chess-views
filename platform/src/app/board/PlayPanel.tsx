import { playEnd, toMove } from '@core/play';
import { formatSan } from '@core/chess/san';
import type { MessageKey } from '@core/i18n/index';
import type { ReactNode } from 'react';
import { usePlayer, useT } from '../i18n';
import { Button } from '../ui/Button';
import type { Play } from './usePlay';

const DRAW: Record<string, MessageKey> = { insufficient: 'playDrawMaterial', fifty: 'playDrawFifty' };

/** The game against the computer: what is happening, the moves so far, and take back / start again / end. */
export function PlayPanel({ play, hint, extra }: { play: Play; hint: MessageKey | null; extra?: ReactNode }) {
  const t = useT();
  const locale = usePlayer()?.locale ?? 'pl';
  const g = play.game;
  if (!g) return null;
  const end = playEnd(g);
  const text = end ? (end.kind === 'mate' ? t(end.winner === g.me ? 'playWon' : 'playLost') : end.kind === 'stalemate' ? t('playStalemate') : t(DRAW[end.reason]!))
    : play.failed ? t('playFailed') : play.thinking || toMove(g) !== g.me ? t('playThinking') : t(hint ?? 'playYourMove');
  const startsBlack = g.fens[0]!.split(' ')[1] === 'b';
  const moveNo = Number(g.fens[0]!.split(' ')[5] ?? 1) || 1;
  const moves = g.sans.map((san, i) => {
    const ply = i + (startsBlack ? 1 : 0);
    const no = moveNo + Math.floor(ply / 2);
    const prefix = ply % 2 === 0 ? `${no}. ` : i === 0 ? `${no}… ` : '';
    return `${prefix}${formatSan(san, locale)}`;
  }).join(' ');
  return (
    <section aria-label={t('playPanel')} data-play className="flex flex-col gap-2 rounded-card bg-card p-3 shadow-card">
      <p role="status" aria-live="polite" className="text-lg font-black">{text}</p>
      {play.failed && <Button onPress={play.retry}>{t('playRetry')}</Button>}
      <div className="grid grid-cols-3 gap-2">
        <Button tone="quiet" className="w-full" isDisabled={g.fens.length === 1} onPress={play.undo}>{t('playUndo')}</Button>
        <Button tone="quiet" className="w-full" isDisabled={g.fens.length === 1} onPress={play.restart}>{t('playRestart')}</Button>
        <Button tone="quiet" className="w-full" onPress={play.stop}>{t('playStop')}</Button>
      </div>
      {(extra || moves) && <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        {extra}
        {moves && <p aria-label={t('playMoves')} className="font-bold text-ink-soft">{moves}</p>}
      </div>}
    </section>
  );
}
