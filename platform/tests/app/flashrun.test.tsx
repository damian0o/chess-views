// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';
import { seeded } from '../../src/core/random';

const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };
const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
/** The round is built after the first paint of "Uwaga…" (the next frame). */
const built = () => tick(17);
const cells = () => screen.getAllByRole('gridcell');
const cell = (sq: string) => document.querySelector(`[data-square="${sq}"]`) as HTMLElement;
const pieceCells = () => cells().filter((c) => c.getAttribute('aria-label')!.includes(', '));
const labels = () => pieceCells().map((c) => c.getAttribute('aria-label')!.split(', ')[1]);
/** During the flash: the square of the only piece on the board. */
const kingSquare = () => { const p = pieceCells(); expect(p).toHaveLength(1); return p[0]!.dataset.square!; };

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Błysk: playing a round', () => {
  test('the round is built after "Uwaga…" is on screen, and the 700 ms pause counts from then', async () => {
    const store = await withPlayer();
    const state = vi.fn(store.getState().flashState);
    store.setState({ flashState: state });
    mount(<AppRoutes />, { store, path: '/flash/kpk-where' });
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    expect(state).not.toHaveBeenCalled();
    await built();
    expect(state).toHaveBeenCalled();
    expect(screen.getByText('1/10')).toBeTruthy();
    await tick(699);
    expect(pieceCells()).toHaveLength(0);
    await tick(1);
    expect(pieceCells()).toHaveLength(3);
  });

  test('Król sam: the king flashes for 2 s, then the board is empty and asks "Gdzie stał biały król?"', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash/king-alone' });
    await built();
    let ms = 2000;
    for (let i = 0; i < 10; i++) {
      expect(screen.getByText('Uwaga…')).toBeTruthy();
      expect(pieceCells()).toHaveLength(0);
      expect(screen.getByText(`${i + 1}/10`)).toBeTruthy();
      await tick(700);
      const sq = kingSquare();
      const color = cell(sq).getAttribute('aria-label')!.includes('biały') ? 'biały' : 'czarny';
      if (i === 0) {
        await tick(1999);
        expect(pieceCells()).toHaveLength(1);
        await tick(1);
      } else {
        await tick(ms);
      }
      expect(pieceCells()).toHaveLength(0);
      expect(screen.getByText(`Gdzie stał ${color} król?`)).toBeTruthy();
      fireEvent.click(cell(sq));
      expect(cell(sq).dataset.tap).toBe('right');
      expect(screen.getByText('✓')).toBeTruthy();
      ms = Math.round(ms * 0.85);
      await tick(600);
    }
    expect(screen.getByText('10 z 10')).toBeTruthy();
    expect(screen.getByText('Błysk: 0,4 s')).toBeTruthy();
    expect(screen.getByText('Najlepszy: 0,4 s')).toBeTruthy();
    await act(async () => { await vi.waitFor(() => expect(store.getState().player?.flash?.round).toBe(1)); });
    expect(store.getState().player?.flash?.sets['king-alone']?.rounds).toBe(1);
    // Jeszcze raz starts a new round at task 1.
    fireEvent.click(screen.getByRole('button', { name: 'Jeszcze raz' }));
    await built();
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    expect(screen.getByText('1/10')).toBeTruthy();
  });

  test('a wrong tap shows the position again with the square framed, and Dalej goes on', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash/king-alone' });
    await built();
    await tick(700);
    const sq = kingSquare();
    await tick(2000);
    const wrong = sq === 'a1' ? 'h8' : 'a1';
    fireEvent.click(cell(wrong));
    expect(cell(wrong).dataset.tap).toBe('wrong');
    expect(cell(sq).dataset.focus).toBe('true');
    expect(cell(sq).getAttribute('aria-label')).toMatch(new RegExp(`^${sq}, (biały|czarny) król$`));
    await tick(5000);
    expect(screen.getByRole('button', { name: 'Dalej' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dalej' }));
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    expect(screen.getByText('2/10')).toBeTruthy();
    await tick(700);
    await tick(2500);   // the wrong answer made the flash longer (2500 ms)
    expect(screen.getByText(/^Gdzie stał (biały|czarny) król\?$/)).toBeTruthy();
  });

  test('taps during "Uwaga…" and the flash are ignored', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash/king-alone' });
    await built();
    fireEvent.click(cell('e4'));
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    await tick(700);
    const sq = kingSquare();
    fireEvent.click(cell(sq));
    fireEvent.click(cell(sq === 'a1' ? 'h8' : 'a1'));
    expect(cells().some((c) => c.dataset.tap)).toBe(false);
    expect(screen.queryByText('✓')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Dalej' })).toBeNull();
    await tick(2000);
    expect(screen.getByText(/^Gdzie stał (biały|czarny) król\?$/)).toBeTruthy();
    expect(screen.getByText('1/10')).toBeTruthy();
  });

  test('Wygrana czy remis? in the judge stage shows the position until the answer, with two buttons and whose move it is', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash/win-or-draw' });
    await built();
    expect(screen.getByText(/^Ruch (białych|czarnych)$/)).toBeTruthy();
    await tick(700);
    expect(screen.getByText('Wygrana czy remis?', { selector: 'p' })).toBeTruthy();
    const shown = labels();
    expect(shown.length).toBe(3);
    await tick(20000);
    expect(labels()).toEqual(shown);
    expect(screen.getByText(/^Ruch (białych|czarnych)$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remis' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Wygrana' }));
    expect(screen.queryByText('✓') ?? screen.queryByRole('button', { name: 'Dalej' })).toBeTruthy();
    // Right: the buttons go; wrong: they stay, disabled, next to Dalej.
    expect((screen.queryByRole('button', { name: 'Wygrana' }) as HTMLButtonElement | null)?.disabled ?? true).toBe(true);
  });

  test('a wrong Wygrana czy remis? shows the right answer and both buttons, the chosen one marked wrong', async () => {
    const store = await withPlayer();
    vi.spyOn(Math, 'random').mockImplementation(seeded(11));
    mount(<AppRoutes />, { store, path: '/flash/win-or-draw' });
    await built();
    const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
    const seen = new Set<string>();
    for (let i = 0; i < 10 && seen.size < 2; i++) {
      await tick(700);
      const choice = seen.has('Wygrana') ? 'Remis' : 'Wygrana';
      fireEvent.click(button(choice));
      if (screen.queryByText('✓')) { await tick(600); continue; }
      seen.add(choice);
      const other = choice === 'Wygrana' ? 'Remis' : 'Wygrana';
      const told = screen.getByText(choice === 'Wygrana' ? 'To był remis.' : 'To była wygrana.');
      expect(told.className).toContain('text-good');
      expect(button(choice).disabled).toBe(true);
      expect(button(other).disabled).toBe(true);
      expect(button(choice).dataset.mark).toBe('wrong');
      expect(button(other).dataset.mark).toBe('right');
      fireEvent.click(button('Dalej'));
    }
    expect([...seen].sort()).toEqual(['Remis', 'Wygrana']);
  });

  test('the board after the flash renders without a king', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash/kqk-where' });
    await built();
    expect(screen.getByText('Ruch czarnych')).toBeTruthy();
    await tick(700);
    expect(labels().sort()).toEqual(['biały hetman', 'biały król', 'czarny król']);
    await tick(2000);
    expect(screen.getByText('Gdzie stał czarny król?')).toBeTruthy();
    expect(labels().sort()).toEqual(['biały hetman', 'biały król']);
    expect(screen.getByText('Ruch czarnych')).toBeTruthy();
  });

  test('leaving halfway saves nothing', async () => {
    const store = await withPlayer();
    const { history, navigate } = mount(<AppRoutes />, { store, path: '/flash/king-alone' });
    await built();
    let ms = 2000;
    for (let i = 0; i < 3; i++) {
      await tick(700);
      const sq = kingSquare();
      await tick(ms);
      fireEvent.click(cell(sq));
      ms = Math.round(ms * 0.85);
      await tick(600);
    }
    expect(screen.getByText('4/10')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Błysk' }));
    expect(history.at(-1)).toBe('/flash');
    await act(async () => { await Promise.resolve(); });
    expect(store.getState().flashState().round).toBe(0);
    expect(store.getState().flashState().sets['king-alone']).toBeUndefined();
    act(() => navigate('/flash/king-alone'));
    await built();
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    expect(screen.getByText('1/10')).toBeTruthy();
  });

  test('only Pozycje z lekcji builds the lesson content', async () => {
    const store = await withPlayer();
    const content = vi.fn(store.getState().flashContent);
    store.setState({ flashContent: content });
    mount(<AppRoutes />, { store, path: '/flash/king-alone' });
    await built();
    expect(screen.getByText('Uwaga…')).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
    cleanup();
    mount(<AppRoutes />, { store, path: '/flash/lesson-positions' });
    await built();
    expect(content).toHaveBeenCalled();
  });

  test('a set with no tasks yet says so instead of leaving', async () => {
    const store = await withPlayer();
    store.setState({ flashContent: () => ({ positions: [] }) });
    const { history } = mount(<AppRoutes />, { store, path: '/flash/lesson-positions' });
    await built();
    expect(history.at(-1)).toBe('/flash/lesson-positions');
    expect(screen.getByText('Na razie nie ma tu zadań.')).toBeTruthy();
    await tick(5000);
    expect(screen.getByText('Na razie nie ma tu zadań.')).toBeTruthy();
    expect(screen.queryByText('Uwaga…')).toBeNull();
  });

  test('an unknown set goes back to the list', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/flash/nope' });
    expect(history.at(-1)).toBe('/flash');
  });
});
