import { useEffect, useState } from 'react';
import { playMove } from '@core/chess/rules';
import { mateIn } from '@core/boxhints';
import type { Fen, Square } from '@core/types';
import { useEngine } from '../engine';

/** Long mates (a rook mate can take 16 moves) need a deep search; a fixed time per move keeps it bounded. */
const MOVETIME_MS = 500;

/**
 * Mate in N after each move from `from` to `tos` in `fen`, one engine search per move, one after another.
 * A move missing from the result is still being counted; null means no mate was found. Nothing is saved.
 */
export function useMateCounts(fen: Fen | null, from: Square | null, tos: readonly Square[]): Partial<Record<Square, number | null>> {
  const { analyse } = useEngine();
  const key = fen && from ? `${fen}|${from}|${tos.join(',')}` : '';
  const [res, setRes] = useState<{ key: string; counts: Partial<Record<Square, number | null>> }>({ key: '', counts: {} });
  useEffect(() => {
    if (!key || !fen || !from) return;
    const c = new AbortController();
    setRes({ key, counts: {} });
    void (async () => {
      for (const to of tos) {
        const after = playMove(fen, `${from}${to}`);
        if (!after) continue;
        let n: number | null;
        if (after.status === 'mate') n = 1;
        else if (after.status === 'stalemate') n = null;
        else {
          const a = await analyse(after.fen, { movetimeMs: MOVETIME_MS, multipv: 1 }, c.signal).catch(() => null);
          if (c.signal.aborted) return;
          n = a?.lines[0] ? mateIn(a.lines[0].score) : null;
        }
        setRes((r) => (r.key === key ? { key, counts: { ...r.counts, [to]: n } } : r));
      }
    })();
    return () => c.abort();
    // `key` stands for fen, from and tos.
  }, [key, analyse]);
  return res.key === key ? res.counts : {};
}
