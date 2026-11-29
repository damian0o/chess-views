import { beforeAll, describe, expect, test } from 'vitest';
import { fileURLToPath } from 'node:url';
import { compileContent } from '../../src/content/compile';
import { flashContent } from '@core/flash/index';
import { loadGame } from '@core/chess/rules';
import type { Lesson, LessonId, LibraryEntry } from '@core/types';

const ROOT = fileURLToPath(new URL('../../content', import.meta.url));
let lessons: Lesson[];
let library: LibraryEntry[];
beforeAll(() => { const c = compileContent(ROOT); lessons = c.lessons.pl; library = c.library.pl; });
const fenOf = (m: Lesson['moments'][number]) => loadGame(m.board).fen(m.board.kind === 'pgn' ? m.board.ply : 0);

describe('flashContent', () => {
  test('finished lessons contribute their moments, unfinished ones do not', () => {
    const mate = lessons.find((l) => l.id === ('scholars-mate' as LessonId))!;
    const done = flashContent(lessons, library, new Set([mate.id])).positions;
    for (const m of mate.moments) expect(done).toContain(fenOf(m));
    const other = lessons.find((l) => l.id !== mate.id && l.moments.length > 0)!;
    const only = fenOf(other.moments[0]!);
    if (!mate.moments.some((m) => fenOf(m) === only)) expect(done).not.toContain(only);
  });
  test('positions with more than 12 pieces are left out, and there are no duplicates', () => {
    const all = flashContent(lessons, library, new Set(lessons.map((l) => l.id))).positions;
    for (const e of library) for (const x of flashContent([], [e], new Set()).positions) expect((x.split(' ')[0]!.match(/[a-z]/gi) ?? []).length).toBeLessThanOrEqual(12);
    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all).size).toBe(all.length);
    expect(flashContent([], library, new Set()).positions.every((f) => f.length > 0)).toBe(true);
  });
  test('does not mutate its inputs', () => {
    const before = JSON.stringify([lessons, library]);
    flashContent(lessons, library, new Set(lessons.map((l) => l.id)));
    expect(JSON.stringify([lessons, library])).toBe(before);
  });
});
