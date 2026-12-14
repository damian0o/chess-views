import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useSearch } from 'wouter';
import { sessionHref, sessionScene } from '@core/session';
import type { Square } from '@core/types';
import { showsSquareNames } from '@core/storage/index';
import { useApp, useAppStore } from '../appStore';
import { useT, useText } from '../i18n';
import { Board } from '../board/Board';
import { MoveStrip } from '../board/MoveStrip';
import { SideTabs } from '../board/SideTabs';
import { BoardMenu } from '../board/BoardMenu';
import { LookPicker } from '../lesson/LookPicker';
import { LegendPopup } from '../lesson/LegendPopup';
import { TopBar } from '../ui/TopBar';
import { Button } from '../ui/Button';
import { Toggle } from '../ui/Toggle';
import { ROOM_NAME } from '../rooms/names';
import { useAnalysis } from '../board/useAnalysis';
import { EnginePanel } from '../board/EnginePanel';
import { EvalBar } from '../board/EvalBar';
import { EntryInfo } from '../board/EntryInfo';
import { Arrows } from '../board/Arrows';
import { GuessPanel, type Guess } from '../board/GuessPanel';
import { tapGuess, type GuessState } from '@core/guess';
import type { MessageKey } from '@core/i18n/index';
import { BOX_HINTS, OPTION_IDS, type BoxHint, type Fen } from '@core/types';
import { optionStates, optionsOf } from '@core/look';
import { analyse, boardFromFen, kingBox, knightSide, knightStepsTo } from '@core/analysis/index';
import { judgeable } from '@core/engine/index';
import { fenOf, playEnd, previousTurn, toMove } from '@core/play';
import { loadGame, playMove } from '@core/chess/rules';
import { formatSan } from '@core/chess/san';
import { boxGains, kingStepsToHelp, mateMoves, planOf, type BoxGain } from '@core/boxhints';
import { usePlanLine } from '../board/usePlan';
import { useMateCounts } from '../board/useMateCounts';
import { useTable } from '../board/useTable';
import { heavyOf, mateDistance, tablesMateAfter } from '@core/tablebase';
import { randomMateStart } from '@core/tasks';
import type { Try } from '@core/stats';
import { taskHref } from '../rooms/PositionList';
import type { DotGain } from '../board/layers/Picked';
import { usePlay } from '../board/usePlay';
import { MoveChip, useMovePictures } from '../board/MoveChip';
import { moveInfo } from '@core/moveinfo';
import { PlayPanel } from '../board/PlayPanel';

const ALL_OPTIONS = [...OPTION_IDS];
const END_TONE = { won: 'bg-[var(--board-good)] text-white', lost: 'bg-ink text-surface', draw: 'bg-accent text-accent-ink' } as const;

/** The address on screen, its query in one spelling so it compares with sessionHref. */
const addressOf = (path: string, search: string) => { const q = new URLSearchParams(search).toString(); return q ? `${path}?${q}` : path; };

/**
 * #/board?fen=…|pgn=…&ply=&pieces=&moves=&strategy=&diamond=1&engine=1&flip=1 — any position or game, every board look option mixed freely.
 * #/position/<id>?… — a library entry, with its name and note above the board. The address follows the board.
 */
