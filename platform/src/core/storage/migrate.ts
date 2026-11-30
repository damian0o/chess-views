import { OPTION_IDS, EMPTY_FLASH, ProfileSchema, ProfileV1Schema, ProfileV2Schema, ProfileV3Schema, ProfileV4Schema, type AgeBand, type OptionId, type Profile, type ThemeFamily } from '../types';
import { z } from 'zod';
import { SetIdSchema, SetStateSchema, TaskHistorySchema, type FlashState } from '../flash/types';
import { EMPTY_STATS, RunSchema, TrySchema, type Stats } from '../stats';

/** The look a new player of this age starts with: Kredki for 8–12, the age's own look otherwise. */
export function lookForAge(age: AgeBand): ThemeFamily {
  return age === 'kids' ? 'crayons' : age;
}

/**
 * A stored profile of any known version as the current one, or null when it is not a profile at all.
 * A profile with a known version and an id but a bad field keeps every good field; each bad one falls
 * back to its default, so one broken setting never hides a child's player and progress.
 */
export function migrateProfile(raw: unknown): Profile | null {
  const v5 = ProfileSchema.safeParse(raw);
  if (v5.success) return v5.data;
  const v4 = ProfileV4Schema.safeParse(raw);
  if (v4.success) return { ...v4.data, version: 5, stats: EMPTY_STATS };
  const v3 = ProfileV3Schema.safeParse(raw);
  if (v3.success) return { ...v3.data, version: 5, flash: EMPTY_FLASH, stats: EMPTY_STATS };
  const v2 = ProfileV2Schema.safeParse(raw);
  if (v2.success) { const { unlockedLayers, ...rest } = v2.data; return { ...rest, version: 5, unlocked: optionsOfLayers(unlockedLayers), flash: EMPTY_FLASH, stats: EMPTY_STATS }; }
  const v1 = ProfileV1Schema.safeParse(raw);
  if (v1.success) { const { unlockedLayers, ...rest } = v1.data; return { ...rest, version: 5, avatar: 'violet', unlocked: optionsOfLayers(unlockedLayers), flash: EMPTY_FLASH, stats: EMPTY_STATS }; }
  return repair(raw);
}

/** Old unlocked layer names as board look options: shapes are blocks, pieces need no unlocking, unknown names go. */
function optionsOfLayers(layers: unknown): OptionId[] {
  if (!Array.isArray(layers)) return [];
  const out = new Set<OptionId>();
  for (const l of layers) {
    const id = l === 'shapes' ? 'blocks' : l;
    if (id !== 'pieces' && (OPTION_IDS as readonly unknown[]).includes(id)) out.add(id as OptionId);
  }
  return [...out];
}

function repair(raw: unknown): Profile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if ((r.version !== 1 && r.version !== 2 && r.version !== 3 && r.version !== 4 && r.version !== 5) || typeof r.id !== 'string' || !r.id) return null;
  const S = ProfileSchema.shape;
  const pick = <T>(schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } }, v: unknown, fallback: T): T => {
    const p = schema.safeParse(v);
    return p.success ? p.data : fallback;
  };
  const age = pick(S.age, r.age, 'kids');
  const theme = (r.theme && typeof r.theme === 'object' ? r.theme : {}) as Record<string, unknown>;
  const progress: Profile['progress'] = {};
  if (r.progress && typeof r.progress === 'object' && !Array.isArray(r.progress)) {
    const entry = S.progress.valueType;
    for (const [k, v] of Object.entries(r.progress)) { const p = entry.safeParse(v); if (p.success) progress[k] = p.data; }
  }
  const name = pick(S.name, r.name, undefined);
  const lastLesson = pick(S.lastLesson, r.lastLesson, undefined);
  const out = {
    version: 5 as const, id: r.id, ...(name ? { name } : {}), age,
    experience: pick(S.experience, r.experience, 'basic'),
    locale: pick(S.locale, r.locale, 'pl'),
    theme: { family: pick(S.theme.shape.family, theme.family, lookForAge(age)), mode: pick(S.theme.shape.mode, theme.mode, 'system') },
    pieceStyle: pick(S.pieceStyle, r.pieceStyle, 'images'),
    ...(typeof r.squareNames === 'boolean' ? { squareNames: r.squareNames } : {}),
    progress,
    unlocked: r.version === 3 || r.version === 4 || r.version === 5 ? pick(S.unlocked, r.unlocked, []) : optionsOfLayers(r.unlockedLayers),
    avatar: pick(S.avatar, r.avatar, 'violet'),
    ...(lastLesson ? { lastLesson } : {}),
    flash: repairFlash(r.flash),
    stats: repairStats(r.stats),
  };
  const p = ProfileSchema.safeParse(out);
  return p.success ? p.data : null;
}

/** A flash state rebuilt entry by entry: valid sets and tasks stay, bad ones are dropped. */
function repairFlash(raw: unknown): FlashState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_FLASH;
  const f = raw as Record<string, unknown>;
  const round = z.number().int().nonnegative().safeParse(f.round);
  const sets: FlashState['sets'] = {};
  const tasks: FlashState['tasks'] = {};
  if (f.sets && typeof f.sets === 'object' && !Array.isArray(f.sets)) {
    for (const [k, v] of Object.entries(f.sets)) {
      const id = SetIdSchema.safeParse(k); const s = SetStateSchema.safeParse(v);
      if (id.success && s.success) sets[id.data] = s.data;
    }
  }
  if (f.tasks && typeof f.tasks === 'object' && !Array.isArray(f.tasks)) {
    for (const [k, v] of Object.entries(f.tasks)) { const t = TaskHistorySchema.safeParse(v); if (t.success) tasks[k] = t.data; }
  }
  return { round: round.success ? round.data : 0, sets, tasks };
}

/** Results rebuilt entry by entry: good tries and runs stay, bad ones are dropped. */
function repairStats(raw: unknown): Stats {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_STATS;
  const f = raw as Record<string, unknown>;
  const xp = z.number().int().nonnegative().safeParse(f.xp);
  const tasks: Stats['tasks'] = {};
  const lessons: Stats['lessons'] = {};
  const list = <T>(v: unknown, schema: { safeParse(x: unknown): { success: true; data: T } | { success: false } }): T[] =>
    Array.isArray(v) ? v.flatMap((x) => { const p = schema.safeParse(x); return p.success ? [p.data] : []; }) : [];
  if (f.tasks && typeof f.tasks === 'object' && !Array.isArray(f.tasks)) for (const [k, v] of Object.entries(f.tasks)) tasks[k] = list(v, TrySchema);
  if (f.lessons && typeof f.lessons === 'object' && !Array.isArray(f.lessons)) {
    for (const [k, v] of Object.entries(f.lessons)) {
      const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      const runs = list(o.runs, RunSchema);
      const count = z.number().int().nonnegative().safeParse(o.count);
      lessons[k] = { count: Math.max(count.success ? count.data : 0, runs.length), runs };
    }
  }
  return { xp: xp.success ? xp.data : 0, tasks, lessons };
}
