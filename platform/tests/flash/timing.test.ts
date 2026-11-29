import { describe, expect, test } from 'vitest';
import { afterAnswer, flashes, initialSetState, recommended } from '@core/flash/timing';
import type { SetState } from '@core/flash/types';

const st = (ms: number): SetState => ({ ms, bestMs: ms, rounds: 0 });
const feed = (s: SetState, answers: [boolean, number][]) => answers.reduce((a, [r, t]) => afterAnswer(a, 'win-or-draw', r, t), s);

describe('flash timing', () => {
  test('right shrinks by 15 %, wrong grows by 25 %, within 200–4000', () => {
    const a = afterAnswer(initialSetState('king-alone'), 'king-alone', true, 900);
    expect(a.ms).toBe(1700);
    const b = afterAnswer(a, 'king-alone', false, 900);
    expect(b.ms).toBe(2125);
    expect(b.bestMs).toBe(1700);
    expect(afterAnswer(st(210), 'one-piece', true, 1).ms).toBe(200);
    expect(afterAnswer(st(3900), 'one-piece', false, 1).ms).toBe(4000);
  });

  test('win-or-draw: 5000 start, 1500 floor, 8000 ceiling, time changes only in stage flash', () => {
    const i = initialSetState('win-or-draw');
    expect(i).toMatchObject({ ms: 5000, stage: 'judge' });
    expect(flashes(i, 'win-or-draw')).toBe(false);
    expect(afterAnswer(i, 'win-or-draw', true, 1000).ms).toBe(5000);
    const f: SetState = { ms: 1600, bestMs: 1600, rounds: 0, stage: 'flash', recent: [] };
    expect(flashes(f, 'win-or-draw')).toBe(true);
    expect(afterAnswer(f, 'win-or-draw', true, 1000).ms).toBe(1500);
    expect(afterAnswer({ ...f, ms: 7000 }, 'win-or-draw', false, 1000).ms).toBe(8000);
  });

  test('judge → flash after 8 of 10 right with median under 5 s', () => {
    const a = [...Array(8).fill([true, 3000]), [false, 3000], [false, 3000]] as [boolean, number][];
    expect(feed(initialSetState('win-or-draw'), a).stage).toBe('flash');
  });

  test('not with 8 of 10 right and median 6 s', () => {
    const a = [...Array(8).fill([true, 6000]), [false, 6000], [false, 6000]] as [boolean, number][];
    expect(feed(initialSetState('win-or-draw'), a).stage).toBe('judge');
  });

  test('flash → judge after 4 of the last 10 wrong; recent keeps 10 entries', () => {
    const f: SetState = { ms: 3000, bestMs: 3000, rounds: 0, stage: 'flash', recent: [] };
    const a = [...Array(6).fill([true, 1000]), ...Array(4).fill([false, 1000])] as [boolean, number][];
    const r = feed(f, a);
    expect(r.stage).toBe('judge');
    expect(feed(f, Array(15).fill([true, 1000])).recent).toHaveLength(10);
  });

  test('recommended', () => {
    expect(recommended({})).toBe('king-alone');
    expect(recommended({ 'king-alone': st(900) })).toBe('one-piece');
    const all = Object.fromEntries(['king-alone', 'one-piece', 'few-pieces', 'lesson-positions', 'kqk-where', 'krk-where', 'kpk-where', 'win-or-draw'].map((k) => [k, st(900)]));
    expect(recommended(all)).toBe('win-or-draw');
  });
});
