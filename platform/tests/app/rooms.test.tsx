// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);
const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };
const card = (name: string) => screen.getByRole('article', { name });
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

describe('home with rooms', () => {
  test('one card per room, in order, and no separate Biblioteka', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/home' });
    const rooms = await screen.findAllByRole('article', { name: /^(Wzory|Partie|Końcówki|Debiuty i plany)$/ });
    expect(rooms.map((r) => r.getAttribute('aria-label'))).toEqual(['Wzory', 'Partie', 'Końcówki', 'Debiuty i plany']);
    expect(screen.queryByRole('article', { name: 'Biblioteka' })).toBeNull();
    expect(screen.queryByRole('article', { name: 'Kontynuuj' })).toBeNull();     // nothing opened yet
  });
  test('room cards count what the room lists: a lesson\'s board counts among the positions too', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/home' });
    const text = async (name: string) => (await screen.findByRole('article', { name })).textContent ?? '';
    expect(await text('Wzory')).toContain('Lekcje: 2 · Pozycje: 14');
    expect(await text('Partie')).toMatch(/Lekcje: 4 · Pozycje: \d+/);
    expect(await text('Końcówki')).toContain('Lekcje: 1 · Pozycje: 8');
    expect(await text('Debiuty i plany')).toContain('Lekcje: 2 · Pozycje: 8');
  });
  test('Kontynuuj shows the lesson opened last and opens it', async () => {
    const store = await withPlayer();
    await store.getState().openLesson('scholars-mate', 's05-board');
    const { history } = mount(<AppRoutes />, { store, path: '/home' });
    const k = await screen.findByRole('article', { name: 'Kontynuuj' });
    expect(within(k).getByText('Mat szkolny')).toBeTruthy();
    fireEvent.click(within(k).getByRole('button', { name: /Kontynuuj/ }));
    await waitFor(() => expect(history.at(-1)).toMatch(/^\/lesson\/scholars-mate/));
  });
  test('a room card opens its room', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/home' });
    fireEvent.click(within(await screen.findByRole('article', { name: 'Wzory' })).getByRole('button'));
    await waitFor(() => expect(history.at(-1)).toBe('/room/patterns'));
  });
  test('the old library address opens home', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/library' });
    await waitFor(() => expect(history.at(-1)).toBe('/home'));
  });
});

describe('a room', () => {
  test('Wzory: tabs, Lekcje first, then Pozycje; the tab is in the address', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/patterns' });
    expect(await screen.findByRole('article', { name: 'Oczy na f7' })).toBeTruthy();
    expect(card('Mat szkolny')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Lekcje', selected: true })).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Mat na ostatniej linii' })).toBeNull();
    tab('Pozycje');
    await waitFor(() => expect(history.at(-1)).toBe('/room/patterns?tab=positions'));
    expect(card('Mat na ostatniej linii')).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Oczy na f7' })).toBeNull();
    expect(screen.queryByRole('article', { name: 'Lucena' })).toBeNull();          // an endgame lives elsewhere
  });
  test('the f7 family chip filters the room and lists the family in other rooms', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/patterns' });
    fireEvent.click(await screen.findByRole('button', { name: 'Atak na f7 i f2' }));
    tab('Pozycje');
    expect(card('Groźba mata szkolnego')).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Mat na ostatniej linii' })).toBeNull();
    const elsewhere = screen.getByRole('region', { name: 'Także w innych pokojach' });
    expect(within(elsewhere).getByText('Mat Legala')).toBeTruthy();
    expect(within(elsewhere).getByText('Partia włoska')).toBeTruthy();
    fireEvent.click(within(elsewhere).getByRole('button', { name: /Partia włoska/ }));
    await waitFor(() => expect(history.at(-1)).toMatch(/^\/position\/italian-opening(\?|$)/));
  });
  test('a short list of positions has no tag chips or search: one position under the f7 filter', async () => {
    const store = await withPlayer();
    mount(<AppRoutes />, { store, path: '/room/patterns?tab=positions' });
    expect(await screen.findByRole('button', { name: 'taktyka', pressed: false })).toBeTruthy();   // 6 positions: chips
    fireEvent.click(screen.getByRole('button', { name: 'Atak na f7 i f2' }));
    expect(screen.queryByRole('button', { name: 'taktyka' })).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
  test('Partie: a lesson card has no board button; its game is in Pozycje', async () => {
    const store = await withPlayer();
    const { history } = mount(<AppRoutes />, { store, path: '/room/games' });
    const legal = await screen.findByRole('article', { name: 'Mat Legala' });
    expect(within(legal).queryByRole('button', { name: 'Plansza' })).toBeNull();
    tab('Pozycje');
    const board = screen.getAllByRole('article').find((a) => /Legal/i.test(a.getAttribute('aria-label') ?? ''))!;
    fireEvent.click(within(board).getByRole('button', { name: 'Otwórz' }));
    await waitFor(() => expect(history.at(-1)).toMatch(/^\/position\/legal-1750\?/));
  });
});

describe('tasks, levels and eksp on the cards', () => {
  test('a mate position has Zagraj and Losowa, its little board opens it to look at; its level and best time show once there are tries; home shows the eksp', async () => {
    const store = await withPlayer();
    const at = Date.now();
    const mate = { at, ms: 83000, moves: 10, ideal: 9, result: 'mate' as const, undos: 0 };
    for (let i = 0; i < 3; i++) await store.getState().recordTry('queen-mate', mate);
    const { history } = mount(<AppRoutes />, { store, path: '/room/endgames?tab=positions' });
    const q = await screen.findByRole('article', { name: 'Mat hetmanem' });
    expect(within(q).getByText('⭐⭐⭐ Mistrz')).toBeTruthy();
    expect(within(q).getByText(/Najszybciej: 1:23/)).toBeTruthy();
    expect(within(card('Most Luceny')).queryByRole('button', { name: 'Losowa' })).toBeNull();
    expect(within(q).queryByRole('button', { name: 'Otwórz' })).toBeNull();
    fireEvent.click(within(q).getByRole('button', { name: 'Popatrz na planszę: Mat hetmanem' }));
    await waitFor(() => expect(history.at(-1)).toMatch(/^\/position\/queen-mate(\?(?!.*task=)|$)/));
    history.length = 0;
    cleanup();
    mount(<AppRoutes />, { store, path: '/room/endgames?tab=positions' });
    fireEvent.click(within(await screen.findByRole('article', { name: 'Mat hetmanem' })).getByRole('button', { name: 'Zagraj' }));
    await waitFor(() => expect(screen.getByText('Twój ruch: dotknij bierki, potem pola.')).toBeTruthy());
    cleanup();
    mount(<AppRoutes />, { store, path: '/home' });
    expect((await screen.findByText(/45 eksp/)).textContent).toBe('⭐ 45 eksp');
  });
  test('a lesson card says how many times the lesson was done, and its level', async () => {
    const store = await withPlayer();
    const p = store.getState().player!;
    await store.getState().updatePlayer({ stats: { ...p.stats, lessons: { 'queen-mate-lesson': { count: 2, runs: [{ at: 1, ms: 1, questions: 5, firstTry: 5 }, { at: 2, ms: 1, questions: 5, firstTry: 4 }] } } } });
    mount(<AppRoutes />, { store, path: '/room/endgames' });
    const l = await screen.findByRole('article', { name: 'Mat hetmanem' });
    expect(within(l).getByText(/Zrobiona 2 razy/)).toBeTruthy();
    expect(within(l).getByText('⭐⭐ Dobrze')).toBeTruthy();
  });
});
