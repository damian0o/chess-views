/** Błysk (flash recognition) state kept in the profile: per-set time and per-task history. */
import { z } from 'zod';

export const SET_IDS = ['king-alone', 'one-piece', 'few-pieces', 'lesson-positions', 'kqk-where', 'krk-where', 'kpk-where', 'win-or-draw'] as const;
export type SetId = (typeof SET_IDS)[number];

export interface SetState {
  /** Current flash time. */
  ms: number;
  /** Fastest flash time reached. */
  bestMs: number;
  rounds: number;
  stage?: 'judge' | 'flash';
  recent?: { right: boolean; rtMs: number }[];
}
export interface TaskHistory { seen: number; streak: number; lastRtMs: number; lastRound: number; dueRound: number }
export interface FlashState { round: number; sets: Partial<Record<SetId, SetState>>; tasks: Record<string, TaskHistory> }

export const EMPTY_FLASH: FlashState = { round: 0, sets: {}, tasks: {} };

const count = z.number().int().nonnegative();
export const SetIdSchema = z.enum(SET_IDS);
export const SetStateSchema: z.ZodType<SetState> = z.object({
  ms: z.number().positive(),
  bestMs: z.number().positive(),
  rounds: count,
  stage: z.enum(['judge', 'flash']).optional(),
  recent: z.array(z.object({ right: z.boolean(), rtMs: z.number().nonnegative() })).max(10).optional(),
});
export const TaskHistorySchema: z.ZodType<TaskHistory> = z.object({
  seen: count, streak: count, lastRtMs: z.number().nonnegative(), lastRound: count, dueRound: count,
});
export const FlashStateSchema: z.ZodType<FlashState> = z.object({
  round: count,
  sets: z.partialRecord(SetIdSchema, SetStateSchema),
  tasks: z.record(z.string(), TaskHistorySchema),
});
