// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { toggleVirtual, turnOff, turnOn } from '@core/look';
import { lookFromParams } from '@core/session';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);
const TRAP = 'pgn=1.+d4+d5+2.+Nc3+Nf6+3.+Bf4+c6+4.+e3+Qb6+5.+a3+Qxb2+6.+Na4+Qxa1&ply=10&moves=knight';
const open = async (query: string) => {
  const store = makeStore(); await store.getState().addPlayer({ name: 'Ola' });
  const m = mount(<AppRoutes />, { store, path: `/board?${query}` });
  await screen.findByRole('grid');
  return Object.assign(store, { history: m.history });
};
const tap = (sq: string) => fireEvent.click(document.querySelector(`[data-square="${sq}"]`)!);
const steps = () => Object.fromEntries([...document.querySelectorAll('[data-knight-steps]')].map((e) => [e.closest('[data-square]')!.getAttribute('data-square'), e.getAttribute('data-knight-steps')]));
const jumps = (from: string) => [...document.querySelectorAll(`[data-jump-from="${from}"]`)].map((e) => e.getAttribute('data-jump')).sort();

describe('Skoczek: our own knights', () => {
  test('before a tap: where each of our knights can jump now, never onto an own piece; no numbers', async () => {
    await open(TRAP);
    expect(jumps('c3')).toEqual(['a2', 'a4', 'b1', 'b5', 'd5', 'e2', 'e4'].sort());
    expect(jumps('g1')).toEqual(['e2', 'f3', 'h3']);
    expect(jumps('f6')).toEqual([]);
    expect(document.querySelectorAll('[data-dist]')).toHaveLength(0);
    expect(steps()).toEqual({});
  });
  test('a tapped square says how far each knight is; the same square again clears it', async () => {
    await open(TRAP);
    tap('a4');
    await waitFor(() => expect(steps().c3).toBe('1'));
    expect(Object.keys(steps()).sort()).toEqual(['c3', 'g1']);
    expect(document.querySelector('[data-knight-line]')!.textContent).toMatch(/c3.*1 skok/);
    tap('a4');
    await waitFor(() => expect(steps()).toEqual({}));
  });
  test('the numbers follow the knight when it moves', async () => {
    const store = await open(TRAP);
    tap('b2');
    await waitFor(() => expect(steps().c3).toBe('2'));
    store.getState().stepPly(1);
    await waitFor(() => expect(steps().a4).toBe('1'));
    expect(steps().c3).toBeUndefined();
  });
  test('a tap on one of our knights shows only its jumps', async () => {
    await open(TRAP);
    tap('g1');
    await waitFor(() => expect(jumps('c3')).toEqual([]));
    expect(jumps('g1')).toEqual(['e2', 'f3', 'h3']);
    expect(steps()).toEqual({});
  });
  test('a turned board asks about the black knights', async () => {
    await open(`${TRAP}&flip=1`);
    tap('a4');
    await waitFor(() => expect(Object.keys(steps()).sort()).toEqual(['b8', 'f6']));
  });
});

describe('Wirtualny skoczek: the second option', () => {
  test('the switch turns it on; a tap puts the knight there and numbers the board', async () => {
    const store = await open(TRAP);
    fireEvent.click(screen.getByRole('button', { name: 'Wirtualny skoczek' }));
    await waitFor(() => expect(store.getState().session!.look.virtual).toBe(true));
    tap('d6');
    await waitFor(() => expect(document.querySelector('[data-square="b5"] [data-dist]')?.getAttribute('data-dist')).toBe('1'));
    expect(document.querySelector('[data-square="d6"] [data-virtual-knight]')).not.toBeNull();
    expect(document.querySelector('[data-square="b5"]')!.getAttribute('aria-label')).toMatch(/1 skok/);
    expect(document.querySelectorAll('[data-jump]')).toHaveLength(0);
    await waitFor(() => expect(store.history.at(-1)).toMatch(/virtual=1/), { timeout: 3000 });
  });
  test('it lives only with the knight view, and links carry it', () => {
    const on = toggleVirtual({ pieces: 'pieces' });
    expect(on).toEqual({ pieces: 'pieces', moves: 'knight', virtual: true });
    expect(toggleVirtual(on)).toEqual({ pieces: 'pieces', moves: 'knight' });
    expect(turnOn(on, 'roads')).toEqual({ pieces: 'pieces', moves: 'roads' });
    expect(turnOff(on, 'knight')).toEqual({ pieces: 'pieces' });
    expect(toggleVirtual({ pieces: 'pieces', diamond: true })).toEqual({ pieces: 'pieces', diamond: true });
    expect(lookFromParams(new URLSearchParams('moves=knight&virtual=1'))).toEqual(on);
    expect(lookFromParams(new URLSearchParams('virtual=1'))).toEqual({ pieces: 'pieces' });
    expect(lookFromParams(new URLSearchParams('view=knight&sq=a1'))).toEqual(on);
  });
});
