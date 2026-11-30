/**
 * The right column's tools, one at a time: the game's moves or the board's view (Widok). With no moves, just the view.
 * The open tab is kept only while the screen is open.
 */
import { useState, type ReactNode } from 'react';
import { useT } from '../i18n';

type Tab = 'moves' | 'view';

export function SideTabs({ moves, view, first = 'moves' }: { moves: ReactNode; view: ReactNode; /** The tab open at the start. */ first?: Tab }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>(first);
  if (!moves) return <>{view}</>;
  const tabs: Tab[] = ['moves', 'view'];
  const label: Record<Tab, string> = { moves: t('moveList'), view: t('view') };
  const pick = (x: Tab) => { setTab(x); document.getElementById(`side-tab-${x}`)?.focus(); };
  return (
    <div data-side-tabs className="flex min-w-0 flex-col gap-2">
      <div role="tablist" aria-label={t('sideTabs')} className="flex gap-2 border-b-2 border-ink/15">
        {tabs.map((x) => (
          <button key={x} id={`side-tab-${x}`} type="button" role="tab" aria-selected={tab === x} aria-controls={`side-panel-${x}`} tabIndex={tab === x ? 0 : -1}
            onClick={() => setTab(x)}
            onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(x === 'moves' ? 'view' : 'moves'); } }}
            className={`-mb-0.5 rounded-t-control border-b-4 px-4 py-2 text-lg font-black focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--focus)] ${tab === x ? 'border-accent text-ink' : 'border-transparent text-ink-soft'}`}>
            {label[x]}
          </button>
        ))}
      </div>
      <div id={`side-panel-${tab}`} role="tabpanel" aria-labelledby={`side-tab-${tab}`} className="min-w-0">{tab === 'moves' ? moves : view}</div>
    </div>
  );
}
