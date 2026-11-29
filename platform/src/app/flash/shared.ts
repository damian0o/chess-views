/** Seconds with at most one decimal, in the player's locale ("0,8"). */
export const seconds = (ms: number, locale: string) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 0 }).format(ms / 1000);

/** The sets of the Końcówki room; their tasks say whose move it is. */
export const ENDGAME_FLASH_SETS = ['kqk-where', 'krk-where', 'kpk-where', 'win-or-draw'] as const;
