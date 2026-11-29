import { expect, test } from '@playwright/test';
import { addPlayer } from './helpers';

test('open a room from home, search its positions and open one in the free board', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.getByRole('article', { name: 'Końcówki' }).getByRole('button', { name: 'Otwórz' }).click();
  await expect(page).toHaveURL(/#\/room\/endgames$/);
  await expect(page.getByRole('article')).toHaveCount(8);
  await page.getByRole('searchbox', { name: 'Szukaj' }).fill('lucena');
  // The room's lesson stays; one position is left.
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('article').filter({ hasText: /Most Luceny/ }).getByRole('button', { name: 'Otwórz' }).click();
  await expect(page).toHaveURL(/#\/position\/lucena/);
  await expect(page.getByRole('grid')).toBeVisible();
});

// Review Focus 5
test('the print sheet fits one A4 page and nothing else prints', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/board');
  await page.getByRole('button', { name: 'Ta plansza' }).click();
  await page.getByRole('button', { name: 'Drukuj' }).click();
  await expect(page.getByTestId('print-sheet')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  const box = await page.getByTestId('print-sheet').boundingBox();
  expect(box!.height).toBeLessThan(1123 - 2 * 53);   // A4 at 96 dpi minus the 14 mm margins
  expect(await page.getByRole('button', { name: 'Drukuj' }).isVisible()).toBe(false);
});

// Review C1 (release 2): the second library open used to loop; Back used to stay on the board
test('a second position opens, and Back returns to its room', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
  await addPlayer(page, 'Ola');
  await page.goto('./#/room/endgames');
  await page.getByRole('searchbox', { name: 'Szukaj' }).fill('lucena');
  await page.getByRole('article').getByRole('button', { name: 'Otwórz' }).click();
  await expect(page).toHaveURL(/#\/position\/lucena/);
  const first = page.url();
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();   // its note pops up first
  await page.getByRole('button', { name: 'Końcówki', exact: true }).click();   // ◀ back to the room it came from
  await expect(page).toHaveURL(/#\/room\/endgames$/);
  await page.goto('./#/room/patterns');
  await page.getByRole('searchbox', { name: 'Szukaj' }).fill('back-rank');
  await page.getByRole('article').getByRole('button', { name: 'Otwórz' }).click();
  await expect(page).toHaveURL(/#\/position\/back-rank/);
  await expect(page.getByText(/Coś poszło nie tak/)).toHaveCount(0);
  expect(page.url()).not.toBe(first);
  await page.goBack();
  await expect(page).toHaveURL(/#\/room\/patterns/);
  expect(errors).toEqual([]);
});

test('a library board: its note pops up on start, fits the screen, and ⓘ in the bar opens it again', async ({ page }, info) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/room/patterns');
  await page.getByRole('article', { name: 'Groźba mata szkolnego' }).getByRole('button', { name: 'Otwórz' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/jak to zatrzymasz\?/)).toBeInViewport();
  await page.screenshot({ path: info.outputPath('note.png') });
  await dialog.getByRole('button', { name: 'Zamknij' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Groźba mata szkolnego' })).toBeVisible();
  await page.mouse.wheel(0, 600);                       // the bar stays on top, so ⓘ is always one tap away
  await page.getByRole('button', { name: 'Opis planszy' }).click();
  await expect(page.getByRole('dialog').getByText(/jak to zatrzymasz\?/)).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});
