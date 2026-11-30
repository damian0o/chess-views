// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { infoFromSan, moveInfo, splitMoves } from '../src/core/moveinfo';
import type { Fen } from '../src/core/types';

describe('a move as pictures', () => {
  test('from a position: the piece, from, to, what it takes, check', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 2 3' as Fen;
    expect(moveInfo(fen, 'Qxf7#')).toEqual({ color: 'w', piece: 'q', from: 'h5', to: 'f7', captured: 'p', check: false, mate: true });
    expect(moveInfo(fen, 'Bb5')).toMatchObject({ piece: 'b', from: 'c4', to: 'b5' });
  });
  test('a sentence may name the other side\'s move; castling and en passant are known', () => {
    const fen = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' as Fen;
    expect(moveInfo(fen, 'Ke6')).toMatchObject({ color: 'b', piece: 'k', from: 'e5', to: 'e6' });
    expect(moveInfo('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' as Fen, 'O-O')).toMatchObject({ piece: 'k', castle: 'k', to: 'g1' });
    expect(moveInfo('8/8/8/3Pp3/8/8/8/K6k w - e6 0 1' as Fen, 'dxe6')).toMatchObject({ piece: 'p', captured: 'p', to: 'e6' });
  });
  test('from SAN alone', () => {
    expect(infoFromSan('Qxe7+')).toEqual({ color: 'w', piece: 'q', to: 'e7', check: true, mate: false, takes: true });
    expect(infoFromSan('e8=Q', 'w')).toMatchObject({ piece: 'p', promotion: 'q' });
    expect(infoFromSan('O-O-O', 'b')).toMatchObject({ castle: 'q', to: 'c8' });
    expect(infoFromSan('hello')).toBeNull();
  });
  test('moves inside a Polish sentence; bare squares and words stay text', () => {
    const parts = splitMoves('Tak: po Hd3 pudełko ma 16 pól, a Kxf7 bije. Pole f7 i e4 to pola. Hetman, Sc6+ i exd5.', 'pl');
    expect(parts.filter((p) => typeof p !== 'string')).toEqual([
      { san: 'Qd3', raw: 'Hd3' }, { san: 'Kxf7', raw: 'Kxf7' }, { san: 'Nc6+', raw: 'Sc6+' }, { san: 'exd5', raw: 'exd5' },
    ]);
    expect(parts.filter((p) => typeof p === 'string').join('')).toBe('Tak: po  pudełko ma 16 pól, a  bije. Pole f7 i e4 to pola. Hetman,  i .');
    expect(splitMoves('Qxe7, O-O', 'en').filter((p) => typeof p !== 'string')).toEqual([{ san: 'Qxe7', raw: 'Qxe7' }, { san: 'O-O', raw: 'O-O' }]);
  });
});

describe('moves as pictures in lesson text', () => {
  test('check shows only as written', async () => {
    const { render, screen, cleanup } = await import('@testing-library/react');
    const { SanChip } = await import('../src/app/board/MoveChip');
    const { createElement } = await import('react');
    const fen = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1';
    render(createElement(SanChip, { san: 'Qd4', fen }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('biały hetman z d1 na d4');
    cleanup();
    render(createElement(SanChip, { san: 'Qd4+', fen }));
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('biały hetman z d1 na d4 – szach');
    cleanup();
  });
});
