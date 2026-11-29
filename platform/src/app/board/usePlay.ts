import { useCallback, useEffect, useRef, useState } from 'react';
import { fenOf, playEnd, playUci, startPlay, toMove, undoPlay, type PlayState } from '@core/play';
import type { Fen } from '@core/types';
import { useEngine } from '../engine';

const DEPTH = 12;
/** The computer's reply shows no sooner than this after the child's move, so the child sees both. */
export const REPLY_MS = 500;

/**
 * A game against the computer, kept only on this screen. Any change (undo, restart, stop, leaving) drops a
 * reply still on its way, so a late answer never lands on the wrong position.
 */
export function usePlay() {
  const { analyse, restart: restartEngine } = useEngine();
  const [game, setGame] = useState<PlayState | null>(null);
  const [thinking, setThinking] = useState(false);
  const [failed, setFailed] = useState(false);
  const gameRef = useRef<PlayState | null>(null);
  const token = useRef(0);
  const ctrl = useRef<AbortController | null>(null);
  const set = (s: PlayState | null) => { gameRef.current = s; setGame(s); };

  const cancel = useCallback(() => {
    token.current++;
    ctrl.current?.abort(); ctrl.current = null;
    setThinking(false); setFailed(false);
  }, []);

  const reply = useCallback((s: PlayState) => {
    if (playEnd(s) || toMove(s) === s.me) return;
    const mine = ++token.current;
    const c = new AbortController();
    ctrl.current = c;
    setThinking(true); setFailed(false);
    const wait = new Promise((r) => setTimeout(r, REPLY_MS));
    void Promise.all([analyse(fenOf(s), { depth: DEPTH, multipv: 1 }, c.signal).catch(() => null), wait]).then(([a]) => {
      if (token.current !== mine) return;
      const uci = a?.lines[0]?.move.uci;
      const next = uci ? playUci(s, uci) : null;
      setThinking(false);
      if (next) set(next); else setFailed(true);
    });
  }, [analyse]);

  useEffect(() => () => { token.current++; ctrl.current?.abort(); }, []);

  const start = (fen: Fen) => { cancel(); const s = startPlay(fen); set(s); reply(s); };
  /** The child's move; ignored while the computer thinks or when the game is over. */
  const move = (uci: string): boolean => {
    const s = gameRef.current;
    if (!s || thinking || toMove(s) !== s.me) return false;
    const next = playUci(s, uci);
    if (!next) return false;
    set(next); reply(next);
    return true;
  };
  const undo = () => { const s = gameRef.current; if (!s) return; cancel(); set(undoPlay(s)); };
  const restart = () => { const s = gameRef.current; if (!s) return; cancel(); set(startPlay(s.fens[0]!)); };
  const stop = useCallback(() => { cancel(); set(null); }, [cancel]);
  /** A failed or stuck engine is started again before the computer is asked once more. */
  const retry = () => { const s = gameRef.current; if (!s) return; cancel(); restartEngine(); reply(s); };
  return { game, thinking, failed, start, move, undo, restart, stop, retry };
}
export type Play = ReturnType<typeof usePlay>;
