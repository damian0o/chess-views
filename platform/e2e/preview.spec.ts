import { expect, test } from '@playwright/test';
import { addPlayer } from './helpers';

// The user's ask: see the box after a move before playing it. Holding a piece offers Podgląd.
test('holding a piece offers Podgląd; a dot shows the box after that move; Zagraj ten ruch plays it', async ({ page }, info) => {
  await addPlayer(page, 'Ola');
  await page.goto(`./#/board?fen=${encodeURIComponent('8/8/8/4k3/8/8/8/3QK3 w - - 0 1')}&box=1`);
  await page.getByRole('button', { name: 'Zagraj z komputerem' }).click();
  const count = page.locator('[data-box-count]');
  const start = (await count.textContent())!;
  const d1 = page.getByRole('gridcell', { name: /^d1\b/ });
  const b = (await d1.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.getByRole('button', { name: 'Podgląd' }).click();
  await page.getByRole('gridcell', { name: /^d4\b/ }).click();
  await expect(page.locator('[data-preview]').getByRole('img', { name: 'biały hetman z d1 na d4 – szach' })).toBeVisible();
  await expect(count).toHaveText(new RegExp(`^${start.replace(/ pól$/, '')} → \\d+`));
  await expect(page.getByText(/^1\. Hd4/)).toHaveCount(0);
  await page.locator('[data-board]').screenshot({ path: info.outputPath('preview.png') });
  await page.getByRole('button', { name: 'Zagraj ten ruch' }).click();
  await expect(page.getByLabel('Ruchy w tej grze')).toHaveText(/^1\. Hd4\+ K\S+$/, { timeout: 20000 });
  await expect(page.locator('[data-preview]')).toHaveCount(0);
});