export function FreeBoard({ entryId }: { entryId?: string } = {}) {
  const t = useT(); const tx = useText();
  const [path, navigate] = useLocation();
  const search = useSearch();
  const here = addressOf(path, search);
  const store = useAppStore();
  const session = useApp((s) => s.session);
  const player = useApp((s) => s.player);
  const boardFrom = useApp((s) => s.boardFrom);
  const library = useApp((s) => s.libraryList)();
  const [noteOpen, setNoteOpen] = useState(false);
  const [knight, setKnight] = useState<Square | undefined>(() => { const sq = new URLSearchParams(search).get('sq'); return sq && /^[a-h][1-8]$/.test(sq) ? sq as Square : undefined; });
  const fen = session?.game.fen(session.ply);
  const engineOn = !!session?.look.engine;
  const [guessing, setGuessing] = useState(false);
  const [pick, setPick] = useState<GuessState>({});
  const [hint, setHint] = useState<MessageKey | null>(null);
  const [guess, setGuess] = useState<Guess | null>(null);
  const [revealed, setRevealed] = useState(false);
  const play = usePlay();
  // Silnik: the board's position, or in a game the child's position on the child's turn (never while the computer thinks).
  const engineFen = play.game ? fenOf(play.game) : fen;
  const engineNow = engineOn && (!play.game || (toMove(play.game) === play.game.me && !play.thinking && !playEnd(play.game)));
  const { state: analysis, retry } = useAnalysis((engineFen ?? '') as never, !!session && engineNow, { depth: 10, multipv: 5 });
  const pictures = useMovePictures() && session?.look.pieces === 'pieces';
  const playing = !!play.game;
  const [playHint, setPlayHint] = useState<MessageKey | null>(null);
  // The preview: a long press on a piece offers it; then a dot shows the board after that move, nothing played.
  const [bubble, setBubble] = useState<Square | null>(null);
  const [preview, setPreview] = useState<{ from: Square; to?: Square } | null>(null);
  useEffect(() => { setBubble(null); setPreview(null); }, [fen, play.game]);
  // A mate task: `task=<entry id>` in the address starts the game at once; any game from a king and queen (or rook)
  // against a king, on a library board or a task, is a try that is saved when it ends.
  const params = new URLSearchParams(search);
  const taskParam = params.get('task');
  params.delete('task');
  const hereNoTask = addressOf(path, params.toString());
  const [taskId, setTaskId] = useState<string | null>(null);
  const pendingStart = useRef(false);
  useEffect(() => { if (taskParam) { setTaskId(taskParam); pendingStart.current = true; } }, [taskParam]);
  const tryRef = useRef<{ key: string; start: string; firstAt: number | null; undos: number; len: number; done: boolean; helps: Set<string> } | null>(null);
  const [lastTry, setLastTry] = useState<{ xp: number; moves: number; ideal: number; helped: boolean } | null>(null);
  const resetGuess = () => { setPick({}); setHint(null); setGuess(null); setRevealed(false); };
  // A new position starts a new guess.
  useEffect(() => { resetGuess(); }, [fen, engineOn, session?.look.moves]);
  // Another position on the board ends the game against the computer.
  const { stop: stopPlay } = play;
  useEffect(() => { stopPlay(); }, [fen, stopPlay]);
  // A picked piece belongs to one position: take back, start again or end lets it go.
  useEffect(() => { setPick({}); }, [play.game]);
  // The task's game starts once its board is on screen.
  useEffect(() => {
    if (!pendingStart.current || !session || !fen || sessionHref(session) !== hereNoTask) return;
    pendingStart.current = false;
    play.start(fen as Fen);
  });
  // Follow the game for its try: a fresh start, the first move (the clock), take-backs, and the end.
  const taskKey = session?.entry?.id ?? taskId;
  const recordTry = useApp((s) => s.recordTry);
  useEffect(() => {
    const g = play.game;
    if (!g) { tryRef.current = null; return; }
    const startFen = g.fens[0]!;
    const cur = tryRef.current;
    if (!cur || cur.start !== startFen || g.fens.length === 1) {
      tryRef.current = taskKey && heavyOf(startFen) && mateDistance(startFen) !== null
        ? { key: taskKey, start: startFen, firstAt: null, undos: 0, len: g.fens.length, done: false, helps: new Set<string>() } : null;
      if (g.fens.length === 1) setLastTry(null);
      return;
    }
    if (g.fens.length < cur.len) cur.undos++;
    if (cur.firstAt === null && g.fens.length > 1) cur.firstAt = Date.now();
    cur.len = g.fens.length;
    const end = playEnd(g);
    if (end && !cur.done) {
      cur.done = true;
      const mine = g.fens.slice(0, -1).filter((f) => (f.split(' ')[1] ?? 'w') === g.me).length;
      const ideal = mateDistance(startFen as Fen) ?? 0;
      const t0: Try = { at: Date.now(), ms: Math.max(0, Date.now() - (cur.firstAt ?? Date.now())), moves: mine, ideal,
        result: end.kind === 'mate' && end.winner === g.me ? 'mate' : end.kind === 'stalemate' ? 'stalemate' : 'draw', undos: cur.undos,
        ...(cur.helps.size ? { helps: [...cur.helps].sort() } : {}) };
      void recordTry(cur.key, t0).then((xp) => setLastTry({ xp, moves: mine, ideal, helped: cur.helps.size > 0 }));
    }
  }, [play.game, taskKey, recordTry]);
  // Every hint on at any time during the try is noted: hints cost eksp (small ones half, big ones four fifths).
  useEffect(() => {
    const cur = tryRef.current;
    if (!cur || cur.done || !session) return;
    for (const h of BOX_HINTS) if (session.look[h] && session.look.box) cur.helps.add(h);
    if (session.look.engine) cur.helps.add('engine');
    if (preview) cur.helps.add('preview');
  });
  const HINT: Record<string, MessageKey> = { opponent: 'guessOpponent', empty: 'guessEmpty', illegal: 'guessIllegal', stuck: 'guessStuck' };
  const onGuessTap = (sq: Square) => {
    if (!fen || guess) return;
    const r = tapGuess(pick, sq, fen as Fen);
    setPick(r.state);
    if (r.result.kind === 'ignore') setHint(HINT[r.result.reason]!);
    else if (r.result.kind === 'guess') { setGuess({ move: r.result.move, san: r.result.san }); setHint(null); }
    else setHint(null);
  };
  const onPlayTap = (sq: Square) => {
    // Only on the child's turn: never while the computer thinks, after a failed reply or once the game is over.
    if (!play.game || play.thinking || playEnd(play.game) || toMove(play.game) !== play.game.me) return;
    const r = tapGuess(pick, sq, fenOf(play.game));
    setPick(r.state);
    if (r.result.kind === 'ignore') setPlayHint(HINT[r.result.reason]!);
    else if (r.result.kind === 'guess') { play.move(r.result.move.uci); setPlayHint(null); }
    else setPlayHint(null);
  };

  // The address opens a session only when it differs from the board on screen (one owner, no loop).
  useEffect(() => {
    const st = store.getState();
    const cur = st.session;
    if (cur && sessionHref(cur) === here) return;
    if (entryId !== undefined) { st.openPosition(entryId, new URLSearchParams(search)); return; }
    if (cur && !search) return;
    st.openBoard(new URLSearchParams(search));
  }, [here, entryId, search, store]);
  // The board writes the address only when the board changes, and at most once per pause (Safari limits
  // replaceState bursts); an address change alone never writes back.
  const hereRef = useRef(here);
  hereRef.current = here;
  useEffect(() => {
    if (!session) return;
    const h = sessionHref(session);
    if (h === hereRef.current) return;
    const timer = setTimeout(() => {
      if (h !== hereRef.current) { try { navigate(h, { replace: true }); } catch { /* address not updated */ } }
    }, 300);
    return () => clearTimeout(timer);
  }, [session, navigate]);
  // A library board's note opens once when the board opens: it often sets the task ("how do you stop it?").
  const openedEntry = session?.entry?.id;
  useEffect(() => {
    if (!openedEntry || store.getState().noteShownFor === openedEntry) return;
    store.setState({ noteShownFor: openedEntry });
    setNoteOpen(true);
  }, [openedEntry, store]);
  // The arrow keys step through the game's moves, never while a game against the computer is on.
  const playingRef = useRef(playing);
  playingRef.current = playing;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest?.('[role=grid],[role=listbox],[role=dialog],[role=slider]'))) return;
      if (playingRef.current) return;
      if (e.key === 'ArrowLeft') store.getState().stepPly(-1);
      if (e.key === 'ArrowRight') store.getState().stepPly(1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [store]);

  // The engine's plan (a hook, so before the early return): only on the boxing side's turn, never while the computer thinks.
  const planBase = session?.look.plan ? ((play.game ? fenOf(play.game) : fen) as Fen | undefined) : undefined;
  const planBox = planBase ? kingBox(boardFromFen(planBase)) : null;
  const planFen = planBase && planBox && !play.thinking && !(play.game && playEnd(play.game)) && planBase.split(' ')[1] !== planBox.color ? planBase : null;
  const planLine = usePlanLine(planFen);
  // Mate in N for each move of the picked piece (Mat za), also a hook, so here.
  const pickFrom = preview?.from ?? pick.from;
  const dtmFen = session?.look.dtme && pickFrom && !play.thinking ? ((play.game ? fenOf(play.game) : fen) as Fen | undefined) ?? null : null;
  const dtmTos = dtmFen && pickFrom ? loadGame({ kind: 'fen', fen: dtmFen }).legalMoves(dtmFen).filter((m) => m.from === pickFrom).map((m) => m.to as Square) : [];
  const mateCounts = useMateCounts(dtmFen, pickFrom ?? null, dtmTos);
  // Mat za (tablice): the app's own table for king and queen or rook against king.
  const tbFen = session?.look.dtm ? ((play.game ? fenOf(play.game) : fen) as Fen | undefined) ?? null : null;
  const tbPiece = tbFen ? heavyOf(tbFen) : null;
  const tbReady = useTable(tbPiece);

  if (!session) return null;
  const entry = session.entry ? library.find((e) => e.id === session.entry!.id) : undefined;
  const taskEntry = taskId ? library.find((e) => e.id === taskId) : undefined;
  const taskFor = entry ?? taskEntry;
  const startFen = play.game?.fens[0] as Fen | undefined;
  const heavy = startFen ? heavyOf(startFen) : null;
  const newRandom = taskFor && heavy ? () => navigate(taskHref(taskFor, randomMateStart(heavy))) : null;
  // Back to the room the board was opened from; a library board opened straight from a link goes to its own room.
  const fromRoom = boardFrom?.match(/^\/room\/(\w+)(\?tab=\w+)?$/);
  const roomFrom = fromRoom?.[1] ?? entry?.room ?? taskEntry?.room;
  const upFrom = roomFrom && roomFrom in ROOM_NAME ? { to: `/room/${roomFrom}${fromRoom?.[1] === roomFrom ? fromRoom[2] ?? '' : ''}`, label: t(ROOM_NAME[roomFrom as keyof typeof ROOM_NAME]) } : undefined;
  const sessionView = sessionScene(session);
  const baseScene = play.game ? { ...sessionView, fen: fenOf(play.game), ply: 0, moves: [], data: analyse(fenOf(play.game), session.look) } : sessionView;
  const baseFen = baseScene.fen as Fen;
  const movesFrom = (sq: Square) => loadGame({ kind: 'fen', fen: baseFen }).legalMoves(baseFen, sq);
  // The previewed move (a pawn reaching the end becomes a queen) and the board after it.
  const previewMove = preview?.to ? movesFrom(preview.from).filter((m) => m.to === preview.to).sort((a) => (a.promotion === 'q' ? -1 : 0))[0] : undefined;
  const previewUci = previewMove ? `${previewMove.from}${previewMove.to}${previewMove.promotion ?? ''}` : null;
  const after = previewUci ? playMove(baseFen, previewUci) : null;
  const scene = after ? { ...baseScene, fen: after.fen, ply: 0, moves: [], data: analyse(after.fen, session.look) } : baseScene;
  const names = !!player && showsSquareNames(player);
  // How the game ended, for the banner on the board.
  const ended = play.game ? playEnd(play.game) : null;
  const gameEnd = play.game && ended ? (ended.kind === 'mate'
    ? (ended.winner === play.game.me ? { tone: 'won' as const, emoji: '🏆', text: t('playWon') } : { tone: 'lost' as const, emoji: '🤖', text: t('playLost') })
    : { tone: 'draw' as const, emoji: '🤝', text: t(ended.kind === 'stalemate' ? 'playStalemate' : ended.reason === 'fifty' ? 'playDrawFifty' : 'playDrawMaterial') }) : null;
  // The engine's plan, only on the boxing side's turn and never while the computer thinks.
  const plan = planLine && !after ? planOf(planLine.fen, planLine.pv) : null;
  // The plan in words: 1. Wh6 Kd7 2. Wf6 …, numbered from the position's own move number.
  // For 8–12 the plan's moves are pictures, each read in the position before it.
  const planPictures = (sans: string[]): ReactNode => {
    if (!planLine) return null;
    const no = Number(scene.fen.split(' ')[5] ?? 1) || 1;
    let f = planLine.fen;
    return sans.map((san, i) => {
      const info = moveInfo(f, san);
      const next = planLine.pv[i] ? playMove(f, planLine.pv[i]!) : null;
      if (next) f = next.fen;
      return <Fragment key={i}>{i % 2 === 0 ? `${i > 0 ? ' ' : ''}${no + i / 2}. ` : ' '}{info ? <MoveChip info={info} /> : formatSan(san, player?.locale ?? 'pl')}</Fragment>;
    });
  };
  const planWords = (sans: string[]) => {
    const no = Number(scene.fen.split(' ')[5] ?? 1) || 1;
    return sans.map((san, i) => `${i % 2 === 0 ? `${no + i / 2}. ` : ''}${formatSan(san, player?.locale ?? 'pl')}`).join(' ');
  };
  const planText = plan?.first ? (plan.first === 'k'
    ? t(plan.holder === 'r' ? 'planKingR' : 'planKingQ')
    : t(plan.holder === 'r' ? 'planMoveR' : 'planMoveQ')) : null;
  const kingSteps = session.look.opp && scene.data.box && !after ? kingStepsToHelp(scene.fen as Fen) : null;
  // While playing, the box line says how much the box changed since the child's previous turn.
  const before = after ? baseFen : play.game && scene.data.box ? previousTurn(play.game) : null;
  const boxBefore = before ? analyse(before, { pieces: 'pieces', box: true }).box : null;
  const HINT_LABEL: Record<BoxHint, MessageKey> = { push: 'hintPush', gain: 'hintGain', opp: 'hintOpp', stale: 'hintStale', mate: 'hintMate', plan: 'hintPlan', dtm: 'hintDtm', dtme: 'hintDtmEngine', wall: 'hintWall' };
  const boxLine = session.look.box
    ? (
      <div className="flex flex-wrap items-center gap-2">
        <p data-box-count className="font-black">{scene.data.box
          ? ended?.kind === 'mate' ? t('boxMated') : (boxBefore ? t('boxChange', { from: boxBefore.cells.length, count: scene.data.box.cells.length }) : t('boxCount', { count: scene.data.box.cells.length }))
          : t('boxNone')}</p>
        {planText && <p data-plan-text className="w-full font-bold">{planText}</p>}
        {plan && plan.sans.length > 0 && <p data-plan-line className="w-full font-bold text-ink-soft">{pictures && planLine
          ? <>{t('planLine', { line: '' }).trim()} {planPictures(plan.sans)}</>
          : t('planLine', { line: planWords(plan.sans) })}</p>}
        {session.look.opp && kingSteps !== null && !ended && (
          <p data-king-steps className="w-full font-bold">{kingSteps === 0 ? t('kingHelping') : t('kingSteps', { count: kingSteps })}</p>
        )}
        {scene.data.box && (session.look.opp || session.look.mate) && mateMoves(scene.fen as Fen).length > 0 && (
          <p data-mate-hint className="w-full font-black"><span aria-hidden="true">⭐ </span>{t('mateInOne')}</p>
        )}
        {scene.data.box && (
          <div role="group" aria-label={t('hintGroup')} className="flex flex-wrap gap-1.5">
            {BOX_HINTS.map((h) => (
              <button key={h} type="button" aria-pressed={!!session.look[h]} onClick={() => store.getState().toggleHint(h)}
                className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-bold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${session.look[h] ? 'bg-ink text-surface' : 'bg-surface text-ink'}`}>
                {t(HINT_LABEL[h])}
              </button>
            ))}
          </div>
        )}
      </div>
    )
    : null;
  // The knight view's line: how far each of our knights is from the tapped square, and the switch to the virtual knight.
  const knightBoard = session.look.moves === 'knight' ? boardFromFen(scene.fen) : null;
  const knightsOf = play.game?.me ?? (session.flip ? 'b' as const : 'w' as const);
  const ourKnights = knightBoard ? knightStepsTo(knightBoard, knightSide(knightBoard, knightsOf), knight ?? '') : [];
  const knightWords = session.look.virtual ? t('knightTapVirtual')
    : ourKnights.length === 0 ? t('knightNone')
      : !knight || ourKnights.some((k) => k.square === knight) ? t('knightTapSquare')
        : `${t('knightTo', { square: knight })} ${ourKnights.map((k) => t('knightFrom', { square: k.square, steps: k.n === null ? t('knightNoWay') : t('knightSteps', { count: k.n }) })).join(' · ')}`;
  const knightLine = knightBoard && (
    <div className="flex flex-wrap items-center gap-2">
      {!playing && <p data-knight-line role="status" className="font-black">{knightWords}</p>}
      <button type="button" aria-pressed={!!session.look.virtual} onClick={() => store.getState().toggleVirtual()}
        className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-bold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${session.look.virtual ? 'bg-ink text-surface' : 'bg-surface text-ink'}`}>
        {t('knightVirtual')}
      </button>
    </div>
  );
  const canPlay = !!fen && judgeable(fen as Fen);
  // A dot's label: Mat for a mating move, Pat for stalemate (only with its switch), else how much the box changes.
  // A dot's labels: the box change (Ile mniej), Mat or Pat above; mate in N from the tables and from the engine under it, both
  // when both are on, so they can be compared.
  const dotGain = (g: BoxGain, stale: boolean, mate: boolean): DotGain => {
    const count = (n: number | null | undefined) => (n === undefined ? '…' : n === null ? '–' : String(n));
    const tb = session.look.dtm && pickFen && pickFrom
      ? (!tbPiece ? null : !tbReady ? undefined : tablesMateAfter(pickFen, `${pickFrom}${g.to}`))
      : undefined;
    const under = {
      ...(session.look.dtm ? { tables: count(tb) } : {}),
      ...(session.look.dtme ? { engine: count(mateCounts[g.to]) } : {}),
    };
    if (mate && g.mate) return { text: t('gainMate'), tone: 'good', ...under };
    if (stale && g.warn === 'stalemate') return { text: t('gainStale'), tone: 'danger', ...under };
    if (!session.look.gain) return { ...under, ...(g.threat ? { text: '⚠', tone: 'warn' as const } : {}) };
    const base = g.delta < 0 ? `−${-g.delta}` : g.delta > 0 ? `+${g.delta}` : '0';
    // ⚠: the lone king can attack the piece next move.
    const text = g.threat ? `${base}⚠` : base;
    return g.warn === 'hanging' ? { text, tone: 'danger', ...under } : g.threat ? { text, tone: 'warn', ...under } : { text, ...under };
  };
  // The picked piece and where it can go, from the position the tap was judged on.
  const pickFen = (play.game ? fenOf(play.game) : fen) as Fen | undefined;
  const picked = pickFrom && pickFen
    ? {
      from: pickFrom,
      to: loadGame({ kind: 'fen', fen: pickFen }).legalMoves(pickFen).filter((m) => m.from === pickFrom).map((m) => m.to as Square),
      ...(session.look.gain || session.look.dtm || session.look.dtme ? { gains: Object.fromEntries(boxGains(pickFen, pickFrom).map((g) => [g.to, dotGain(g, !!session.look.stale, !!session.look.mate)])) } : {}),
    }
    : undefined;
  // A preview needs a quiet board: not in the guess game or the knight view, not while the computer thinks, and in a game only on the child's turn.
  const myTurn = !play.game || (toMove(play.game) === play.game.me && !play.thinking && !ended);
  const canPreview = !guessing && session.look.moves !== 'knight' && myTurn && !session.look.diamond;
  const onLongPress = (sq: Square) => {
    if (!canPreview || movesFrom(sq).length === 0) return;
    setPick({}); setPreview(null); setBubble(sq);
  };
  const onPreviewTap = (sq: Square) => {
    if (bubble) { setBubble(null); return; }
    if (!preview) return;
    if (movesFrom(preview.from).some((m) => m.to === sq)) setPreview({ from: preview.from, to: sq });
    else if (sq === preview.from) setPreview({ from: preview.from });
    else if (movesFrom(sq).length > 0) setPreview({ from: sq });
  };
  // The same square again clears the question; the virtual knight always stands somewhere.
  const onKnightTap = (sq: Square) => setKnight((was) => (was === sq && !session.look.virtual ? undefined : sq));
  const playPreview = () => { if (previewUci && play.game) { play.move(previewUci); setPreview(null); setPick({}); } };
  // Where the bubble sits: above its square (below it on the top row), kept inside the board at the edges.
  const bubbleAt = (sq: Square) => {
    let col = sq.charCodeAt(0) - 97, row = 8 - Number(sq[1]);
    if (session.flip) { col = 7 - col; row = 7 - row; }
    const x = col === 0 ? '0%' : col === 7 ? '-100%' : '-50%';
    const left = col === 0 ? 0 : col === 7 ? 100 : (col + 0.5) * 12.5;
    return row === 0
      ? { left: `${left}%`, top: `${12.5}%`, transform: `translate(${x}, 4px)` }
      : { left: `${left}%`, top: `${row * 12.5}%`, transform: `translate(${x}, calc(-100% - 4px))` };
  };
  // A score is from the side to move in the position it was counted for, which a preview does not change.
  const analysisTurn = ((analysis.kind === 'done' ? analysis.fen : scene.fen).split(' ')[1] ?? 'w') as 'w' | 'b';
  const options = optionStates(session.look, { flip: session.flip, names }, ALL_OPTIONS, () => true);
  const s = store.getState();
  const copy = async () => {
    const url = `${location.origin}${location.pathname}#${sessionHref(session)}`;
    try { await navigator.clipboard.writeText(url); store.setState({ toast: t('linkCopied') }); } catch { store.setState({ toast: t('linkCopyFailed') }); }
  };

  return (
    <>
      <TopBar title={entry?.name ?? taskEntry?.name ?? t('freeBoard')} up={upFrom}
        extra={<>
          {entry && <EntryInfo name={entry.name} note={tx(entry.note)} isOpen={noteOpen} onOpenChange={setNoteOpen} />}
          <BoardMenu onCopy={() => void copy()} />
        </>} />
      <main className="mx-auto grid max-w-6xl gap-4 p-3 md:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] md:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          {/* With Silnik on, its bar stands beside the board, as tall as it; the row is the board and the bar wide, centred. */}
          <div data-board-row className={`mx-auto flex w-full justify-center gap-2 ${engineOn ? 'max-w-[calc(min(92vw,34rem)+2rem)]' : ''}`}>
          {engineOn && <EvalBar score={analysis.kind === 'done' ? analysis.analysis.lines[0]?.score ?? null : null} turn={analysisTurn} flip={session.flip} secret={guessing && !revealed} />}
          <div className="relative min-w-0 flex-1">
          <Board scene={scene} flip={session.flip} squareNames={names} knightSquare={knight} knightsOf={knightsOf}
            onSquare={bubble || preview ? onPreviewTap : playing ? onPlayTap : session.look.moves === 'knight' ? onKnightTap : engineOn && guessing ? onGuessTap : undefined}
            tapMarks={pickFrom ? { right: pickFrom } : {}} picked={picked} plan={plan?.steps.slice(0, 1)}
            onLongPress={canPreview ? onLongPress : undefined} ghost={after ? preview?.to : undefined}
            overlay={(!playing || engineNow) && analysis.kind === 'done' && analysis.fen === scene.fen && (!guessing || revealed) ? <Arrows lines={analysis.analysis.lines} flip={session.flip} /> : undefined} />
            {bubble && (
              <div className="absolute z-40" style={bubbleAt(bubble)}>
                <button type="button" data-preview-open autoFocus onClick={() => { setPreview({ from: bubble }); setBubble(null); }}
                  className="whitespace-nowrap rounded-full border-2 border-white bg-ink px-4 py-2 text-base font-black text-surface shadow-card focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--focus)]">
                  <span aria-hidden="true">👁 </span>{t('previewOpen')}
                </button>
              </div>
            )}
            {gameEnd && (
              // The end of the game, big and on the board, so it cannot be missed.
              // A layer of its own centres the card: the Kredki theme makes every card position: relative.
              <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                <div data-game-end={gameEnd.tone} role="alert"
                  className={`pointer-events-auto flex w-[min(86%,26rem)] flex-col items-center gap-3 rounded-card border-4 border-white p-4 text-center shadow-card ${END_TONE[gameEnd.tone]}`}>
                  <p className="text-2xl font-black">{gameEnd.emoji} {gameEnd.text}</p>
                  {lastTry && (
                    <p data-try className="text-lg font-black">
                      {lastTry.xp > 0 ? `${t(lastTry.helped ? 'xpGainedHelped' : 'xpGained', { xp: lastTry.xp })} · ` : ''}{gameEnd.tone === 'won' ? t('tryMoves', { count: lastTry.moves, ideal: lastTry.ideal }) : t('tryMissed')}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button onPress={play.restart}>{t('playAgain')}</Button>
                    {newRandom && <Button tone="quiet" onPress={newRandom}>{t('taskRandom')}</Button>}
                  </div>
                </div>
              </div>
            )}
          </div>
          </div>
          {preview && (
            <div data-preview role="status" className="flex flex-wrap items-center gap-2 rounded-card bg-card p-3 shadow-card">
              <p className="w-full font-black"><span aria-hidden="true">👁 </span>{after && previewMove
                ? (pictures && moveInfo(baseFen, previewMove.san)
                  ? <>{t('previewMove', { move: '' }).trim()} <MoveChip info={moveInfo(baseFen, previewMove.san)!} /></>
                  : t('previewMove', { move: formatSan(previewMove.san, player?.locale ?? 'pl') }))
                : t('previewPick')}</p>
              {after && playing && <Button onPress={playPreview}>{t('previewPlay')}</Button>}
              <Button tone="quiet" onPress={() => setPreview(null)}>{t('previewClose')}</Button>
            </div>
          )}
          {session.look.strategy === 'areas' && scene.data.areas && (
            <p data-areas-count className="font-black">{t('areasCount', { w: scene.data.areas.counts.w, b: scene.data.areas.counts.b, none: scene.data.areas.counts.none })}</p>
          )}
          {knightLine}
          {(boxLine || playing || canPlay) && (
            // Right under the board, so nothing needs scrolling: the box count and the game's controls.
            <div data-under-board className="flex flex-col gap-2">
              {playing ? <PlayPanel play={play} hint={playHint} extra={boxLine} />
                : <div className="flex flex-wrap items-center justify-between gap-2">
                    {boxLine}
                    {canPlay && <Button onPress={() => { resetGuess(); setPlayHint(null); play.start(fen as Fen); }}>{t('playStart')}</Button>}
                  </div>}
            </div>
          )}
          {(!playing || engineOn) && (!guessing || analysis.kind !== 'thinking') && <EnginePanel state={guessing && !revealed && analysis.kind === 'done' ? { kind: 'off' } : analysis} turn={analysisTurn} onRetry={retry} />}
          {engineOn && !playing && (
            <div className="flex flex-col gap-2 rounded-card bg-card p-3 shadow-card">
              <Toggle isSelected={guessing} onChange={(on) => { setGuessing(on); resetGuess(); }}>{t('guessMode')}</Toggle>
              {guessing && fen && <GuessPanel fen={fen as Fen} analysis={analysis} hint={hint} guess={guess} revealed={revealed} onReveal={() => setRevealed(true)} onAgain={resetGuess} />}
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {!playing && <p role="status" aria-label={t('gameStatus')} className="text-lg font-black">{(() => {
            const st = session.game.status(session.ply);
            const side = t(scene.fen.split(' ')[1] === 'b' ? 'toMoveBlack' : 'toMoveWhite');
            return st === 'mate' ? t('statusMate') : st === 'stalemate' ? t('statusStalemate') : st === 'check' ? `${t('statusCheck')} · ${side}` : side;
          })()}</p>}
          {/* The game's moves or the view, one at a time. */}
          <SideTabs
            moves={!playing && session.game.length > 0
              ? (
                // Stepping through the game and its moves together, beside the board.
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button tone="quiet" aria-label={t('firstMove')} onPress={() => s.setPly(0)}>⏮</Button>
                    <Button tone="quiet" aria-label={t('prevMove')} onPress={() => s.stepPly(-1)}>◀</Button>
                    <Button tone="quiet" aria-label={t('nextMove')} onPress={() => s.stepPly(1)}>▶</Button>
                    <Button tone="quiet" aria-label={t('lastMove')} onPress={() => s.setPly(session.game.length)}>⏭</Button>
                  </div>
                  <input type="range" min={0} max={session.game.length} value={session.ply} aria-label={t('moveSlider')}
                    aria-valuetext={t('moveOfTotal', { n: session.ply, total: session.game.length })}
                    onChange={(e) => s.setPly(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
                  <MoveStrip plain={!pictures} moves={session.game.moves()} ply={session.ply} onPly={s.setPly} white={session.headers.White} black={session.headers.Black} hideFromPly={session.solve ? session.ply : undefined} startFen={session.game.fen(0)} />
                </div>
              )
              : null}
            view={<div className="flex flex-wrap items-center gap-2">
              <LookPicker options={options} frozen={false} aside={<LegendPopup on={[session.look.pieces, ...optionsOf(session.look)]} />}
                onToggle={(id) => (id === 'names' ? void s.updatePlayer({ squareNames: !names }) : s.toggleOption(id))} />
            </div>} />
        </div>
      </main>
    </>
  );
}
