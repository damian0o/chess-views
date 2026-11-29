import { useLocation } from 'wouter';
import { SET_ORDER, flashes, initialSetState, recommended, type SetId } from '@core/flash/index';
import { useApp } from '../appStore';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { TopBar } from '../ui/TopBar';

/** #/flash: every set with its flash time, the recommended one marked, and a Start button each. */
export function FlashHome() {
  const t = useT();
  const [, navigate] = useLocation();
  const locale = useApp((s) => s.player?.locale) ?? 'pl';
  const state = useApp((s) => s.flashState)();
  const rec = recommended(state.sets);
  const seconds = (ms: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 0 }).format(ms / 1000);
  const time = (id: SetId) => {
    const s = state.sets[id] ?? initialSetState(id);
    return flashes(s, id) ? t('flashTime', { s: seconds(s.ms) }) : t('flashNoFlash');
  };
  return (
    <>
      <TopBar title={t('flash')} />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        <p className="text-ink-soft">{t('flashAbout')}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {SET_ORDER.map((id) => (
            <article key={id} aria-label={t(`flashSet_${id}`)} className="flex flex-col gap-2 rounded-card bg-card p-5 shadow-card">
              <h2 className="text-2xl font-black">{t(`flashSet_${id}`)}</h2>
              {id === rec && <p className="font-bold text-accent">{t('flashRecommended')}</p>}
              <p className="text-ink-soft">{time(id)}</p>
              <div className="mt-auto"><Button onPress={() => navigate(`/flash/${id}`)}>{t('start')}</Button></div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
