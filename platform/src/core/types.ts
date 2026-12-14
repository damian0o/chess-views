/**
 * The platform's data types. Each is a Zod schema (checked at build time for content and at load
 * time for saved profiles) and the TypeScript type inferred from it. Lists such as the layer kinds
 * are defined once here and imported everywhere else.
 */
import { z } from 'zod';
import { FlashStateSchema } from './flash/types';
import { StatsSchema } from './stats';
export { EMPTY_FLASH, SET_IDS, type FlashState, type SetId, type SetState, type TaskHistory } from './flash/types';

// ---------- lists defined once ----------

export const PIECES_MODES = ['pieces', 'blocks', 'letters', 'hidden'] as const;
export const MOVES_DRAWINGS = ['roads', 'reach', 'knight'] as const;
export const STRATEGY_DRAWINGS = ['territory', 'kings', 'areas'] as const;
/** Every button of the board look picker, in the picker's order. */
export const OPTION_IDS = [...PIECES_MODES, ...MOVES_DRAWINGS, ...STRATEGY_DRAWINGS, 'box', 'diamond', 'flip', 'names', 'engine'] as const;
export const AGE_BANDS = ['kids', 'teens', 'adults'] as const;   // 8–12, 12–16, adult
export const EXPERIENCES = ['basic'] as const;                   // more levels later
export const LOCALES = ['pl', 'en'] as const;                    // pl is the default

/** The longest answer label, and Recognise answer "<game>: <moment>": longer ones wrap onto two lines on a phone. */
export const ANSWER_MAX = 40;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// ---------- board basics ----------

export const SquareSchema = z.string().regex(/^[a-h][1-8]$/).brand<'Square'>();
export type Square = z.infer<typeof SquareSchema>;

export const ColorSchema = z.enum(['w', 'b']);
export type Color = z.infer<typeof ColorSchema>;

/** A six-field FEN; whether the position is legal is checked by the rules adapter, not here. */
export const FenSchema = z.string().regex(/^\S+ [wb] \S+ \S+ \d+ \d+$/).brand<'Fen'>();
export type Fen = z.infer<typeof FenSchema>;

export const PositionSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('fen'), fen: FenSchema }),
  z.object({ kind: z.literal('pgn'), pgn: z.string().min(1), ply: z.number().int().min(0) }),
]);
export type PositionSource = z.infer<typeof PositionSourceSchema>;

// ---------- audience ----------

export const AgeBandSchema = z.enum(AGE_BANDS);
/** The look: one per age band, plus Kredki (crayons). */
export const THEME_FAMILIES = ['kids', 'teens', 'adults', 'crayons'] as const;
export const ThemeFamilySchema = z.enum(THEME_FAMILIES);
export type ThemeFamily = z.infer<typeof ThemeFamilySchema>;
export type AgeBand = z.infer<typeof AgeBandSchema>;
export const ExperienceSchema = z.enum(EXPERIENCES);
export type Experience = z.infer<typeof ExperienceSchema>;
export const LocaleSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof LocaleSchema>;

/** Text per age band; `kids` is required, the others fall back to the next younger. */
export const AgedTextSchema = z.object({
  kids: z.string().min(1),
  teens: z.string().min(1).optional(),
  adults: z.string().min(1).optional(),
});
export type AgedText = z.infer<typeof AgedTextSchema>;

// ---------- scenes ----------

/** The box's hints: switches under the board, not picker options. */
export const BOX_HINTS = ['push', 'gain', 'opp', 'stale', 'mate', 'plan', 'dtm', 'dtme', 'wall'] as const;
export type BoxHint = typeof BOX_HINTS[number];

export const OptionIdSchema = z.enum(OPTION_IDS);
export type OptionId = z.infer<typeof OptionIdSchema>;
/** What a board shows, one field per group: how the pieces look, one moves drawing, one strategy drawing, the diamond, the engine. */
export const BoardLookSchema = z.object({
  pieces: z.enum(PIECES_MODES),
  moves: z.enum(MOVES_DRAWINGS).optional(),
  /** Only with the knight view: an imaginary knight anywhere on an empty board, in place of the side's own knights. */
  virtual: z.boolean().optional(),
  strategy: z.enum(STRATEGY_DRAWINGS).optional(),
  /** The lone king's box: a switch of its own, so it goes with any strategy drawing. */
  box: z.boolean().optional(),
  /** Box hints, only with the box: which way to push the king, how much each move shrinks the box, where the attacking king stands. */
  push: z.boolean().optional(),
  gain: z.boolean().optional(),
  opp: z.boolean().optional(),
  stale: z.boolean().optional(),
  mate: z.boolean().optional(),
  plan: z.boolean().optional(),
  dtm: z.boolean().optional(),
  dtme: z.boolean().optional(),
  wall: z.boolean().optional(),
  diamond: z.boolean().optional(),
  engine: z.boolean().optional(),
}).refine((l) => !(l.diamond && (l.moves || l.strategy || l.box)), 'a drawing cannot be on the diamond');
export type BoardLook = z.infer<typeof BoardLookSchema>;

export const SceneSchema = z.object({
  position: PositionSourceSchema,
  look: BoardLookSchema,
  focus: z.array(SquareSchema).optional(),
  hideMoves: z.boolean().optional(),
  flip: z.boolean().optional(),
  locked: z.array(OptionIdSchema).optional(),   // forced off while the step's question is open
});
export type Scene = z.infer<typeof SceneSchema>;

// ---------- lessons ----------

export const LessonIdSchema = z.string().regex(SLUG).brand<'LessonId'>();
export type LessonId = z.infer<typeof LessonIdSchema>;
export const MomentIdSchema = z.string().regex(SLUG).brand<'MomentId'>();
export type MomentId = z.infer<typeof MomentIdSchema>;
/** "<lessonId>/<momentId>" */
export const MomentRefSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/).brand<'MomentRef'>();
export type MomentRef = z.infer<typeof MomentRefSchema>;

