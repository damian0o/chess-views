import { expect, test } from '@playwright/test';
import { addPlayer } from './helpers';

// The user's report: the queen mate could not be played, and no view showed the box.
test('the queen mate opens on its box and can be played against the computer', { tag: '@smoke' }, async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/position/queen-mate');
  const note = page.getByRole('dialog');
  await expect(note.getByRole('heading', { name: 'Mat hetmanem' })).toBeVisible();
  await note.getByRole('button', { name: 'Zamknij' }).click();
  const count = page.locator('[data-box-count]');
  await expect(count).toHaveText(/Pudełko: \d+ pól/);
  await expect(page.locator('[data-house]').first()).toBeVisible();   // the king houses are on with the box
  expect(await page.locator('[data-wall]').count()).toBeGreaterThan(0);
  const before = await page.locator('[data-box]').count();
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^d1\b/ }).click();
  await page.getByRole('gridcell', { name: /^d3\b/ }).click();
  await expect(page.getByLabel('Ruchy w tej grze')).toHaveText(/^1\. Hd3 K\S+$/, { timeout: 20000 });
  await expect(page.getByText('Twój ruch: dotknij bierki, potem pola.')).toBeVisible();
  expect(await page.locator('[data-box]').count()).toBeLessThan(before);
  await expect(page).toHaveURL(/#\/position\/queen-mate\?strategy=kings&box=1$/);
  // The user's report: with the houses on, a picked piece could not be seen.
  await page.getByRole('gridcell', { name: /^e1\b/ }).click();
  await expect(page.locator('[data-picked="e1"]')).toBeAttached();
  expect(await page.locator('[data-target]').count()).toBeGreaterThan(0);
  await page.screenshot({ path: test.info().outputPath('picked.png') });
});

test('the queen and rook mate shows the white king\'s wall, the holes it makes and the escape route', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/position/queen-rook-mate');
  const note = page.getByRole('dialog');
  await expect(note.getByRole('heading', { name: 'Hetman i wieża: mat w 3' })).toBeVisible();
  await note.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.locator('[data-box-count]')).toHaveText('Pudełko: 26 pól');
  await expect(page.locator('[data-house-area="w"]')).toBeAttached();   // the white king's wall, drawn by the King houses
  expect(await page.locator('[data-hole]').count()).toBe(2);
  expect(await page.locator('[data-escape]').count()).toBe(6);
  expect(await page.locator('[data-no-mans-land]').count()).toBe(3);
  await page.locator('[data-square="a1"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('queen-rook-mate.png') });
});

test('the box hints: an arrow to the edge, the king\'s square, and how much each move shrinks the box', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/position/queen-mate');
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
  for (const n of ['Kierunek', 'Ile mniej', 'Twój król']) await page.getByRole('button', { name: n }).click();
  await expect(page.locator('[data-push]')).toBeAttached();
  await expect(page.locator('[data-king-spot]').first()).toBeAttached();
  await expect(page).toHaveURL(/push=1&gain=1&opp=1/);
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^d1\b/ }).click();
  expect(await page.locator('[data-gain]').count()).toBeGreaterThan(0);
  await page.screenshot({ path: test.info().outputPath('hints.png') });
});

test('a mate puts a banner on the board you cannot miss', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/4Q3/8/5K1k/8/8/8/8 w - - 0 1')}&box=1`);
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^e7\b/ }).click();
  await page.getByRole('gridcell', { name: /^h7\b/ }).click();
  const banner = page.locator('[data-game-end="won"]');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Mat! Brawo, wygrywasz.');
  // On the board, not under it (the Kredki theme once pushed it below).
  const b = (await banner.boundingBox())!, board = (await page.locator('[data-board]').boundingBox())!;
  expect(b.y).toBeGreaterThan(board.y);
  expect(b.y + b.height).toBeLessThan(board.y + board.height);
  await page.screenshot({ path: test.info().outputPath('won.png') });
  await banner.getByRole('button', { name: 'Zagraj jeszcze raz' }).click();
  await expect(banner).toBeHidden();
});

test('Plan: the real engine numbers White\'s next moves', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/8/8/1k6/3Q4/3K4/8/8 w - - 0 1')}&box=1&plan=1`);
  await expect(page.locator('[data-plan-step="1"]')).toBeAttached({ timeout: 20000 });
  await expect(page.locator('[data-plan-text]')).toBeVisible();
  // Every step has its faint piece, also a piece that moved in an earlier step.
  const steps = await page.locator('[data-plan-step]').count();
  expect(await page.locator('[data-plan-step] image').count()).toBe(steps);
  await page.screenshot({ path: test.info().outputPath('plan.png') });
});

test('Obszary on the user\'s queen board', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('k7/3Q4/8/8/8/8/8/4K3 w - - 0 1')}&strategy=areas`);
  await expect(page.locator('[data-areas-count]')).toHaveText(/^Białe: \d+ · Czarne: \d+ · Sporne: \d+$/);
  await page.screenshot({ path: test.info().outputPath('areas.png') });
});

test('the rook board: ⚠ on Re4 and how many moves the king needs to help', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/8/8/2k5/R7/8/8/4K3 w - - 0 1')}&box=1&gain=1&opp=1`);
  await expect(page.locator('[data-king-steps]')).toHaveText('Biały król potrzebuje 2 ruchów, żeby pomóc.');
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^a4\b/ }).click();
  await expect(page.locator('[data-gain="e4"]')).toContainText('⚠');
  await page.screenshot({ path: test.info().outputPath('rook.png') });
});

test('Mat za: tablice on the rook board: Re4 shrinks the box most but mates in 16, the king steps in 14', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/8/8/2k5/R7/8/8/4K3 w - - 0 1')}&box=1&dtm=1`);
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^a4\b/ }).click();
  await expect(page.locator('[data-dtm="e4"]')).toHaveText('📖16', { timeout: 15000 });
  await expect(page.locator('[data-gain="e4"]')).toHaveText('⚠');   // the rook can be attacked there
  await expect(page.locator('[data-dtm="h4"]')).toHaveText('📖15');
  await page.screenshot({ path: test.info().outputPath('rook-rook.png') });
  await page.getByRole('gridcell', { name: /^e1\b/ }).click();
  await expect(page.locator('[data-dtm="d2"]')).toHaveText('📖14');
  await page.screenshot({ path: test.info().outputPath('rook-king.png') });
});

test('Mur and the plan in words on the user\'s queen and rook board', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/8/4k3/8/8/3K3R/5Q2/8 w - - 0 1')}&strategy=kings&box=1&wall=1&plan=1`);
  await expect(page.locator('[data-wall-square="e4"]')).toBeAttached();
  await expect(page.locator('[data-plan-line]')).toHaveText(/^Plan: 1\. /, { timeout: 20000 });
  expect(await page.locator('[data-plan-step]').count()).toBe(1);
  await page.screenshot({ path: test.info().outputPath('wall.png') });
});
