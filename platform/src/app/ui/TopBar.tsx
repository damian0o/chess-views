import type { ReactNode } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Button } from './Button';
import { Avatar } from './Avatar';
import { useApp, useAppStore } from '../appStore';
import { useT } from '../i18n';

/** The bar on top: ◀ back one level (Start by default, none on home), a title (and its progress), settings, and the player badge. */
export function TopBar({ title, extra, up }: { title: string; extra?: ReactNode; up?: { to: string; label: string } | undefined }) {
  const t = useT();
  const [location, navigate] = useLocation();
  const search = useSearch();
  const store = useAppStore();
  const home = location === '/home';
  const back = up ?? { to: '/home', label: t('home') };
  const player = useApp((s) => s.player);
  const openSettings = () => {
    if (location !== '/settings') store.setState({ returnTo: `${location}${search ? `?${search}` : ''}` });
    navigate('/settings');
  };
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 bg-surface/95 px-3 py-2 backdrop-blur">
      {/* On a phone the buttons are one row that never wraps: a long room name breaks into two lines instead, and the narrowest phones show only ◀. */}
      <div data-bar-row className={home ? 'contents' : 'flex w-full items-center gap-1 sm:contents'}>
        {/* Back up one level, named after where it goes, first in the bar where a child looks for it; none on home. */}
        {!home && (
          <Button tone="quiet" pad="snug" aria-label={back.label} onPress={() => navigate(back.to)} className="min-w-0 !gap-1 text-left leading-tight sm:shrink-0">
            <span aria-hidden="true">◀</span> <span data-back-label className="min-w-0 max-[359px]:hidden">{back.label}</span>
          </Button>
        )}
        <div className="order-2 ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {extra}
          <Button tone="quiet" pad="icon" aria-label={t('settings')} onPress={openSettings}>⚙</Button>
          {player && (
            <Button tone="quiet" pad="icon" aria-label={t('switchPlayer')} onPress={() => navigate('/')}>
              <Avatar color={player.avatar} name={player.name} size="md" />
            </Button>
          )}
        </div>
      </div>
      {/* On a phone a screen's title gets its own line under the buttons, so it is never cut; home keeps one row. */}
      <h1 className={`order-1 min-w-0 text-xl font-black leading-tight ${home ? 'flex-1 truncate' : 'basis-full break-words sm:basis-0 sm:flex-1 sm:truncate'}`}>{title}</h1>
    </header>
  );
}
