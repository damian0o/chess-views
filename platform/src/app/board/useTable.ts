import { useEffect, useState } from 'react';
import { table, type Heavy } from '@core/tablebase';

const ready = new Set<Heavy>();

/** Whether the tablebase for a piece is worked out; starts it after the first paint, so "…" shows meanwhile. */
export function useTable(p: Heavy | null): boolean {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!p || ready.has(p)) return;
    const id = setTimeout(() => { table(p); ready.add(p); bump((n) => n + 1); }, 0);
    return () => clearTimeout(id);
  }, [p]);
  return !!p && ready.has(p);
}
