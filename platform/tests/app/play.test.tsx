// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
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
    // The board's row also holds the end-of-game banner and the evaluation bar; the controls come right after it.
    const board = document.querySelector('[data-board]')!.closest('[data-board-row]')!;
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
  test('an old strategy=box link marks the box, draws its walls and counts its squares', async () => {
    await open({ fen: ROOK, strategy: 'box' });
    expect(document.querySelectorAll('[data-box]')).toHaveLength(48);
    // Straight lines where the rook cuts the board, not a stepped fence around the squares.
    expect(document.querySelectorAll('[data-fence]')).toHaveLength(0);
    expect([...document.querySelectorAll('[data-wall]')].map((l) => l.getAttribute('data-wall')).sort()).toEqual(['a1-a8', 'a1-e1']);
    expect(document.querySelector('[data-guard="e1"]')).not.toBeNull();
    expect(screen.getByText('Pudełko: 48 pól')).toBeTruthy();
  });
  test('the holes the white king makes: red dashes past it, an open red escape route, no man\'s land between the kings', async () => {
    await open({ fen: '8/8/8/4k3/8/4K2R/5Q2/8 w - - 0 1', box: '1' });
    expect([...document.querySelectorAll('[data-hole]')].map((l) => l.getAttribute('data-hole')).sort()).toEqual(['e3-a3', 'e3-a7']);
    expect([...document.querySelectorAll('[data-escape]')].map((r) => r.getAttribute('data-escape')).sort()).toEqual(['a3', 'a7', 'b3', 'b6', 'c3', 'c5']);
    // An open square the king can run to, not a striped barrier: a light wash with a dashed frame.
    for (const r of document.querySelectorAll('[data-escape]')) { expect(r.getAttribute('fill')).not.toMatch(/url\(/); expect(r.getAttribute('stroke-dasharray')).toBeTruthy(); }
    expect([...document.querySelectorAll('[data-no-mans-land]')].map((r) => r.getAttribute('data-no-mans-land')).sort()).toEqual(['d4', 'e4', 'f4']);
    expect(document.querySelectorAll('[data-hanging]')).toHaveLength(0);
  });
  test('a hole along the edge: a thin dashed frame with no wash, so the yellow box shows through', async () => {
    await open({ fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', box: '1' });
    expect(document.querySelectorAll('[data-escape]')).toHaveLength(0);
    const gaps = [...document.querySelectorAll('[data-gap]')];
    expect(gaps.map((r) => r.getAttribute('data-gap')).sort()).toEqual(['g1', 'h1']);
    for (const r of gaps) expect(r.getAttribute('fill')).toBe('none');
  });
  test('a piece the lone king can take gets a red ring', async () => {
    await open({ fen: '8/8/8/4k3/4Q3/8/8/4K3 b - - 0 1', box: '1' });
    expect(document.querySelector('[data-hanging="e4"]')).not.toBeNull();
  });
  test('the box shrinks as the game goes on', async () => {
    await open({ fen: QUEEN, box: '1', strategy: 'kings' });
    const start = document.querySelectorAll('[data-box]').length;
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1', 'd4');
    await waitFor(() => expect(document.querySelectorAll('[data-box]').length).toBeLessThan(start));
    // The line says how much the box changed since the child's last turn.
    await waitFor(() => expect(screen.getByText(new RegExp(`^Pudełko: ${start} → \\d+ (pole|pola|pól)$`))).toBeTruthy());
  });
  test('no lone king: the line says so', async () => {
    await open({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', box: '1' });
    expect(screen.getByText('Pudełko działa, gdy jedna strona ma samego króla.')).toBeTruthy();
  });
});

describe('seeing the pick and the houses', () => {
  test('a picked piece gets a ring on top of every drawing, and dots on the squares it can go to', async () => {
    await open({ fen: QUEEN, box: '1', strategy: 'kings' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('e1');
    expect(document.querySelector('[data-picked="e1"]')).not.toBeNull();
    expect([...document.querySelectorAll('[data-target]')].map((d) => d.getAttribute('data-target')).sort()).toEqual(['d2', 'e2', 'f1', 'f2']);
    // A ring in its own layer above the box and the houses, not a square shadow they can cover.
    expect(document.querySelector('[data-picked="e1"]')!.closest('svg')!.getAttribute('class')).toMatch(/z-\[25\]/);
  });
  test('each king\'s house is one area with one outline, not a frame on every square', async () => {
    await open({ fen: QUEEN, strategy: 'kings' });
    expect(document.querySelectorAll('[data-house-area]')).toHaveLength(2);
    expect(document.querySelector('[data-house-area="w"]')).not.toBeNull();
    expect(cell('d2').className).not.toMatch(/inset_0_0_0_3px/);
    expect(cell('d2').getAttribute('data-house')).toBe('w');
  });
});

describe('the box hints under the board', () => {
  const PUSH = '8/5k2/8/3Q4/8/8/8/4K3 b - - 0 1';
  test('three switches sit by the box count; Kierunek draws an arrow to the edge, Twój król the squares for the white king', async () => {
    await open({ fen: PUSH, box: '1' });
    const sw = (name: string) => screen.getByRole('button', { name });
    for (const n of ['Kierunek', 'Ile mniej', 'Twój król', 'Pat', 'Mat']) expect(sw(n).getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('[data-push]')).toBeNull();
    fireEvent.click(sw('Kierunek'));
    expect(document.querySelector('[data-push]')?.getAttribute('data-push')).toBe('f7-f8');
    expect(sw('Kierunek').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(sw('Twój król'));
    // Ghosts of the white king on its best next steps (here: up to the king, without blocking the queen).
    expect(document.querySelectorAll('[data-king-spot]').length).toBeGreaterThan(0);
    for (const g of document.querySelectorAll('[data-king-spot]')) expect(['d1', 'd2', 'e2', 'f2', 'f1']).toContain(g.getAttribute('data-king-spot'));
  });
  test('no switches without the box', async () => {
    await open({ fen: PUSH });
    expect(screen.queryByRole('button', { name: 'Kierunek' })).toBeNull();
  });
  test('Ile mniej: a picked piece\'s dots say how much the box shrinks, and warn about a hanging queen', async () => {
    await open({ fen: QUEEN, box: '1', gain: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('d1');
    // A number on every dot; a move that leaves the queen to be taken has its number in red.
    expect(document.querySelector('[data-gain="d5"]')?.textContent).toMatch(/^[−+]?\d+$/);
    expect(document.querySelector('[data-gain="d5"]')?.getAttribute('fill')).toBe('#dc2626');
    expect(document.querySelector('[data-gain="d3"]')?.textContent).toMatch(/^−\d+$/);
  });
  // The user's board: queen e7, king f5 against king h5. Qh7 and Qg5 are mate, Qf6 is stalemate.
  const NEAR = '8/4Q3/8/5K1k/8/8/8/8 w - - 0 1';
  test('Mat is its own switch: off, a mating move shows a number; on, it says Mat', async () => {
    await open({ fen: NEAR, box: '1', gain: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('e7');
    expect(document.querySelector('[data-gain="h7"]')?.textContent).toBe('−2');
    fireEvent.click(screen.getByRole('button', { name: 'Mat' }));   // the queen stays picked
    expect(document.querySelector('[data-gain="h7"]')?.textContent).toBe('Mat');
    expect(document.querySelector('[data-gain="g5"]')?.textContent).toBe('Mat');
  });
  test('stalemate is its own switch: off, the dot shows a number; on, it says Pat', async () => {
    await open({ fen: NEAR, box: '1', gain: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('e7');
    expect(document.querySelector('[data-gain="f6"]')?.textContent).toBe('−1');
    fireEvent.click(screen.getByRole('button', { name: 'Pat' }));   // the queen stays picked
    expect(document.querySelector('[data-gain="f6"]')?.textContent).toBe('Pat');
  });
});

describe('the end of the game is plain to see', () => {
  const NEAR = '8/4Q3/8/5K1k/8/8/8/8 w - - 0 1';
  test('a mate puts a big banner on the board with Zagraj jeszcze raz, and the box line says it is closed', async () => {
    await open({ fen: NEAR, box: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    expect(document.querySelector('[data-game-end]')).toBeNull();
    tap('e7', 'h7');
    const banner = await waitFor(() => { const b = document.querySelector('[data-game-end]'); expect(b).not.toBeNull(); return b!; });
    expect(banner.getAttribute('data-game-end')).toBe('won');
    expect(banner.textContent).toContain('Mat! Brawo, wygrywasz.');
    expect(screen.getByText('Mat! Pudełko zamknięte.')).toBeTruthy();
    fireEvent.click(within(banner as HTMLElement).getByRole('button', { name: 'Zagraj jeszcze raz' }));
    await waitFor(() => expect(document.querySelector('[data-game-end]')).toBeNull());
    expect(screen.getByText('Twój ruch: dotknij bierki, potem pola.')).toBeTruthy();
  });
});

describe('a mate in one beats the other hints', () => {
  const M1 = '3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1';
  test('Twój król steps aside and the line under the board says there is a mate', async () => {
    await open({ fen: M1, box: '1', opp: '1' });
    expect(document.querySelectorAll('[data-king-spot]')).toHaveLength(0);
    expect(screen.getByText('Jest mat w jednym ruchu. Znajdziesz go?')).toBeTruthy();
    expect(document.querySelector('[data-mate-move]')).toBeNull();
  });
  test('with Mat on, the mating square shows a faint queen', async () => {
    await open({ fen: M1, box: '1', mate: '1' });
    expect(document.querySelector('[data-mate-move="d7"]')).not.toBeNull();
  });
});

describe('Plan: the engine\'s next moves on the board', () => {
  test('numbered steps and a line under the board; nothing without the switch', async () => {
    await open({ fen: QUEEN, box: '1' });
    expect(document.querySelector('[data-plan-step]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Plan' }));
    // The fake engine answers with the first legal move: one step, by the queen or the king.
    await waitFor(() => expect(document.querySelector('[data-plan-step="1"]')).not.toBeNull());
    // Only the first move on the board; the plan in words under it.
    expect(document.querySelectorAll('[data-plan-step]')).toHaveLength(1);
    expect(document.querySelector('[data-plan-line]')?.textContent).toMatch(/^Plan: 1\. /);
    expect(screen.getByText(/^(Teraz hetman: zmniejsz pudełko\.|Hetman trzyma pudełko: teraz idź królem\.)$/)).toBeTruthy();
  });
});

describe('better move hints', () => {
  const R = '8/8/8/2k5/R7/8/8/4K3 w - - 0 1';
  /** An engine that says the side to move is mated in 2, whatever it is given. */
  const matedIn2 = (): WorkerLike => {
    const w: WorkerLike = { onmessage: null, onerror: null, postMessage(cmd: string) {
      const out = cmd === 'uci' ? ['uciok'] : cmd === 'isready' ? ['readyok'] : cmd.startsWith('go') ? ['info depth 12 multipv 1 score mate -2 pv a1a2', 'bestmove a1a2'] : [];
      for (const l of out) setTimeout(() => w.onmessage?.({ data: l }), 0);
    }, terminate() {} };
    return w;
  };
  test('⚠ on a dot whose piece the lone king can attack next move', async () => {
    await open({ fen: R, box: '1', gain: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('a4');
    expect(document.querySelector('[data-gain="e4"]')?.textContent).toContain('⚠');
    expect(document.querySelector('[data-gain="h4"]')?.textContent).not.toContain('⚠');
  });
  test('Mat za (tablice): exact mate in N on every dot, from the app\'s own table', async () => {
    await open({ fen: R, box: '1', gain: '1', dtm: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('a4');
    // From the table: Re4 shrinks the box most but mates later than the best rook moves.
    await waitFor(() => expect(document.querySelector('[data-dtm="e4"]')?.textContent).toMatch(/^📖\d+$/), { timeout: 5000 });
    expect(document.querySelector('[data-gain="e4"]')?.textContent).toMatch(/^−\d+⚠$/);   // Ile mniej stays above the dot
    const n = (sq: string) => Number(document.querySelector(`[data-dtm="${sq}"]`)!.textContent!.match(/\d+/)![0]);
    expect(n('e4')).toBeGreaterThanOrEqual(14);
  });
  test('Mat za (silnik): each dot asks the engine and says M3', async () => {
    await open({ fen: R, box: '1', gain: '1', dtme: '1' }, [], matedIn2);
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('a4');
    await waitFor(() => expect(document.querySelector('[data-dtme="h4"]')?.textContent).toBe('⚙3'));
  });
  test('Mat za: tablice and silnik together: both numbers under each dot, side by side', async () => {
    await open({ fen: R, box: '1', dtm: '1', dtme: '1' }, [], matedIn2);
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('a4');
    await waitFor(() => expect(document.querySelector('[data-dtme="h4"]')?.textContent).toBe('⚙3'), { timeout: 10000 });
    await waitFor(() => expect(document.querySelector('[data-dtm="h4"]')?.textContent).toMatch(/^📖\d+$/), { timeout: 10000 });
    expect(document.querySelector('[data-gain="h4"]')).toBeNull();   // Ile mniej is off
  }, 20000);
  test('Twój król says how many moves the king needs to help', async () => {
    await open({ fen: R, box: '1', opp: '1' });
    expect(screen.getByText('Biały król potrzebuje 2 ruchów, żeby pomóc.')).toBeTruthy();
  });
});

describe('Obszary: areas as in go', () => {
  test('a picker option in the Strategia row; the board shows the areas and the line counts them', async () => {
    await open({ fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', strategy: 'areas' });
    expect(document.querySelector('[data-layer="areas"]')).not.toBeNull();
    expect(document.querySelector('[data-area-owner="w"][data-area-square="e4"]')).not.toBeNull();
    expect(document.querySelector('[data-area-owner="b"][data-area-square="e5"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-area-border]').length).toBeGreaterThan(0);
    expect(screen.getByText(/^Białe: \d+ · Czarne: \d+ · Sporne: \d+$/)).toBeTruthy();
  });
});

describe('Mur: the wall the pieces build together', () => {
  test('the squares just outside the box that shut the king in get bricks; the white king and the queen join up', async () => {
    // The user's board: queen f2, rook h3, king d3 against king e6.
    await open({ fen: '8/8/4k3/8/8/3K3R/5Q2/8 w - - 0 1', box: '1', wall: '1' });
    const bricks = [...document.querySelectorAll('[data-wall-square]')].map((e) => e.getAttribute('data-wall-square'));
    expect(bricks).toContain('e4');   // the king's house
    expect(bricks).toContain('f6');   // the queen's file
    expect(bricks).not.toContain('e6');
  });
});

describe('Litery: pieces as letters, next to Klocki', () => {
  test('the Bierki row has Litery after Klocki; the board shows Polish letters, white and black told apart', async () => {
    await open({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', pieces: 'letters' });
    const ids = [...document.querySelectorAll('[data-option]')].map((o) => o.getAttribute('data-option'));
    expect(ids.slice(0, 4)).toEqual(['pieces', 'blocks', 'letters', 'hidden']);
    expect(document.querySelector('[data-square="e1"] [data-letter]')?.textContent).toBe('K');
    expect(document.querySelector('[data-square="e1"] [data-letter]')?.getAttribute('data-letter')).toBe('w');
    expect(document.querySelector('[data-square="d8"] [data-letter]')?.textContent).toBe('H');
    expect(document.querySelector('[data-square="d8"] [data-letter]')?.getAttribute('data-letter')).toBe('b');
    expect(document.querySelector('[data-square="g1"] [data-letter]')?.textContent).toBe('S');
    expect(document.querySelector('[data-square="e2"] [data-letter]')?.textContent).toBe('p');
    expect(document.querySelectorAll('[data-board] img')).toHaveLength(0);
    // The square still says what stands on it.
    expect(screen.getByRole('gridcell', { name: /^e1, biały król/ })).toBeTruthy();
  });
});

describe('the preview: the board after a move, nothing played', () => {
  test('a right click on a piece offers the preview; a dot shows the box after that move; Zamknij brings the board back', async () => {
    await open({ fen: QUEEN, box: '1' });
    const count = () => document.querySelector('[data-box-count]')!.textContent;
    const start = count()!;
    expect(start).toMatch(/^Pudełko: \d+ pól$/);
    fireEvent.contextMenu(cell('d1'));
    fireEvent.click(screen.getByRole('button', { name: 'Podgląd' }));
    expect(screen.getByText('Podgląd: stuknij kropkę, a zobaczysz planszę po tym ruchu.')).toBeTruthy();
    tap('d4');
    expect(screen.getByRole('img', { name: 'biały hetman z d1 na d4 – szach' })).toBeTruthy();
    expect(cell('d4').getAttribute('aria-label')).toBe('d4, biały hetman');
    expect(count()).toMatch(new RegExp(`^${start.replace(' pól', '')} → \\d+ (pole|pola|pól)$`));
    expect(moves()).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Zamknij podgląd' }));
    expect(cell('d1').getAttribute('aria-label')).toBe('d1, biały hetman');
    expect(count()).toBe(start);
  });
  test('in a game, Zagraj ten ruch plays the previewed move', async () => {
    await open({ fen: QUEEN, box: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    fireEvent.contextMenu(cell('d1'));
    fireEvent.click(screen.getByRole('button', { name: 'Podgląd' }));
    tap('d4');
    expect(moves()).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj ten ruch' }));
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.', {}, { timeout: 2000 });
    expect(moves()).toMatch(/^1\. Hd4\+ K\S+$/);
    expect(screen.queryByText(/^Podgląd:/)).toBeNull();
  });
  test('a long press offers the preview and its tap is swallowed; an empty square offers nothing', async () => {
    await open({ fen: QUEEN });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    fireEvent.contextMenu(cell('a5'));
    expect(screen.queryByRole('button', { name: 'Podgląd' })).toBeNull();
    vi.useFakeTimers();
    try {
      fireEvent.pointerDown(cell('d1'), { button: 0, clientX: 10, clientY: 10 });
      act(() => { vi.advanceTimersByTime(500); });
      fireEvent.pointerUp(cell('d1'));
      fireEvent.click(cell('d1'));
    } finally { vi.useRealTimers(); }
    expect(screen.getByRole('button', { name: 'Podgląd' })).toBeTruthy();
    // The swallowed tap picked nothing: no ring on d1.
    expect(cell('d1').getAttribute('data-tap')).toBeNull();
  });
});

describe('mate tasks: a try is saved with its eksp', () => {
  const MATE_IN_ONE = 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1';
  test('task=<entry> starts the game at once; a mate is saved with its eksp and told on the banner', async () => {
    const m = await open({ fen: MATE_IN_ONE, box: '1', task: 'queen-mate' });
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Mat hetmanem/);
    tap('h2', 'h8');
    expect(await screen.findByText('+15 eksp · Mat w 1 ruchu (idealnie 1)')).toBeTruthy();
    const st = m.store.getState().player!.stats;
    expect(st.xp).toBe(15);
    expect(st.tasks['queen-mate']).toEqual([expect.objectContaining({ result: 'mate', moves: 1, ideal: 1, undos: 0 })]);
    // Losowa: a new random start of the same task.
    fireEvent.click(screen.getByRole('button', { name: 'Losowa' }));
    await waitFor(() => expect(m.history.at(-1)).toMatch(/[?&]task=queen-mate$|^\/board\?fen=/));
  });
  test('with hints on, the eksp is smaller and the banner says so', async () => {
    const m = await open({ fen: MATE_IN_ONE, box: '1', gain: '1', task: 'queen-mate' });
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.');
    tap('h2', 'h8');
    expect(await screen.findByText('+8 eksp (z podpowiedziami) · Mat w 1 ruchu (idealnie 1)')).toBeTruthy();
    expect(m.store.getState().player!.stats.tasks['queen-mate']).toEqual([expect.objectContaining({ helps: ['gain'] })]);
  });
  test('a game on a board that is not a task saves nothing', async () => {
    const m = await open({ fen: MATE_IN_ONE, box: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    tap('h2', 'h8');
    await screen.findByRole('alert');
    expect(m.store.getState().player!.stats.xp).toBe(0);
  });
});

describe('Silnik during a game', () => {
  test('on the child\'s turn the engine shows its bar and arrows; while the computer thinks, nothing', async () => {
    await open({ fen: QUEEN, engine: '1' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagraj z komputerem' }));
    await waitFor(() => expect(document.querySelector('[data-arrow]')).not.toBeNull());
    expect(screen.getByTestId('eval-white')).toBeTruthy();
    tap('d1', 'd4');
    expect(document.querySelector('[data-arrow]')).toBeNull();
    await screen.findByText('Twój ruch: dotknij bierki, potem pola.', {}, { timeout: 2000 });
    await waitFor(() => expect(document.querySelector('[data-arrow]')).not.toBeNull());
  });
});
