import { expect, test, type Page } from '@playwright/test';
import { addPlayer } from './helpers';

/** No sideways scroll: the page is exactly as wide as the window. */
async function expectFits(page: Page) {
  const { scroll, view } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: window.innerWidth }));
  expect(scroll).toBe(view);
}

async function openFlash(page: Page) {
  await page.goto('./#/home');
  await page.getByRole('article', { name: 'Błysk' }).getByRole('button', { name: 'Zacznij' }).click();
  await expect(page).toHaveURL(/#\/flash$/);
}

test('a phone plays Król sam: the flash fits the screen, the answer is a tap', async ({ page }) => {
  test.setTimeout(180_000);
  await addPlayer(page, 'Ola');
  await openFlash(page);
  await expectFits(page);
  await page.getByRole('article', { name: 'Król sam' }).getByRole('button', { name: 'Zacznij' }).click();
  await expect(page).toHaveURL(/#\/flash\/king-alone$/);

  for (let i = 0; i < 10; i++) {
    await expect(page.getByText('Uwaga…')).toBeVisible();
    await expectFits(page);
    // The flash: the one piece on the board is the king; read its square.
    const king = page.locator('[data-square]:has(img)');
    await expect(king).toHaveCount(1);
    const square = await king.getAttribute('data-square');
    expect(square).toMatch(/^[a-h][1-8]$/);
    await expectFits(page);
    await expect(page.getByText(/^Gdzie stał/)).toBeVisible();   // the question: the flash is over
    await expectFits(page);
    await page.locator(`[data-square="${square}"]`).click();
    await expect(page.getByText('✓')).toBeVisible();
    await expectFits(page);
  }

  await expect(page.getByText('10 z 10')).toBeVisible();
  await expectFits(page);

  await page.reload();
  await page.goto('./#/flash');
  const time = page.getByRole('article', { name: 'Król sam' }).getByText(/^Błysk: /);
  await expect(time).toBeVisible();
  const seconds = parseFloat((await time.textContent())!.replace('Błysk:', '').replace('s', '').replace(',', '.'));
  expect(seconds).toBeLessThan(2);
});

test('Wygrana czy remis?: both buttons are in view on a 390×844 phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone size is the point');
  await addPlayer(page, 'Ola');
  await page.goto('./#/flash/win-or-draw');
  const win = page.getByRole('button', { name: 'Wygrana' });
  const draw = page.getByRole('button', { name: 'Remis' });
  await expect(win).toBeVisible({ timeout: 15_000 });
  for (const b of [win, draw]) {
    const box = (await b.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
  }
  await expectFits(page);
});
