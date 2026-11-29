import { beforeAll, describe, expect, test } from 'vitest';
import { fileURLToPath } from 'node:url';
import { createAppStore } from '../../src/app/store';
import { compileContent } from '../../src/content/compile';
import type { StorageLike } from '@core/storage/index';
import { EMPTY_FLASH, startRound, answerTask, currentTask } from '@core/flash/index';

const ROOT = fileURLToPath(new URL('../../content', import.meta.url));
let content: ReturnType<typeof compileContent>;
beforeAll(() => { content = compileContent(ROOT); });
const memory = (): StorageLike => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } }; };

describe('flash in the store', () => {
  test('saveFlashRound counts the round and survives a reload', async () => {
    const storage = memory();
    const make = () => createAppStore({ storage, lessons: content.lessons, library: content.library, pocStepIds: {}, minStepMs: 0 });
    const s = make();
    await s.getState().addPlayer({ name: 'Ola' });
    expect(s.getState().flashState()).toEqual(EMPTY_FLASH);
    let r = startRound(s.getState().flashState(), 'king-alone', s.getState().flashContent(), 1);
    for (let i = 0; i < 40 && currentTask(r); i++) r = answerTask(r, true, 500, () => 0.5);
    await s.getState().saveFlashRound(r);
    expect(s.getState().player!.flash.round).toBe(1);
    const again = make();
    await again.getState().restore();
    expect(again.getState().flashState().round).toBe(1);
  });
});
