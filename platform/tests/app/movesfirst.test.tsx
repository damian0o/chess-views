// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);
const before = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

// The moves and the view share the right column as tabs, one at a time, so neither pushes the other out of sight.
describe('Ruchy and Widok as tabs', () => {
  test('a lesson from a game opens on Ruchy; Widok shows the picker instead', async () => {
    const store = makeStore(); await store.getState().addPlayer({ name: 'Ola' });
    mount(<AppRoutes />, { store, path: '/lesson/scholars-mate/s03-roads' });
    expect(await screen.findByRole('tab', { name: 'Ruchy', selected: true })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Ruchy' })).toBeTruthy();
    expect(document.querySelector('[data-look-picker]')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Widok' }));
    expect(document.querySelector('[data-look-picker]')).not.toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Ruchy' })).toBeNull();
  });
  test('the free board opens on Ruchy after the status; a board with no moves has just the view, no tabs', async () => {
    const store = makeStore(); await store.getState().addPlayer({ name: 'Ola' });
    mount(<AppRoutes />, { store, path: `/board?pgn=${encodeURIComponent('1. e4 e5 2. Bc4 Nc6')}` });
    const moves = await screen.findByRole('navigation', { name: 'Ruchy' });
    expect(before(screen.getByRole('status', { name: /./ }), moves)).toBe(true);
    expect(document.querySelector('[data-look-picker]')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Widok' }));
    expect(document.querySelector('[data-look-picker]')).not.toBeNull();
    cleanup();
    mount(<AppRoutes />, { store, path: `/board?fen=${encodeURIComponent('8/8/8/4k3/8/8/8/3QK3 w - - 0 1')}` });
    await screen.findByRole('grid');
    expect(screen.queryByRole('tablist', { name: 'Ruchy albo widok' })).toBeNull();
    expect(document.querySelector('[data-look-picker]')).not.toBeNull();
  });
});
