import { expect, test } from '@playwright/test';
import { addPlayer } from './helpers';

// The user's report: on a library board the player's badge fell to a second row and pushed the board down.
test('phone: the buttons of the top bar stay in one row, also beside the longest room name', { tag: '@smoke' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await addPlayer(page, 'Ola');
  for (const look of ['Kredki', 'Prosty']) {
    await page.goto('./#/settings');
    await page.getByRole('radio', { name: look }).check({ force: true });
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 700 });
      for (const [room, entry] of [['Wzory', 'trapped-queen-sicilian'], ['Końcówki', 'lucena'], ['Debiuty i plany', 'start']] as const) {
        await page.goto(`./#/position/${entry}`);
        await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
        const back = (await page.getByRole('button', { name: room, exact: true }).boundingBox())!;
        const badge = (await page.getByRole('button', { name: 'Zmień gracza' }).boundingBox())!;
        const at = `${look}, ${width}, ${room}`;
        expect(Math.abs(badge.y + badge.height / 2 - back.y - back.height / 2), `${at}: one row`).toBeLessThanOrEqual(1);
        expect(badge.x + badge.width, `${at}: inside the screen`).toBeLessThanOrEqual(width);
        const label = await page.locator('[data-back-label]').evaluate((el) => {
          const text = document.createRange(); text.selectNodeContents(el);
          return { text: text.getBoundingClientRect().right, button: el.closest('button')!.getBoundingClientRect().right };
        });
        expect(label.text, `${at}: the name stays inside its button`).toBeLessThanOrEqual(label.button);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${at}: no sideways scroll`).toBe(width);
        await page.screenshot({ path: info.outputPath(`${look}-${width}-${entry}.png`) });
      }
    }
  }
});
