import type { Cell } from '@core/analysis';
import type { Locale } from '@core/types';

const LETTERS: Record<Locale, Record<string, string>> = {
  pl: { k: 'K', q: 'H', r: 'W', b: 'G', n: 'S', p: 'p' },
  en: { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'p' },
};

/** A piece as its letter in the player's language: white in a light circle, black in a dark one. */
export function Letter({ cell, locale }: { cell: Pick<Cell, 'type' | 'color'>; locale: Locale }) {
  const white = cell.color === 'w';
  return (
    <span aria-hidden="true" data-letter={cell.color}
      className={`relative z-10 grid aspect-square w-[70%] place-items-center rounded-full border-2 font-black leading-none text-[min(5vw,1.5rem)] ${white ? 'border-board-ink bg-white text-board-ink' : 'border-white bg-board-ink text-white'}`}>
      {LETTERS[locale][cell.type]}
    </span>
  );
}
