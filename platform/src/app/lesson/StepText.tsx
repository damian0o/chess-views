import type { LessonRun } from '@core/lessons/run';
import { useT, useText } from '../i18n';
import { ChessText } from '../board/MoveChip';
import { textPositions } from './textPositions';

/** What the step asks: its text for the player's age, a find-the-move task, the play-through hint, and (when asked) the question's prompt. */
export function StepText({ run, withPrompt = false }: { run: LessonRun; withPrompt?: boolean }) {
  const t = useT(); const tx = useText();
  const step = run.step;
  const prompt = step.question?.prompt;
  const fen = () => textPositions(run);   // only when the text names a move
  // Pictures of pieces would give away a board that hides them (blocks, letters, hidden).
  const plain = run.look.pieces !== 'pieces';
  return (
    <>
      <p data-step-text tabIndex={-1} className="text-step leading-relaxed outline-none"><ChessText text={tx(step.explain)} fen={fen} plain={plain} /></p>
      {step.solve && <p className="font-black"><ChessText text={tx(step.solve.task)} fen={fen} plain={plain} /></p>}
      {run.gate?.kind === 'play' && <p className="font-black">{t('playToEnd')}</p>}
      {withPrompt && prompt && <p className="text-lg font-black"><ChessText text={tx(prompt)} fen={fen} plain={plain} /></p>}
    </>
  );
}
