/**
 * A move as pictures for young children: which piece, from where to where, what it takes, check or mate.
 * Read from a position when there is one (then the square it came from and the piece it takes are known),
 * else from the SAN alone. Also finds the moves written inside a sentence.
 */
import type { Color, Fen, Locale, Square } from './types';
import { boardFromFen } from './analysis/index';
import { loadGame } from './chess/rules';

export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export interface MoveInfo {
  color: Color; piece: PieceType; from?: Square; to: Square;
  captured?: PieceType; check: boolean; mate: boolean; castle?: 'k' | 'q'; promotion?: PieceType;
}

const FROM_LOCAL: Record<Locale, Record<string, string>> = {
  en: { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' },
  pl: { K: 'K', H: 'Q', W: 'R', G: 'B', S: 'N' },
};
const SAN_RE = /^(?:(O-O(?:-O)?)|([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?)([+#])?$/;

/** A move as SAN alone: no square it came from, no taken piece known (just that it takes). Null when it is not a move. */
export function infoFromSan(san: string, color: Color = 'w'): (MoveInfo & { takes: boolean }) | null {
  const m = SAN_RE.exec(san);
  if (!m) return null;
  const check = m[8] === '+', mate = m[8] === '#';
  if (m[1]) {
    const rank = color === 'w' ? '1' : '8';
    return { color, piece: 'k', to: `${m[1] === 'O-O' ? 'g' : 'c'}${rank}` as Square, check, mate, castle: m[1] === 'O-O' ? 'k' : 'q', takes: false };
  }
  return {
    color, piece: (m[2]?.toLowerCase() ?? 'p') as PieceType, to: m[6] as Square, check, mate, takes: !!m[5],
    ...(m[7] ? { promotion: m[7].toLowerCase() as PieceType } : {}),
  };
}

const known = new Map<string, MoveInfo | null>();

/** A legal move (SAN, English letters) in `fen` with everything known; tries the other side too, so a sentence can name either. Remembered. */
export function moveInfo(fen: Fen, san: string): MoveInfo | null {
  const key = `${fen}|${san}`;
  if (known.has(key)) return known.get(key)!;
  const found = readMove(fen, san);
  if (known.size > 5000) known.clear();
  known.set(key, found);
  return found;
}

function readMove(fen: Fen, san: string): MoveInfo | null {
  for (const side of [0, 1]) {
    const parts = fen.split(' ');
    if (side === 1) { parts[1] = parts[1] === 'w' ? 'b' : 'w'; parts[3] = '-'; }
    const f = parts.join(' ') as Fen;
    const bare = san.replace(/[+#!?]+$/, '');
    let moves;
    try { moves = loadGame({ kind: 'fen', fen: f }).legalMoves(f); } catch { continue; }
    const mv = moves.find((x) => x.san === san || x.san.replace(/[+#]$/, '') === bare);
    if (!mv) continue;
    const board = boardFromFen(f);
    const at = (sq: string) => board[8 - Number(sq[1])]?.[sq.charCodeAt(0) - 97] ?? null;
    const mover = at(mv.from)!;
    const target = at(mv.to);
    const passant = mover.type === 'p' && mv.from[0] !== mv.to[0] && !target;
    const castle = mover.type === 'k' && Math.abs(mv.from.charCodeAt(0) - mv.to.charCodeAt(0)) === 2 ? (mv.to[0] === 'g' ? 'k' : 'q') : undefined;
    return {
      color: mover.color, piece: mover.type as PieceType, from: mv.from, to: mv.to,
      ...(target ? { captured: target.type as PieceType } : passant ? { captured: 'p' as const } : {}),
      check: mv.san.endsWith('+'), mate: mv.san.endsWith('#'),
      ...(castle ? { castle } : {}), ...(mv.promotion ? { promotion: mv.promotion as PieceType } : {}),
    };
  }
  return null;
}

/**
 * A sentence cut into text and moves. A move is a piece letter (the locale's) and a square, a pawn capture (exd5), or castling;
 * a bare square ("e4", "pole f7") stays text, as it names a square more often than a pawn move.
 */
export function splitMoves(text: string, locale: Locale): (string | { san: string; raw: string })[] {
  const letters = Object.keys(FROM_LOCAL[locale]).join('');
  const re = new RegExp(`(?<![A-Za-z0-9ąćęłńóśźż-])(O-O(?:-O)?|[${letters}][a-h]?[1-8]?x?[a-h][1-8](?:=[${letters}])?|[a-h]x[a-h][1-8](?:=[${letters}])?)([+#])?(?![A-Za-z0-9])`, 'g');
  const out: (string | { san: string; raw: string })[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    const san = raw.replace(new RegExp(`[${letters}]`, 'g'), (c) => FROM_LOCAL[locale][c] ?? c).replace(/^O-O/, 'O-O');
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push({ san, raw });
    last = m.index! + raw.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
