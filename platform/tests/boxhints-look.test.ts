import { describe, expect, test } from 'vitest';
import { toggleHint, turnOff } from '@core/look';
import { lookFromParams, sessionParams } from '@core/session';
import type { BoardLook } from '@core/types';

describe('the box hints in the look', () => {
  test('a hint turns the box on; the box off drops its hints', () => {
    const l = toggleHint({ pieces: 'pieces' }, 'push');
    expect(l).toEqual({ pieces: 'pieces', box: true, push: true });
    expect(toggleHint(l, 'push')).toEqual({ pieces: 'pieces', box: true });
    expect(turnOff({ pieces: 'pieces', box: true, push: true, gain: true, opp: true }, 'box')).toEqual({ pieces: 'pieces' });
  });
  test('no hints on the diamond', () => {
    expect(toggleHint({ pieces: 'pieces', diamond: true }, 'gain')).toEqual({ pieces: 'pieces', diamond: true });
  });
  test('the link carries the hints', () => {
    const look: BoardLook = { pieces: 'pieces', box: true, push: true, opp: true };
    const p = sessionParams({ source: { kind: 'fen', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' }, ply: 0, look, flip: false } as never);
    expect(p.get('push')).toBe('1');
    expect(p.get('opp')).toBe('1');
    expect(p.get('gain')).toBeNull();
    expect(lookFromParams(new URLSearchParams('box=1&push=1&gain=1'))).toEqual({ pieces: 'pieces', box: true, push: true, gain: true });
    expect(lookFromParams(new URLSearchParams('push=1'))).toEqual({ pieces: 'pieces' });
  });
});
