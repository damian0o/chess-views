/**
 * The only door to chess.js: loading a FEN or a PGN at a ply, replaying positions, legal moves and
 * the game's status. Everything else in the platform uses this adapter's types.
 */
import { Chess } from 'chess.js';
import type { Fen, PositionSource, Square } from '../types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' as Fen;

export class ChessError extends Error {
  override name = 'ChessError';
}

export interface Move { from: Square; to: Square; san: string; promotion?: string }

export type Status = 'play' | 'check' | 'mate' | 'stalemate';

export interface Game {
  /** The position after `ply` moves (default: the game's current ply). */
  fen(ply?: number): Fen;
  moves(): Move[];
  ply: number;
  length: number;
  headers(): Record<string, string>;
  legalMoves(fen: Fen, from?: Square): Move[];
  status(ply?: number): Status;
}

const toMove = (m: { from: string; to: string; san: string; promotion?: string }): Move =>
  ({ from: m.from as Square, to: m.to as Square, san: m.san, ...(m.promotion ? { promotion: m.promotion } : {}) });

import { validatePlacement } from '../analysis/board';

/**
 * A position from a FEN. A legal position loads as a game; a well-formed one that is not a legal game
 * (no kings, say) still loads for viewing; the engine refuses such positions (judgeable). Malformed text throws.
 */
function fromFen(fen: string): Chess {
  try { return new Chess(fen); } catch (e) {
    const [placement = '', side, castle, ep, half, full] = fen.trim().split(/\s+/);
    const wellFormed = validatePlacement(placement) === null && /^[wb]$/.test(side ?? '') && /^(-|[KQkq]{1,4})$/.test(castle ?? '')
      && /^(-|[a-h][36])$/.test(ep ?? '') && /^\d+$/.test(half ?? '') && /^\d+$/.test(full ?? '')
      && !/[pP]/.test(placement.split('/')[0] ?? '') && !/[pP]/.test(placement.split('/')[7] ?? '');
    if (wellFormed) {
      try { return new Chess(fen, { skipValidation: true }); } catch { /* fall through */ }
    }
    throw new ChessError(`not a legal position: ${(e as Error).message}`);
  }
}

export function loadGame(src: PositionSource): Game {
  let startFen: Fen;
  let moves: Move[];
  let headers: Record<string, string> = {};
  if (src.kind === 'fen') {
    fromFen(src.fen);
    startFen = src.fen;
    moves = [];
  } else {
    const c = new Chess();
    try { c.loadPgn(src.pgn); } catch (e) { throw new ChessError(`the PGN does not replay: ${(e as Error).message}`); }
    moves = c.history({ verbose: true }).map(toMove);
    headers = Object.fromEntries(Object.entries(c.getHeaders()).filter(([, v]) => v != null)) as Record<string, string>;
    startFen = (headers.FEN as Fen | undefined) ?? START_FEN;
  }
  const ply = src.kind === 'pgn' ? src.ply : 0;
  if (ply > moves.length) throw new ChessError(`ply ${ply} is beyond the game's ${moves.length} moves`);

  const at = (n: number): Chess => {
    const c = fromFen(startFen);
    for (const m of moves.slice(0, n)) c.move({ from: m.from, to: m.to, ...(m.promotion ? { promotion: m.promotion } : {}) });
    return c;
  };
  const clamp = (n: number | undefined) => Math.max(0, Math.min(moves.length, n ?? ply));
  return {
    ply,
    length: moves.length,
    moves: () => moves.slice(),
    headers: () => ({ ...headers }),
    fen: (n) => at(clamp(n)).fen() as Fen,
    legalMoves: (fen, from) => { try { return fromFen(fen).moves({ verbose: true, ...(from ? { square: from } : {}) }).map(toMove); } catch { return []; } },
    status: (n) => {
      try {
        const c = at(clamp(n));
        if (!c.board().flat().some((p) => p?.type === 'k')) return 'play';   // a board without kings has no game status
        return c.isCheckmate() ? 'mate' : c.isStalemate() ? 'stalemate' : c.inCheck() ? 'check' : 'play';
      } catch { return 'play'; }
    },
  };
}

/**
 * Can an engine judge this position? Both kings present, the side not to move not in check,
 * and at least one legal move.
 */
export function isJudgeable(fen: Fen): boolean {
  let c: Chess;
  try { c = new Chess(fen); } catch { return false; }
  const board = c.board().flat();
  if (board.filter((p) => p?.type === 'k').length !== 2) return false;
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w'; parts[3] = '-';
  try {
    const other = new Chess(parts.join(' '), { skipValidation: true });
    if (other.inCheck()) return false;
  } catch { return false; }
  return c.moves().length > 0;
}

/** The position after one move given as UCI (e2e4, e7e8q) and its status; null for an illegal move or a bad FEN. */
export function playMove(fen: Fen, uci: string): { fen: Fen; status: Status; san: string } | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    const c = new Chess(fen);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] ? { promotion: uci[4] } : {}) });
    const status: Status = c.isCheckmate() ? 'mate' : c.isStalemate() ? 'stalemate' : c.inCheck() ? 'check' : 'play';
    return { fen: c.fen() as Fen, status, san: m.san };
  } catch { return null; }
}

/** Why a position is a draw by rule: too little material to mate, or fifty moves with no capture or pawn move. */
export function drawReason(fen: Fen): 'insufficient' | 'fifty' | null {
  try {
    const c = new Chess(fen);
    if (c.isInsufficientMaterial()) return 'insufficient';
    return Number(fen.split(' ')[4] ?? 0) >= 100 ? 'fifty' : null;
  } catch { return null; }
}
