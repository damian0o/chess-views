import { useEffect, useRef, useState } from 'react';
import { Redirect } from 'wouter';
import { ROUND_SIZE, SET_IDS, answerTask, currentTask, flashes, judge, startRound, type FlashRound, type FlashTask, type SetId } from '@core/flash/index';
import { seeded } from '@core/random';
import { openSession, sessionScene, type Session } from '@core/session';
import { showsSquareNames } from '@core/storage/index';
import type { Fen, Square } from '@core/types';
import { useApp, useAppStore } from '../appStore';
import { useT } from '../i18n';
import { Board } from '../board/Board';
import { Button } from '../ui/Button';
import { TopBar } from '../ui/TopBar';
import { ENDGAME_FLASH_SETS, seconds } from './shared';

const READY_MS = 700;
const RIGHT_MS = 600;

type Phase =
  | { kind: 'ready' | 'flash' | 'ask' | 'end' }
  | { kind: 'right' | 'wrong'; task: FlashTask; fen: Fen; tap?: Square };

const emptyBoard = (toMove: 'w' | 'b') => `8/8/8/8/8/8/8/8 ${toMove} - - 0 1` as Fen;
const sceneOf = (fen: Fen, focus: Square[] = []) => ({ ...sessionScene(openSession({ kind: 'fen', fen }) as Session), focus });

/** #/flash/<set>: an unknown set goes back to the list; a known one plays a round, new on every visit. */
export function FlashRun({ set }: { set: string }) {
  if (!(SET_IDS as readonly string[]).includes(set)) return <Redirect to="/flash" replace />;
  return <Round set={set as SetId} />;
}

interface Built { round: FlashRound; rand: () => number }

/**
 * Shows "Uwaga…" at once and builds the round after that first paint (the K+P table takes a moment on
 * a phone), so the tap that opened it answers straight away. The 700 ms pause counts from the ready round.
 */
function Round({ set }: { set: SetId }) {
  const t = useT();
  const store = useAppStore();
  const player = useApp((s) => s.player);
  const [built, setBuilt] = useState<Built | null>(null);

  useEffect(() => {
    if (built) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        const seed = Math.floor(Math.random() * 2 ** 31);
        const s = store.getState();
        // Only "Pozycje z lekcji" draws on lessons and the library.
        const round = startRound(s.flashState(), set, set === 'lesson-positions' ? s.flashContent() : { positions: [] }, seed);
        setBuilt({ round, rand: seeded(seed + 1) });
      }, 0);
    });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [built, set, store]);

  if (built) return <Play set={set} initial={built.round} rand={built.rand} again={() => setBuilt(null)} />;
  return (
    <>
      <TopBar title={t(`flashSet_${set}`)} up={{ to: '/flash', label: t('flash') }} />
      <main className="mx-auto flex max-w-xl flex-col gap-2 px-4 pb-4 pt-1">
        <p aria-live="polite" className="min-h-8 text-center text-2xl font-black">{t('flashReady')}</p>
        <Board scene={sceneOf(emptyBoard('w'))} pieceStyle={player?.pieceStyle ?? 'images'} squareNames={!!player && showsSquareNames(player)} />
      </main>
    </>
  );
}

