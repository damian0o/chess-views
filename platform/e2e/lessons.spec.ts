import { expect, test } from '@playwright/test';
import { addPlayer, answerStep, nextButton, openBoard, pressNext, walkLesson } from './helpers';

// The tests of this file run side by side: the walks are the longest in the suite.
test.describe.configure({ mode: 'parallel' });

const LESSONS = [
  { id: 'scholars-mate', room: 'patterns' },
  { id: 'eyes-on-f7', room: 'patterns' },
  { id: 'opera-game-lesson', room: 'games' },
  { id: 'legal-mate', room: 'games' },
  { id: 'reti-tartakower', room: 'games' },
  { id: 'lasker-thomas', room: 'games' },
  { id: 'queen-mate-lesson', room: 'endgames' },
  { id: 'london-lesson', room: 'openings' },
  { id: 'french-lesson', room: 'openings' },
];
/** The shortest lesson: the one walked before every publish. */
const SMOKE_LESSON = 'queen-mate-lesson';

for (const { id, room } of LESSONS) {
  test(`${id} can be walked to the end and shows as finished`, { tag: id === SMOKE_LESSON ? '@smoke' : [] }, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'the long walks run on the phone; the laptop checks layout and themes');
    test.setTimeout(240_000);
    await addPlayer(page, 'Ola');
    await walkLesson(page, id);
    await page.goto(`./#/room/${room}`);
    await expect(page.getByRole('img', { name: 'Ukończone' })).toHaveCount(1);
  });
}

// Review Focus 4
test('a reload mid-lesson reopens the same step with the question asked again', async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/lesson/scholars-mate');
  for (let i = 0; i < 5; i++) { await answerStep(page); await pressNext(page); }
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.getByText('Dotknij pola na szachownicy')).toBeVisible();
  await expect(nextButton(page)).toBeDisabled();
});

test('a find-the-move step is judged by the real engine: a6 allows mate, Qe7 also stops it', { tag: '@smoke' }, async ({ page }) => {
  await addPlayer(page, 'Ola');
  await page.goto('./#/lesson/scholars-mate/s13-territory');
  await openBoard(page);
  const cell = (sq: string) => page.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
  await expect(page.getByText('Dotknij bierki, potem pola, na które idzie')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pokaż odpowiedź' })).toHaveCount(0);
  await cell('a7').click(); await cell('a6').click();
  await expect(page.getByText('Twój ruch a6: Ojej, to pozwala na mata w 1')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Pokaż odpowiedź' })).toBeVisible();
  await expect(nextButton(page)).toBeDisabled();
  await cell('d8').click(); await cell('e7').click();
  await expect(page.getByText(/^Twój ruch He7: (Najlepszy!|Równie dobry|Dobry)$/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('W partii: g6')).toBeVisible();
  await expect(nextButton(page)).toBeEnabled();
});
