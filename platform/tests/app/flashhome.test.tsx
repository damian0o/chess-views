// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { SET_ORDER } from '@core/flash/index';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);
const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };
const NAMES = ['Król sam', 'Jedna bierka', 'Dwie i trzy bierki', 'Pozycje z lekcji', 'Hetman i król na króla', 'Wieża i król na króla', 'Pionek i król na króla', 'Wygrana czy remis?'];

describe('Błysk set list', () => {
  test('home has a Błysk card that opens /flash', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/home' });
    fireEvent.click(within(await screen.findByRole('article', { name: 'Błysk' })).getByRole('button'));
    await waitFor(() => expect(history.at(-1)).toBe('/flash'));
  });
  test('lists the sets in order; a new player gets Król sam recommended at 2 s', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/flash' });
    const arts = await screen.findAllByRole('article');
    expect(arts.map((a) => a.getAttribute('aria-label'))).toEqual(NAMES);
    expect(SET_ORDER).toHaveLength(8);
    const king = screen.getByRole('article', { name: 'Król sam' });
    expect(within(king).getByText('Polecane')).toBeTruthy();
    expect(within(king).getByText('Błysk: 2 s')).toBeTruthy();
    expect(screen.getAllByText('Polecane')).toHaveLength(1);
    expect(within(screen.getByRole('article', { name: 'Wygrana czy remis?' })).getByText('bez błysku')).toBeTruthy();
  });
  test('at 900 ms the recommendation moves on and the time uses a decimal comma', async () => {
    const store = await withPlayer();
    const flash = store.getState().flashState();
    await store.getState().updatePlayer({ flash: { ...flash, sets: { 'king-alone': { ms: 900, bestMs: 900, rounds: 3, stage: 'flash' } } } });
    mount(<AppRoutes />, { store, path: '/flash' });
    const king = await screen.findByRole('article', { name: 'Król sam' });
    expect(within(king).getByText('Błysk: 0,9 s')).toBeTruthy();
    expect(within(king).queryByText('Polecane')).toBeNull();
    expect(within(screen.getByRole('article', { name: 'Jedna bierka' })).getByText('Polecane')).toBeTruthy();
  });
  test('a set opens /flash/<set>', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/flash' });
    fireEvent.click(within(await screen.findByRole('article', { name: 'Jedna bierka' })).getByRole('button', { name: 'Zacznij' }));
    await waitFor(() => expect(history.at(-1)).toBe('/flash/one-piece'));
  });
  test('Końcówki lists the four endgame sets', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/endgames' });
    fireEvent.click(await screen.findByRole('tab', { name: 'Błysk' }));
    const sec = await screen.findByRole('tabpanel', { name: 'Błysk' });
    expect(within(sec).getAllByRole('button')).toHaveLength(4);
    fireEvent.click(within(sec).getByRole('button', { name: 'Pionek i król na króla' }));
    await waitFor(() => expect(history.at(-1)).toBe('/flash/kpk-where'));
  });
});
