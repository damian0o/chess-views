// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { AppRoutes } from '../../src/app/App';
import { makeStore, mount } from './helpers/harness';

afterEach(cleanup);

// On an iPhone a full-screen fixed overlay is taller than the visible screen, so a popup pinned to its
// bottom sits under the browser's toolbar: the page is dimmed and blocked, and the popup cannot be seen.
// Every popup lives in the visible part of the screen, at the top on phones, like the paste dialog.
const expectVisible = (dialog: HTMLElement) => {
  const overlay = dialog.closest<HTMLElement>('[style*="--visual-viewport-height"]')!;
  expect(overlay).not.toBeNull();
  const cls = overlay.className.split(/\s+/);
  expect(cls).toContain('h-(--visual-viewport-height)');
  expect(cls).not.toContain('inset-0');
  expect(cls).toContain('items-start');
  expect(cls).not.toContain('items-end');
  expect(dialog.parentElement!.className.split(/\s+/)).toEqual(expect.arrayContaining(['max-h-full', 'overflow-y-auto']));
};
const withPlayer = async () => { const s = makeStore(); await s.getState().addPlayer({ name: 'Ola' }); return s; };

describe('popups stay in the visible part of a phone screen', () => {
  test('the library board note (opens by itself)', async () => {
    mount(<AppRoutes />, { store: await withPlayer(), path: '/position/queen-mate?strategy=territory' });
    expectVisible(await screen.findByRole('dialog'));
  });
  test('the legend ⓘ on the free board', async () => {
    mount(<AppRoutes />, { store: await withPlayer(), path: '/board' });
    fireEvent.click(await screen.findByRole('button', { name: 'Co widzę?' }));
    expectVisible(await screen.findByRole('dialog'));
  });
  test('the remove-player confirmation in Settings', async () => {
    mount(<AppRoutes />, { store: await withPlayer(), path: '/settings' });
    fireEvent.click(await screen.findByRole('button', { name: 'Usuń gracza' }));
    expectVisible(await screen.findByRole('alertdialog'));
  });
});
