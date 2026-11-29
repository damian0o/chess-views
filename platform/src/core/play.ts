/**
 * Playing a position against the computer: the child has the side to move at the start, the computer the
 * other. Pure rules only; the app asks the engine for the computer's moves. Nothing here is saved.
 */
import type { Color, Fen } from './types';
import { drawReason, loadGame, playMove } from './chess/rules';

export type PlayState = { me: Color; fens: Fen[]; sans: string[] };
export type PlayEnd = { kind: 'mate'; winner: Color } | { kind: 'stalemate' } | { kind: 'draw'; reason: 'insufficient' | 'fifty' };

const turnOf = (fen: Fen): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w');

export const startPlay = (fen: Fen): PlayState => ({ me: turnOf(fen), fens: [fen], sans: [] });
export const fenOf = (s: PlayState): Fen => s.fens[s.fens.length - 1]!;
export const toMove = (s: PlayState): Color => turnOf(fenOf(s));

/** The game after one more move (UCI), or null when it is illegal or the game is over. */
export function playUci(s: PlayState, uci: string): PlayState | null {
  if (playEnd(s)) return null;
  const r = playMove(fenOf(s), uci);
  return r ? { ...s, fens: [...s.fens, r.fen], sans: [...s.sans, r.san] } : null;
}

export function playEnd(s: PlayState): PlayEnd | null {
  const fen = fenOf(s);
  const status = loadGame({ kind: 'fen', fen }).status();
  if (status === 'mate') return { kind: 'mate', winner: turnOf(fen) === 'w' ? 'b' : 'w' };
  if (status === 'stalemate') return { kind: 'stalemate' };
  const reason = drawReason(fen);
  return reason ? { kind: 'draw', reason } : null;
}

/** The position at the child's previous turn (before the one now on the board), or null at the start. */
export function previousTurn(s: PlayState): Fen | null {
  for (let n = s.fens.length - 2; n >= 0; n--) if (turnOf(s.fens[n]!) === s.me) return s.fens[n]!;
  return null;
}

/** Back to the position before the child's last move (dropping the computer's reply too, if it came). */
export function undoPlay(s: PlayState): PlayState {
  let n = s.fens.length - 1;
  if (n > 0 && turnOf(s.fens[n]!) === s.me) n--;   // the computer's reply, if it came
  while (n > 0 && turnOf(s.fens[n]!) !== s.me) n--;
  return { ...s, fens: s.fens.slice(0, n + 1), sans: s.sans.slice(0, n) };
}