export const QuestionSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('choice'), prompt: AgedTextSchema,
    choices: z.array(z.string().min(1).max(ANSWER_MAX)).min(2).max(4), answer: z.number().int().min(0),
    right: AgedTextSchema.optional(),
  }).refine((q) => q.answer < q.choices.length, { message: 'the answer is not one of the choices', path: ['answer'] }),
  z.object({ kind: z.literal('tap'), prompt: AgedTextSchema, squares: z.array(SquareSchema).min(1), right: AgedTextSchema.optional() }),
  z.object({ kind: z.literal('recall'), prompt: AgedTextSchema.optional(), moment: MomentIdSchema, answer: z.enum(['yes', 'no']), right: AgedTextSchema.optional() }),
]);
export type Question = z.infer<typeof QuestionSchema>;

export const StepSchema = z.object({
  id: z.string().regex(SLUG),
  scene: SceneSchema,
  explain: AgedTextSchema,
  moment: MomentIdSchema.optional(),
  solve: z.object({ task: AgedTextSchema }).optional(),
  /** The child plays the game on with ▶ up to this ply before Next opens. */
  playTo: z.number().int().positive().optional(),
  question: QuestionSchema.optional(),
  audience: z.object({ ages: z.array(AgeBandSchema).optional(), experience: z.array(ExperienceSchema).optional() }).optional(),
});
export type Step = z.infer<typeof StepSchema>;

export const MomentSchema = z.object({
  id: MomentIdSchema,
  name: z.string().min(1),
  board: PositionSourceSchema,
  looksLike: z.array(MomentRefSchema).optional(),
});
export type Moment = z.infer<typeof MomentSchema>;

/** The rooms of the home screen, in order: everything about one topic together. */
export const ROOMS = ['patterns', 'games', 'endgames', 'openings'] as const;
export const RoomSchema = z.enum(ROOMS);
export type Room = z.infer<typeof RoomSchema>;
/** Pattern families: lessons and positions about one idea, filtered together. Names are in the messages. */
export const FAMILIES = ['f7-attack'] as const;
export const FamilySchema = z.enum(FAMILIES);
export type Family = z.infer<typeof FamilySchema>;

export const LessonSchema = z.object({
  id: LessonIdSchema,
  group: z.object({ kind: z.enum(['pattern', 'strategy', 'game', 'endgame']), id: z.string().regex(SLUG) }),
  title: z.string().min(1),
  about: AgedTextSchema,
  game: z.string().min(1).optional(),         // the name used in recognition answers
  experience: ExperienceSchema,
  moments: z.array(MomentSchema),
  steps: z.array(StepSchema).min(1),
  /** The library entry that is this lesson's board (a game): shown on the lesson's card. */
  library: z.string().regex(SLUG).optional(),
  /** Families besides the one a pattern lesson's group gives it. */
  family: z.array(FamilySchema).optional(),
});
export type Lesson = z.infer<typeof LessonSchema>;

export const LibraryEntrySchema = z.object({
  id: z.string().regex(SLUG),
  name: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  note: AgedTextSchema,
  source: PositionSourceSchema,
  look: BoardLookSchema.optional(),
  room: RoomSchema,
  family: z.array(FamilySchema).optional(),
});
export type LibraryEntry = z.infer<typeof LibraryEntrySchema>;

// ---------- the child's profile ----------

export const AVATARS = ['violet', 'orange', 'green', 'blue', 'pink', 'yellow'] as const;
export const AvatarSchema = z.enum(AVATARS);
export type Avatar = z.infer<typeof AvatarSchema>;

const profileFields = {
  id: z.string().min(1),
  name: z.string().optional(),
  age: AgeBandSchema,
  experience: ExperienceSchema,
  locale: LocaleSchema,
  theme: z.object({ family: ThemeFamilySchema, mode: z.enum(['light', 'dark', 'system']) }),
  pieceStyle: z.enum(['images', 'letters']),
  /** Names on every board square; unset means the age default (on for 8–12). */
  squareNames: z.boolean().optional(),
  /** The lesson opened last, for Kontynuuj on the home screen. */
  lastLesson: z.string().optional(),
  progress: z.record(z.string(), z.object({ reachedStep: z.string(), done: z.boolean() })),
};
/** Version 1 (phase 1): no avatar, unlocked views as layer names. Read only to migrate. */
export const ProfileV1Schema = z.object({ version: z.literal(1), ...profileFields, unlockedLayers: z.array(z.string()) });
/** Version 2: an avatar, unlocked views still as layer names. Read only to migrate. */
export const ProfileV2Schema = z.object({ version: z.literal(2), ...profileFields, unlockedLayers: z.array(z.string()), avatar: AvatarSchema });
/** Version 3: unlocked board look options, no flash state. Read only to migrate. */
export const ProfileV3Schema = z.object({ version: z.literal(3), ...profileFields, unlocked: z.array(OptionIdSchema), avatar: AvatarSchema });
/** Version 4: adds the Błysk flash state. Read only to migrate. */
export const ProfileV4Schema = z.object({ version: z.literal(4), ...profileFields, unlocked: z.array(OptionIdSchema), avatar: AvatarSchema, flash: FlashStateSchema });
/** The current profile: adds the results (tries at mate tasks, lesson runs, eksp). */
export const ProfileSchema = z.object({ version: z.literal(5), ...profileFields, unlocked: z.array(OptionIdSchema), avatar: AvatarSchema, flash: FlashStateSchema, stats: StatsSchema });
export type Profile = z.infer<typeof ProfileSchema>;