function Play({ set, initial, rand, again }: { set: SetId; initial: FlashRound; rand: () => number; again: () => void }) {
  const t = useT();
  const store = useAppStore();
  const player = useApp((s) => s.player);
  const locale = player?.locale ?? 'pl';
  const [round, setRound] = useState(initial);
  const [phase, setPhase] = useState<Phase>({ kind: 'ready' });
  const askedAt = useRef(0);
  const task = currentTask(round);
  const flashing = flashes(round.setState, set);

  // After an answer: the next task, or the end, where the round is saved (only here, once).
  const next = (r: FlashRound) => {
    if (currentTask(r)) { setPhase({ kind: 'ready' }); return; }
    setPhase({ kind: 'end' });
    void store.getState().saveFlashRound(r);
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    const after = (ms: number, then: () => void) => { const id = setTimeout(then, ms); return () => clearTimeout(id); };
    switch (phase.kind) {
      case 'ready': return currentTask(round) ? after(READY_MS, () => setPhase({ kind: flashing ? 'flash' : 'ask' })) : undefined;
      case 'flash': return after(round.setState.ms, () => setPhase({ kind: 'ask' }));
      case 'ask': askedAt.current = Date.now(); return undefined;
      case 'right': return after(RIGHT_MS, () => nextRef.current(round));
      default: return undefined;
    }
  }, [phase, round, flashing]);


  const answer = (value: Square | 'win' | 'draw') => {
    if (phase.kind !== 'ask' || !task) return;
    const right = judge(task, value);
    const shown = flashing ? task.after : task.fen;
    setRound(answerTask(round, right, Date.now() - askedAt.current, rand));
    setPhase({ kind: right ? 'right' : 'wrong', task, fen: shown, ...(value !== 'win' && value !== 'draw' ? { tap: value } : {}) });
  };

  const total = Math.min(round.queue.length, ROUND_SIZE);
  const empty = !task && phase.kind === 'ready';
  const topBar = (
    <TopBar title={t(`flashSet_${set}`)} up={{ to: '/flash', label: t('flash') }}
      extra={phase.kind !== 'end' && !empty && <span className="font-bold text-ink-soft">{Math.min(round.answers.length + (phase.kind === 'right' || phase.kind === 'wrong' ? 0 : 1), total)}/{total}</span>} />
  );

  if (empty) {
    return (
      <>
        {topBar}
        <main className="mx-auto max-w-xl p-6 text-center"><p className="text-xl font-bold">{t('flashEmpty')}</p></main>
      </>
    );
  }

  if (phase.kind === 'end') {
    const score = round.answers.filter((a) => a.right).length;
    return (
      <>
        {topBar}
        <main className="mx-auto flex max-w-xl flex-col items-center gap-4 p-6 text-center">
          <p className="text-4xl font-black">{t('flashScore', { n: score, total: round.answers.length })}</p>
          <p className="text-xl font-bold">{flashing ? t('flashTime', { s: seconds(round.setState.ms, locale) }) : t('flashNoFlash')}</p>
          {flashing && <p className="text-ink-soft">{t('flashBest', { s: seconds(round.setState.bestMs, locale) })}</p>}
          <Button onPress={again}>{t('flashAgain')}</Button>
        </main>
      </>
    );
  }

  const shownTask = phase.kind === 'right' || phase.kind === 'wrong' ? phase.task : task!;
  const scene =
    phase.kind === 'ready' ? sceneOf(emptyBoard(shownTask.toMove))
    : phase.kind === 'flash' ? sceneOf(shownTask.fen)
    : phase.kind === 'ask' ? sceneOf(flashing ? shownTask.after : shownTask.fen)
    : phase.kind === 'right' ? sceneOf(phase.fen)
    : sceneOf(shownTask.fen, shownTask.hint);
  const tap = phase.kind === 'right' || phase.kind === 'wrong' ? phase.tap : undefined;
  const ask = shownTask.ask;
  const question = ask.kind === 'where' ? t(`flashWhere_${ask.piece.color}${ask.piece.type}`) : t('flashWinOrDraw');
  const told = phase.kind === 'wrong' && ask.kind === 'result';
  const prompt = phase.kind === 'ready' ? t('flashReady') : phase.kind === 'flash' ? ' '
    : phase.kind === 'right' ? '✓' : told ? t(ask.answer === 'win' ? 'flashWasWin' : 'flashWasDraw') : question;
  const toMove = (ENDGAME_FLASH_SETS as readonly string[]).includes(set) ? t(shownTask.toMove === 'b' ? 'toMoveBlack' : 'toMoveWhite') : null;

  return (
    <>
      {topBar}
      <main className="mx-auto flex max-w-xl flex-col gap-2 px-4 pb-4 pt-1">
        <p aria-live="polite" className={`min-h-8 text-center text-2xl font-black ${phase.kind === 'right' || told ? 'text-good' : ''}`}>{prompt}</p>
        {toMove && <p className="text-center font-bold text-ink-soft">{toMove}</p>}
        <Board scene={scene} pieceStyle={player?.pieceStyle ?? 'images'} squareNames={!!player && showsSquareNames(player)}
          onSquare={phase.kind === 'ask' && ask.kind === 'where' ? answer : undefined}
          tapMarks={tap ? (phase.kind === 'right' ? { right: tap } : { wrong: tap }) : {}} />
        {(phase.kind === 'ask' || told) && ask.kind === 'result' && (
          <div className="grid grid-cols-2 gap-3">
            {(['win', 'draw'] as const).map((v) => {
              // After a wrong answer both stay, disabled: the right one in the good colour, the chosen (other) one in the bad.
              const mark = !told ? undefined : v === ask.answer ? 'right' : 'wrong';
              return (
                <Button key={v} className={`min-h-16 text-xl ${mark ? 'disabled:opacity-100!' : ''}`} data-mark={mark}
                  tone={mark === 'right' ? 'good' : mark === 'wrong' ? 'danger' : v === 'win' ? 'primary' : 'secondary'}
                  isDisabled={told} onPress={() => answer(v)}>
                  {t(v === 'win' ? 'flashWin' : 'flashDraw')}
                </Button>
              );
            })}
          </div>
        )}
        {phase.kind === 'wrong' && <Button className="min-h-16 text-xl" onPress={() => next(round)}>{t('next')}</Button>}
      </main>
    </>
  );
}
