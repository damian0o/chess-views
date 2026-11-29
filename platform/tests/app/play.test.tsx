// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { EngineProvider } from '../../src/app/engine';
import type { WorkerLike } from '@core/engine/wasm';
import { loadGame } from '@core/chess/rules';
import type { Fen } from '@core/types';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);
const QUEEN = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1';
const ROOK = '8/8/8/3k4/8/8/8/R3K3 w - - 0 1';

/** Workers whose first one fails on its first search; later ones answer like `firstMove`. */
function failsOnce(): () => WorkerLike {
  let n = 0;
  return () => {
    const w = firstMove();
    if (n++ > 0) return w;
    const post = w.postMessage.bind(w);
    w.postMessage = (cmd: string) => { if (cmd.startsWith('go')) setTimeout(() => w.onerror?.(new Error('boom') as never), 0); else post(cmd); };
    return w;
  };
}
/** An engine that answers every search with the first legal move of the position it was given. */
function firstMove(calls: string[] = []): WorkerLike {
  let fen = '';
  const w: WorkerLike = { onmessage: null, onerror: null, postMessage(cmd: string) {
    if (cmd.startsWith('position fen ')) fen = cmd.slice(13);
    let out: string[] = [];
    if (cmd === 'uci') out = ['uciok'];
    else if (cmd === 'isready') out = ['readyok'];
    else if (cmd.startsWith('go')) {
      calls.push(fen);
      const m = loadGame({ kind: 'fen', fen: fen as Fen }).legalMoves(fen as Fen)[0]!;
      const uci = `${m.from}${m.to}${m.promotion ?? ''}`;
      out = [`info depth 12 multipv 1 score cp 900 pv ${uci}`, `bestmove ${uci}`];
    }
    for (const l of out) setTimeout(() => w.onmessage?.({ data: l }), 0);
  }, terminate() {} };
  return w;
}
const cell = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
const tap = (...sqs: string[]) => { for (const sq of sqs) fireEvent.click(cell(sq)); };
const moves = () => screen.queryByLabelText('Ruchy w tej grze')?.textContent ?? '';
const open = async (query: Record<string, string>, calls: string[] = [], factory: () => WorkerLike = () => firstMove(calls)) => {
  const store = makeStore(); await store.getState().addPlayer({ name: 'Ola' });
  const m = mount(<EngineProvider workerFactory={factory}><AppRoutes /></EngineProvider>, { store, path: `/board?${new URLSearchParams(query).toString()}` });
  await screen.findByRole('grid');
  return m;
};

describe('playing against the computer', () => {
  test('the child moves, the computer answers, and it is the child\'s move again', async () => {
    const m = await open({ fen: QUEEN });
    const before = m.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4');
    expect(screen.getByText('Komputer myśli…')).toBeTruthy();
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.', {}, { timeout: 2000 });
    expect(moves()).toMatch(/^1\. Hd4\+ K\S+$/);
    expect(cell('d4').getAttribute('aria-label')).toBe('d4, biały hetman');
    expect(m.history.length).toBe(before);   // the game never reaches the address
  });
  test('taps while the computer thinks are ignored', async () => {
    await open({ fen: QUEEN });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4', 'd4', 'd5');
    expect(moves()).toBe('1. Hd4+');
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.', {}, { timeout: 2000 });
    expect(cell('d4').getAttribute('aria-label')).toBe('d4, biały hetman');
  });
  test('taking back while the computer thinks drops its late reply', async () => {
    await open({ fen: QUEEN });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4');
    fireEvent.click(screen.getByRole('button', { name: 'Cofnij' }));
    await act(() => new Promise((r) => setTimeout(r, 700)));
    expect(moves()).toBe('');
    expect(cell('d1').getAttribute('aria-label')).toBe('d1, biały hetman');
    expect(screen.getByText('Twój ruch: dotknij bierki, potem pola.')).toBeTruthy();
  });
  test('ending the game shows the position again, with its moves controls', async () => {
    await open({ fen: QUEEN });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4');
    fireEvent.click(screen.getByRole('button', { name: 'Zakończ' }));
    await act(() => new Promise((r) => setTimeout(r, 700)));
    expect(cell('d1').getAttribute('aria-label')).toBe('d1, biały hetman');
    expect(screen.queryByLabelText('Gra z komputerem')).toBeNull();
    expect(screen.getByRole('button', { name: 'Zagraj z komputerem' })).toBeTruthy();
  });
  test('a mating move ends the game with no question to the engine', async () => {
    const calls: string[] = [];
    await open({ fen: '7k/8/6K1/8/8/8/8/3Q4 w - - 0 1' }, calls);
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd8');
    expect(await screen.findByText('Mat! Brawo, wygrywasz.')).toBeTruthy();
    expect(calls).toEqual([]);
  });
  test('when the computer fails, its pieces cannot be picked, and Spróbuj jeszcze raz starts a new engine', async () => {
    await open({ fen: QUEEN }, [], failsOnce());
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd3');
    expect(await screen.findByText('Komputer nie odpowiada.', {}, { timeout: 2000 })).toBeTruthy();
    tap('e5');
    expect(document.querySelector('[data-tap]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj jeszcze raz' }));
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.', {}, { timeout: 2000 });
    expect(moves()).toMatch(/^1\. Hd3 K\S+$/);
  });
  test('a picked piece is let go when the game ends', async () => {
    await open({ fen: QUEEN });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1');
    expect(cell('d1').getAttribute('data-tap')).toBe('right');
    fireEvent.click(screen.getByRole('button', { name: 'Zakończ' }));
    expect(document.querySelector('[data-tap]')).toBeNull();
  });
  test('the game\'s controls sit in one row right under the board, with the box count', async () => {
    await open({ fen: QUEEN, box: '1' });
    const board = document.querySelector('[data-board]')!;
    const start = screen.getByRole('button', { name: 'Zagraj z komputerem' });
    expect(board.nextElementSibling?.contains(start)).toBe(true);
    fireEvent.click(start);
    const row = board.nextElementSibling!;
    for (const name of ['Cofnij', 'Od nowa', 'Zakończ']) expect(row.contains(screen.getByRole('button', { name }))).toBe(true);
    expect(row.contains(screen.getByRole('status'))).toBe(true);
    expect(row.contains(document.querySelector('[data-box-count]'))).toBe(true);
  });
  test('a position with no move offers no game', async () => {
    await open({ fen: '8/8/8/8/8/4k3/4p3/4K3 w - - 0 1' });
    expect(screen.queryByRole('button', { name: 'Zagraj z komputerem' })).toBeNull();
  });
});

describe('the box under the board', () => {
  test('an old strategy=box link marks the box, fences it and counts its squares', async () => {
    await open({ fen: ROOK, strategy: 'box' });
    expect(document.querySelectorAll('[data-box]')).toHaveLength(48);
    // The fence: one edge per side of a box square that borders a square outside it or the board's edge.
    expect(document.querySelectorAll('[data-fence]').length).toBe(32);
    expect(screen.getByText('Pudełko: 48 pól')).toBeTruthy();
  });
  test('the box shrinks as the game goes on', async () => {
    await open({ fen: QUEEN, box: '1', strategy: 'kings' });
    const start = document.querySelectorAll('[data-box]').length;
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4');
    await waitFor(() => expect(document.querySelectorAll('[data-box]').length).toBeLessThan(start));
  });
  test('no lone king: the line says so', async () => {
    await open({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', box: '1' });
    expect(screen.getByText('Pudełko działa, gdy jedna strona ma samego króla.')).toBeTruthy();
  });
});
