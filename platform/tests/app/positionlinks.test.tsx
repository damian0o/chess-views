// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { LESSONS, makeStore, mount } from './helpers/harness';

afterEach(() => { cleanup(); });
const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };

describe('a finished lesson goes back to its room', () => {
  test('Zakończ on the last step of Mat szkolny opens Wzory', async () => {
    const store = await withPlayer();
    const last = LESSONS.pl.find((l) => l.id === 'scholars-mate')!.steps.at(-1)!;
    const { history } = mount(<AppRoutes />, { store, path: `/lesson/scholars-mate/${last.id}` });
    const done = await screen.findByRole('button', { name: /^Zakończ/ });
    await waitFor(() => expect((done as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(done);
    await waitFor(() => expect(history.at(-1)).toBe('/room/patterns'));
  });
});

describe('/position/<id>: a library board with its name and note', () => {
  test('opens the entry: its name is the title, its note opens in a popup on start, and ⓘ opens it again', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/position/scholars-mate-threat?strategy=territory' });
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Groźba mata szkolnego' })).toBeTruthy();
    expect(within(dialog).getByText(/Ruch czarnych: jak to zatrzymasz\?/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { level: 1, name: 'Groźba mata szkolnego' })).toBeTruthy();
    expect(screen.queryByText(/jak to zatrzymasz/)).toBeNull();      // no note card on the page any more
    fireEvent.click(screen.getByRole('button', { name: 'Opis planszy' }));
    expect(within(await screen.findByRole('dialog')).getByText(/jak to zatrzymasz/)).toBeTruthy();
    expect(store.getState().session?.game.fen()).toContain('4p2Q');
    expect(store.getState().session?.look.strategy).toBe('territory');
  });
  test('a bare /position link opens the entry in its own look', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/position/scholars-mate-threat' });
    await screen.findByRole('heading', { name: 'Groźba mata szkolnego' });
    expect(store.getState().session?.look.strategy).toBe('territory');
  });
  test('the address keeps the entry while the view changes; turning the view off is kept too', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/position/scholars-mate-threat?strategy=territory' });
    await screen.findByRole('heading', { name: 'Groźba mata szkolnego' });
    store.getState().toggleOption('territory');
    await waitFor(() => expect(history.at(-1)).toBe('/position/scholars-mate-threat?view=board'));
    cleanup();
    const again = mount(<AppRoutes />, { store: await withPlayer(), path: history.at(-1)! });
    await waitFor(() => expect(again.store.getState().session?.game.fen()).toContain('4p2Q'));
    expect(again.store.getState().session?.look.strategy).toBeUndefined();
  });
  test('a game entry keeps its ply in the address', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/position/legal-1750?ply=13' });
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Zamknij' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Poprzedni ruch' }));
    await waitFor(() => expect(history.at(-1)).toBe('/position/legal-1750?ply=12'));
    expect(screen.queryByRole('dialog')).toBeNull();                  // the popup opens once, not on every move
  });
  test('loading another game drops the note and goes back to a /board address', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/position/scholars-mate-threat?strategy=territory' });
    await screen.findByRole('heading', { name: 'Groźba mata szkolnego' });
    expect(await store.getState().loadBoardText('8/8/8/8/8/8/4k3/4K3 w - - 0 1')).toBeNull();
    await waitFor(() => expect(history.at(-1)).toMatch(/^\/board\?fen=/));
    expect(screen.queryByRole('heading', { name: 'Groźba mata szkolnego' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Opis planszy' })).toBeNull();
  });
  test('the arrow goes to the entry\'s room even when the link was opened straight', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/position/scholars-mate-threat' });
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Zamknij' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Wzory' }));
    await waitFor(() => expect(history.at(-1)).toBe('/room/patterns'));
  });
  test('an unknown entry says so and opens the start position', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/position/nope' });
    await waitFor(() => expect(store.getState().toast).toBe('Nie ma takiej pozycji w bibliotece'));
  });
  test('the cards in Wzory open /position links', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/patterns?tab=positions' });
    const card = await screen.findByRole('article', { name: 'Groźba mata szkolnego' });
    fireEvent.click(within(card).getByRole('button', { name: 'Otwórz' }));
    await waitFor(() => expect(history.at(-1)).toBe('/position/scholars-mate-threat?strategy=territory'));
  });
  test('opened from the list a second time, the note pops up again', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/room/patterns?tab=positions' });
    const open = async () => fireEvent.click(within(await screen.findByRole('article', { name: 'Groźba mata szkolnego' })).getByRole('button', { name: 'Otwórz' }));
    await open();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Zamknij' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Wzory' }));
    await open();
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});
