import { useLocation } from 'wouter';
import type { Lesson } from '@core/types';
import { useApp } from '../appStore';
import { useT, useText } from '../i18n';
import { Button } from '../ui/Button';
import { lessonLevel } from '@core/stats';

const COLOURS = ['bg-fun-1', 'bg-fun-4', 'bg-fun-3', 'bg-fun-2'];

/** A lesson: its colour, title, what it is about, progress, Start / Continue / Start over, how often it was done and its level. */
export function LessonCard({ lesson: l, index }: { lesson: Lesson; index: number }) {
  const t = useT(); const tx = useText();
  const [, navigate] = useLocation();
  const player = useApp((s) => s.player);
  const p = player?.progress[l.id];
  const runs = player?.stats.lessons[l.id];
  const level = lessonLevel(runs);
  const at = p ? l.steps.findIndex((s) => s.id === p.reachedStep) + 1 : 0;
  const status = !p?.done && p && at > 0 ? t('stepOf', { n: at, total: l.steps.length }) : '';
  return (
    <article aria-label={l.title} className="relative flex flex-col gap-2 rounded-card bg-card p-4 shadow-card">
      {/* Finished: a tick in the corner, seen at a glance. */}
      {p?.done && <span data-done role="img" aria-label={t('finished')}
        className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-good text-2xl font-black text-good-ink shadow-card">✓</span>}
      <div className={`h-2 w-16 rounded-full ${COLOURS[index % COLOURS.length]}`} aria-hidden="true" />
      <h3 className="pr-12 text-lg font-black">{l.title}</h3>
      <p className="text-ink-soft">{tx(l.about)}</p>
      {status && <p className="font-bold text-good">{status}</p>}
      {runs && runs.count > 0 && (
        <p data-lesson-runs className="font-bold">{t('lessonDone', { count: runs.count })}{level !== null ? <> · <span data-level={level}>{t(`level${level}`)}</span></> : null}</p>
      )}
      <div className="mt-auto flex flex-wrap gap-2">
        {p?.done
          ? <Button tone="quiet" onPress={() => navigate(`/lesson/${l.id}/${l.steps[0]!.id}`)}>{t('startOver')}</Button>
          : <Button onPress={() => navigate(`/lesson/${l.id}`)}>{p ? t('continue') : t('start')}</Button>}
      </div>
    </article>
  );
}
