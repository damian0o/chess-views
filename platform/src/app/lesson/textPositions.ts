import { sceneOfRun } from '@core/scene';
import { loadGame } from '@core/chess/rules';
import type { LessonRun } from '@core/lessons/run';
import type { Step } from '@core/types';

const games = new WeakMap<Step, string[]>();

/** Where a step's text names its moves: the board now, then every position of the step's game (its text may tell the whole game). */
export function textPositions(run: LessonRun): string[] {
  const now = sceneOfRun(run).fen;
  const pos = run.step.scene.position;
  if (pos.kind !== 'pgn') return [now];
  let all = games.get(run.step);
  if (!all) {
    try { const g = loadGame({ ...pos, ply: 0 }); all = Array.from({ length: g.length + 1 }, (_, i) => g.fen(i)); } catch { all = []; }
    games.set(run.step, all);
  }
  return [now, ...all];
}
