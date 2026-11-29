import { expect, test } from '@playwright/test';
import { addPlayer } from './helpers';

// The user's report: the queen mate could not be played, and no view showed the box.
test('the queen mate opens on its box and can be played against the computer', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/position/queen-mate');
  const note = page.getByRole('dialog');
  await expect(note.getByRole('heading', { name: 'Mat hetmanem' })).toBeVisible();
  await note.getByRole('button', { name: 'Zamknij' }).click();
  const count = page.locator('[data-box-count]');
  await expect(count).toHaveText(/Pudełko: \d+ pól/);
  await expect(page.locator('[data-house]').first()).toBeVisible();   // the king houses are on with the box
  expect(await page.locator('[data-fence]').count()).toBeGreaterThan(0);
  const before = await page.locator('[data-box]').count();
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  await page.getByRole('gridcell', { name: /^d1\b/ }).click();
  await page.getByRole('gridcell', { name: /^d3\b/ }).click();
  await expect(page.getByLabel('Ruchy w tej grze')).toHaveText(/^1\. Hd3 K\S+$/, { timeout: 20000 });
  await expect(page.getByText('Twój ruch: dotknij bierki, potem pola.')).toBeVisible();
  expect(await page.locator('[data-box]').count()).toBeLessThan(before);
  await expect(page).toHaveURL(/#\/position\/queen-mate\?strategy=kings&box=1$/);
});
