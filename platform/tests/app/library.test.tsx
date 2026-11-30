// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };

describe('positions in a room (the library, now by room)', () => {
  test('Końcówki: 8 positions in Pozycje (the queen mate too); a search for lucena leaves one', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/room/endgames?tab=positions' });
    expect(await screen.findAllByRole('article')).toHaveLength(8);
    expect(screen.getByRole('article', { name: 'Mat hetmanem' })).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Szukaj' }), { target: { value: 'lucena' } });
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
  });
  test('a tag chip filters, and again shows all', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/room/endgames?tab=positions' });
    await screen.findAllByRole('article');
    fireEvent.click(screen.getByRole('button', { name: 'studium', pressed: false }));
    const n = screen.getAllByRole('article').length;
    expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(8);
    fireEvent.click(screen.getByRole('button', { name: 'studium', pressed: true }));
    expect(screen.getAllByRole('article')).toHaveLength(8);
  });
  test("the Opera game in Pozycje opens the free board at the game with its view", async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/games?tab=positions' });
    const card = (await screen.findAllByRole('article')).find((a) => /operze/i.test(a.getAttribute('aria-label') ?? ''))!;
    fireEvent.click(within(card).getByRole('button', { name: 'Otwórz' }));
    await waitFor(() => expect(store.getState().session?.game.length).toBe(33));
    expect(store.getState().session?.look).toEqual({ pieces: 'pieces', moves: 'roads' });
    expect(history.at(-1)).toMatch(/^\/position\/opera-game\?ply=23/);
  });
});

