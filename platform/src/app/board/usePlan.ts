import { useEffect, useState } from 'react';
import type { Fen } from '@core/types';
import { useEngine } from '../engine';

const PLAN_DEPTH = 14;

/** The engine's line for a position (UCI moves), or null while it thinks or when off. Nothing is saved. */
export function usePlanLine(fen: Fen | null): { fen: Fen; pv: string[] } | null {
  const { analyse } = useEngine();
  const [line, setLine] = useState<{ fen: Fen; pv: string[] } | null>(null);
  useEffect(() => {
    if (!fen) return;
    const c = new AbortController();
    void analyse(fen, { depth: PLAN_DEPTH, multipv: 1 }, c.signal).then((a) => {
      if (!c.signal.aborted && a?.lines[0]) setLine({ fen, pv: a.lines[0].pv });
    }).catch(() => undefined);
    return () => c.abort();
  }, [fen, analyse]);
  return fen && line?.fen === fen ? line : null;
}
