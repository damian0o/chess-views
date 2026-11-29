/**
 * Classes for every popup. On an iPhone a full-screen fixed overlay is taller than the visible screen
 * (and the keyboard opens over it), so the overlay is only as tall as the visible viewport and a phone
 * shows the popup at its top; a short screen scrolls the popup instead of cutting it.
 */
export const POPUP_OVERLAY = 'fixed top-0 left-0 z-50 flex h-(--visual-viewport-height) w-full items-start justify-center bg-ink/30 p-4 sm:items-center';
export const POPUP_BOX = 'max-h-full overflow-y-auto rounded-card bg-card p-5 shadow-card';
