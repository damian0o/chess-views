import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { buildRooms, familiesIn, familyView } from '@core/rooms';
import { ROOMS, type Family, type Room } from '@core/types';
import { useApp, useAppStore } from '../appStore';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { TopBar } from '../ui/TopBar';
import { LessonCard } from './LessonCard';
import { PositionList, entryHref } from './PositionList';
import { ROOM_NAME } from './names';
import { ENDGAME_FLASH_SETS } from '../flash/shared';

/** #/room/<id>: a room's lessons, then its positions; family chips filter both and list the family elsewhere. */
export function RoomScreen({ id }: { id: string }) {
  const t = useT();
  const [path, navigate] = useLocation();
  const search = useSearch();
  const lessons = useApp((s) => s.lessonList)();
  const library = useApp((s) => s.libraryList)();
  const rooms = useMemo(() => buildRooms(lessons, library), [lessons, library]);
  const [family, setFamily] = useState<Family | null>(null);
  const store = useAppStore();
  const tabParam = new URLSearchParams(search).get('tab');
  // A board opened from here comes back here, to the same tab.
  // Only while the address is this room: on the way out it already holds the next screen's query.
  useEffect(() => {
    if (path !== `/room/${id}`) return;
    store.setState({ boardFrom: `/room/${id}${tabParam ? `?tab=${tabParam}` : ''}`, noteShownFor: null });
  }, [store, id, tabParam, path]);
  const room = rooms.find((r) => r.id === id);
  if (!(ROOMS as readonly string[]).includes(id) || !room) return <><TopBar title={t('home')} /><main className="p-4"><p>{t('nothingFound')}</p></main></>;
  const view = familyView(rooms, id as Room, family);
  // Tabs: the lessons, the positions and (in Końcówki) Błysk. The tab is in the address, so Back returns to it.
  type Tab = 'lessons' | 'positions' | 'flash';
  const tabs: Tab[] = [...(view.lessons.length ? ['lessons' as const] : []), ...(view.positions.length ? ['positions' as const] : []), ...(room.id === 'endgames' ? ['flash' as const] : [])];
  const asked = tabParam as Tab | null;
  const tab: Tab | undefined = asked && tabs.includes(asked) ? asked : tabs[0];
  const TAB_LABEL: Record<Tab, 'roomLessons' | 'roomPositions' | 'flash'> = { lessons: 'roomLessons', positions: 'roomPositions', flash: 'flash' };
  const pickTab = (x: Tab) => navigate(`${path}?tab=${x}`, { replace: true });
  const families = familiesIn(room);
  const familyNames = JSON.parse(t('familyNames')) as Record<string, string>;
  const nameOf = (r: Room, kind: 'lesson' | 'position', ref: string) => kind === 'lesson'
    ? lessons.find((l) => l.id === ref)?.title ?? ref
    : library.find((e) => e.id === ref)?.name ?? ref;
  const openElsewhere = (kind: 'lesson' | 'position', ref: string) => {
    if (kind === 'lesson') { navigate(`/lesson/${ref}`); return; }
    const e = library.find((x) => x.id === ref);
    const href = e ? entryHref(e) : null;
    if (href) navigate(href);
  };

  return (
    <>
      <TopBar title={t(ROOM_NAME[room.id])} />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4">
        {families.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {families.map((f) => (
              <button key={f} type="button" aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)}
                className={`rounded-full px-4 py-2 font-bold ring-2 ring-ink/15 focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${family === f ? 'bg-accent text-accent-ink' : 'bg-card'}`}>
                {familyNames[f] ?? f}
              </button>
            ))}
          </div>
        )}
        {tabs.length > 1 && (
          <div role="tablist" aria-label={t('roomTabs')} className="flex gap-2 border-b-2 border-ink/15">
            {tabs.map((x) => (
              <button key={x} type="button" role="tab" id={`tab-${x}`} aria-selected={tab === x} aria-controls={`panel-${x}`} data-tab={x}
                onClick={() => pickTab(x)}
                onKeyDown={(e) => { const i = tabs.indexOf(x); const n = e.key === 'ArrowRight' ? tabs[(i + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(i + tabs.length - 1) % tabs.length] : null; if (n) { e.preventDefault(); pickTab(n); document.getElementById(`tab-${n}`)?.focus(); } }}
                tabIndex={tab === x ? 0 : -1}
                className={`-mb-0.5 rounded-t-control border-b-4 px-4 py-2 text-lg font-black focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--focus)] ${tab === x ? 'border-accent text-ink' : 'border-transparent text-ink-soft'}`}>
                {t(TAB_LABEL[x])}
              </button>
            ))}
          </div>
        )}
        {tab === 'lessons' && view.lessons.length > 0 && (
          <section id="panel-lessons" role="tabpanel" aria-labelledby="tab-lessons" aria-label={t('roomLessons')} className="flex flex-col gap-3">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {view.lessons.map((l, i) => <LessonCard key={l.id} lesson={l} index={i} />)}
            </div>
          </section>
        )}
        {tab === 'positions' && view.positions.length > 0 && (
          <section id="panel-positions" role="tabpanel" aria-labelledby="tab-positions" aria-label={t('roomPositions')} className="flex flex-col gap-3">
            <PositionList key={family ?? ''} entries={view.positions} />
          </section>
        )}
        {tab === 'flash' && room.id === 'endgames' && (
          <section id="panel-flash" role="tabpanel" aria-labelledby="tab-flash" aria-label={t('flash')} className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {ENDGAME_FLASH_SETS.map((id) => <Button key={id} tone="quiet" onPress={() => navigate(`/flash/${id}`)}>{t(`flashSet_${id}`)}</Button>)}
            </div>
          </section>
        )}
        {view.elsewhere.length > 0 && (
          <section aria-label={t('elsewhere')} className="flex flex-col gap-3">
            <h2 className="text-xl font-black">{t('elsewhere')}</h2>
            <div className="flex flex-wrap gap-2">
              {view.elsewhere.map((x) => (
                <Button key={`${x.kind}:${x.id}`} tone="quiet" onPress={() => openElsewhere(x.kind, x.id)}>
                  <span>{nameOf(x.room, x.kind, x.id)}</span> <span className="font-normal text-ink-soft">· {t(ROOM_NAME[x.room])}</span>
                </Button>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
