import { expect, test } from '@playwright/test';
import { addPlayer, openPicker } from './helpers';

const OPERA = '[White "Morphy"]\n[Black "Duke of Brunswick and Count Isouard"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#';
const q = (o: Record<string, string>) => new URLSearchParams(o).toString();

test('the Opera game: step to the end, mate, flip, every view draws', { tag: '@smoke' }, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?${q({ pgn: OPERA, ply: '0' })}`);
  await expect(page.getByText(/Morphy/)).toBeVisible();
  await page.getByRole('button', { name: 'Koniec' }).click();
  await expect(page.getByRole('status', { name: 'Stan partii' })).toHaveText('Mat');
  await openPicker(page);
  await page.locator('[data-option="flip"]').click();
  await expect(page.getByRole('gridcell').first()).toHaveAttribute('aria-label', /^h1/);
  for (const id of ['territory', 'reach', 'roads', 'kings', 'knight', 'diamond', 'blocks', 'hidden', 'pieces']) {
    await page.locator(`[data-option="${id}"]`).click();
    await expect(page.getByRole('grid')).toBeVisible();
  }
  await page.locator('[data-option="diamond"]').click();    // off again
  expect(errors).toEqual([]);
});

test('lichess: a game link loads through the export URL', { tag: '@smoke' }, async ({ page }) => {
  await page.route('https://lichess.org/game/export/**', (r) => r.fulfill({ status: 200, contentType: 'application/x-chess-pgn', body: OPERA }));
  await addPlayer(page, 'Ola');
  await page.goto('./#/board');
  await page.getByRole('button', { name: 'Ta plansza' }).click();
  await page.getByRole('button', { name: 'Wczytaj' }).click();
  await page.getByRole('textbox', { name: /Wklej/ }).fill('https://lichess.org/AbCd1234');
  await page.getByRole('dialog').getByRole('button', { name: 'Wczytaj' }).click();
  await expect(page.getByText(/Morphy/)).toBeVisible();
});

// Review Focus 5
test('the free board fits a phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone width only');
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?${q({ pgn: OPERA })}`);
  await expect(page.getByRole('grid')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'Ta plansza' }).click();
  await page.getByRole('button', { name: 'Wczytaj' }).click();
  const box = await page.getByRole('dialog').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(390);
});

// Release-1 minor: Enter/Space on a board square now come only through the button's own click
test('Enter and Space on a board square choose it once', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?${q({ fen: '8/8/8/3N4/8/8/8/k6K w - - 0 1', moves: 'knight', virtual: '1' })}`);
  await page.getByRole('gridcell', { name: /^a1\b/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('gridcell', { name: /^b3\b/ }).locator('[data-dist]')).toHaveText('1');
  await page.getByRole('gridcell', { name: /^h8\b/ }).focus();
  await page.keyboard.press(' ');
  await expect(page.getByRole('gridcell', { name: /^g6\b/ }).locator('[data-dist]')).toHaveText('1');
});

// iPhone: the keyboard covers the bottom ~400 px without shrinking the page, so the paste box and its
// button must sit in the top part of the screen, or a child cannot see what they paste nor press Wczytaj.
test('phone: the Wczytaj box and button stay above where the keyboard opens', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await addPlayer(page, 'Ola');
  await page.goto('./#/board');
  await page.getByRole('button', { name: 'Ta plansza' }).click();
  await page.getByRole('button', { name: 'Wczytaj' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').click();
  for (const el of [dialog.getByRole('textbox'), dialog.getByRole('button', { name: 'Wczytaj' })]) {
    const b = (await el.boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(844 - 400);
  }
});

// The user's report: the diamond showed only the squares with pieces; empty squares had no size.
test('the diamond draws every square, empty ones too', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/board');
  await openPicker(page);
  await page.locator('[data-option="diamond"]').click();
  await expect(page.locator('[data-diamond-row]')).toHaveCount(15);
  const board = (await page.locator('[data-board]').boundingBox())!;
  for (const sq of ['a8', 'e4', 'h1', 'e1']) {
    const box = (await page.locator(`[data-square="${sq}"]`).boundingBox())!;
    expect(box.width).toBeGreaterThan(board.width / 20);
    expect(box.height).toBeGreaterThan(board.width / 20);
  }
});

test('the board\'s ⋯ menu at the top says what each item does', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/position/queen-mate');
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
  await page.getByRole('button', { name: 'Ta plansza' }).click();
  await expect(page.getByText('Link do tej pozycji i widoku, np. żeby wysłać rodzicowi.')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('menu.png') });
});

test('Litery: pieces as letters, a view next to Klocki', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/board?pieces=letters');
  await expect(page.locator('[data-square="e1"] [data-letter]')).toHaveText('K');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await page.screenshot({ path: test.info().outputPath('letters.png') });
});
