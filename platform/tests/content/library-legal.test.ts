import { describe, expect, test } from 'vitest';
import { LIBRARY as BY_LOCALE } from '../../src/app/content';

const LIBRARY = BY_LOCALE.pl;
import { isJudgeable, loadGame } from '@core/chess/rules';
import { t } from '@core/i18n/index';
import type { Fen } from '@core/types';

/** Legal: the side not to move is not in check. A mate or a stalemate on the board is fine. */
const legal = (fen: Fen) => isJudgeable(fen) || ['mate', 'stalemate'].includes(loadGame({ kind: 'fen', fen }).status());

describe('library positions', () => {
  test('every position given as a FEN is legal', () => {
    const bad = LIBRARY.filter((e) => e.source.kind === 'fen' && !legal(e.source.fen)).map((e) => e.id);
    expect(bad).toEqual([]);
  });
  test('the two mates open on the box and the king houses', () => {
    for (const id of ['queen-mate', 'rook-mate', 'queen-rook-mate']) expect(LIBRARY.find((e) => e.id === id)?.look).toEqual({ pieces: 'pieces', strategy: 'kings', box: true });
  });
});

test('the queen traps share a tag, and every tag has a name in both languages', () => {
  expect(LIBRARY.filter((e) => e.tags.includes('queen trap'))).toHaveLength(8);
  for (const loc of ['pl', 'en'] as const) {
    const names = JSON.parse(t(loc, 'tagNames')) as Record<string, string>;
    expect([...new Set(LIBRARY.flatMap((e) => e.tags))].filter((tag) => !names[tag]), loc).toEqual([]);
  }
});
