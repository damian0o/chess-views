/**
 * Błysk tasks: a position shown briefly, then a question. Every task is a pure function of its key
 * (`set|fen|square or result`), so generators only sample candidates and `taskFromKey` builds and checks them.
 */
import { boardFromFen, validatePlacement, type PieceType } from '../analysis/board';
import type { Color, Fen, Square } from '../types';
import { heavyResult } from './endgames';
import { kpkResult, pawnSquare } from './kpk';
import { SET_IDS, type SetId } from './types';

export type Ask =
  | { kind: 'where'; square: Square; piece: { type: PieceType; color: Color } }
  | { kind: 'result'; answer: 'win' | 'draw' };
export interface FlashTask { key: string; set: SetId; fen: Fen; after: Fen; toMove: 'w' | 'b'; ask: Ask; hint: Square[]; twin?: string }
export interface FlashContent { positions: Fen[] }

type Piece = { type: PieceType; color: Color };
type Pieces = Map<Square, Piece>;

const FILES = 'abcdefgh';
const sq = (f: number, r: number) => `${FILES[f]}${r + 1}` as Square;
const fileOf = (s: Square) => s.charCodeAt(0) - 97;
const rankOf = (s: Square) => s.charCodeAt(1) - 49;
const near = (a: Square, b: Square) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b))) <= 1;

function parse(fen: string): { pieces: Pieces; toMove: 'w' | 'b'; rest: string } | null {
  if (!/^\S+ [wb] \S+ \S+ \d+ \d+$/.test(fen)) return null;
  const fields = fen.split(' ');
  if (validatePlacement(fields[0]!) !== null) return null;
  const pieces: Pieces = new Map();
  for (const row of boardFromFen(fen)) for (const c of row) if (c) pieces.set(c.square, { type: c.type, color: c.color });
  return { pieces, toMove: fields[1] as 'w' | 'b', rest: fields.slice(1).join(' ') };
}

function placement(pieces: Pieces): string {
  let out = '';
  for (let r = 7; r >= 0; r--) {
    let gap = 0;
    for (let f = 0; f < 8; f++) {
      const p = pieces.get(sq(f, r));
      if (!p) { gap++; continue; }
      if (gap) { out += gap; gap = 0; }
      out += p.color === 'w' ? p.type.toUpperCase() : p.type;
    }
    if (gap) out += gap;
    if (r) out += '/';
  }
  return out;
}
const toFen = (pieces: Pieces, toMove: 'w' | 'b') => `${placement(pieces)} ${toMove} - - 0 1` as Fen;

const find = (pieces: Pieces, type: PieceType, color: Color): Square | undefined =>
  [...pieces].find(([, p]) => p.type === type && p.color === color)?.[0];
const pawnOnEdge = (pieces: Pieces) => [...pieces].some(([s, p]) => p.type === 'p' && (rankOf(s) === 0 || rankOf(s) === 7));

/** K+P v K that can arise in a game: not Black to move in check from a pawn still on its second rank. */
function kpkLegal(wk: Square, bk: Square, pawn: Square, toMove: 'w' | 'b'): 'win' | 'draw' | null {
  const result = kpkResult(wk, bk, pawn, toMove);
  if (result === null) return null;
  const checks = rankOf(bk) === rankOf(pawn) + 1 && Math.abs(fileOf(bk) - fileOf(pawn)) === 1;
  return toMove === 'b' && checks && rankOf(pawn) === 1 ? null : result;
}

/** Does this set's material fit the position? (Only structure; the question is checked by the caller.) */
function material(set: SetId, pieces: Pieces, toMove: 'w' | 'b'): boolean {
  const n = pieces.size;
  const kinds = [...pieces.values()].map((p) => `${p.color}${p.type}`).sort().join(',');
  switch (set) {
    case 'king-alone': return n === 1 && [...pieces.values()][0]!.type === 'k';
    case 'one-piece': return n === 1 && !pawnOnEdge(pieces);
    case 'few-pieces': return n >= 2 && n <= 4 && !pawnOnEdge(pieces);
    case 'lesson-positions': return true;
    case 'kqk-where': return kinds === 'bk,wk,wq' && toMove === 'b';
    case 'krk-where': return kinds === 'bk,wk,wr' && toMove === 'b';
    case 'kpk-where': return kinds === 'bk,wk,wp' && toMove === 'b';
    case 'win-or-draw': return ['bk,wk,wp', 'bk,wk,wq', 'bk,wk,wr'].includes(kinds);
  }
}

/** The position differs by one king step, one pawn step or the side to move, and has the other result. */
function twinKey(wk: Square, bk: Square, pawn: Square, toMove: 'w' | 'b', result: 'win' | 'draw'): string | undefined {
  const other = toMove === 'w' ? 'b' : 'w';
  const candidates: { wk: Square; bk: Square; p: Square; m: 'w' | 'b' }[] = [{ wk, bk, p: pawn, m: other }];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if (!df && !dr) continue;
    for (const [which, from] of [['wk', wk], ['bk', bk]] as const) {
      const f = fileOf(from) + df, r = rankOf(from) + dr;
      if (f < 0 || f > 7 || r < 0 || r > 7) continue;
      candidates.push({ wk, bk, p: pawn, m: toMove, [which]: sq(f, r) });
    }
  }
  for (const dr of [1, -1]) {
    const r = rankOf(pawn) + dr;
    if (r >= 1 && r <= 6) candidates.push({ wk, bk, p: sq(fileOf(pawn), r), m: toMove });
  }
  for (const c of candidates) {
    if (c.wk === c.bk || c.wk === c.p || c.bk === c.p) continue;
    const res = kpkLegal(c.wk, c.bk, c.p, c.m);
    if (res !== null && res !== result) {
      return `win-or-draw|${toFen(new Map([[c.wk, { type: 'k', color: 'w' }], [c.bk, { type: 'k', color: 'b' }], [c.p, { type: 'p', color: 'w' }]]), c.m)}|result`;
    }
  }
  return undefined;
}

export function taskFromKey(key: string, content: FlashContent): FlashTask | null {
  const [set, fen, target, extra] = key.split('|');
  if (extra !== undefined || !set || !fen || !target || !(SET_IDS as readonly string[]).includes(set)) return null;
  const id = set as SetId;
  const parsed = parse(fen);
  if (!parsed || !material(id, parsed.pieces, parsed.toMove)) return null;
  const { pieces, toMove } = parsed;
  if (id === 'lesson-positions' && !content.positions.includes(fen as Fen)) return null;

  if (id === 'win-or-draw') {
    if (target !== 'result') return null;
    const wk = find(pieces, 'k', 'w')!, bk = find(pieces, 'k', 'b')!;
    const pawn = find(pieces, 'p', 'w');
    if (pawn) {
      const answer = kpkLegal(wk, bk, pawn, toMove);
      if (answer === null) return null;
      const twin = twinKey(wk, bk, pawn, toMove, answer);
      return { key, set: id, fen: fen as Fen, after: fen as Fen, toMove, ask: { kind: 'result', answer }, hint: pawnSquare(pawn, toMove, bk), ...(twin ? { twin } : {}) };
    }
    const heavy = heavyResult(fen as Fen);
    if (!heavy) return null;
    return { key, set: id, fen: fen as Fen, after: fen as Fen, toMove, ask: { kind: 'result', answer: heavy.result }, hint: heavy.mark };
  }

  if (!/^[a-h][1-8]$/.test(target)) return null;
  const square = target as Square;
  const piece = pieces.get(square);
  if (!piece) return null;
  if (id === 'king-alone' && piece.type !== 'k') return null;
  if (id === 'lesson-positions' && piece.type !== 'k') return null;
  if (id === 'kqk-where' || id === 'krk-where') {
    if (piece.type !== 'k' || piece.color !== 'b' || near(find(pieces, 'k', 'w')!, square)) return null;
  }
  if (id === 'kpk-where') {
    const wk = find(pieces, 'k', 'w')!, bk = find(pieces, 'k', 'b')!, pawn = find(pieces, 'p', 'w')!;
    if (piece.type !== 'p' || kpkLegal(wk, bk, pawn, 'b') === null) return null;
  }
  if (id === 'few-pieces' && [...pieces.values()].some((p) => p !== piece && p.type === piece.type && p.color === piece.color)) return null;

  const rest = new Map(pieces);
  rest.delete(square);
  const after = `${placement(rest)} ${parsed.rest}` as Fen;
  const hint = id === 'kpk-where' ? [square, ...pawnSquare(square, toMove, find(pieces, 'k', 'b')!).filter((s) => s !== square)] : [square];
  return { key, set: id, fen: fen as Fen, after, toMove, ask: { kind: 'where', square, piece: { ...piece } }, hint };
}

export function judge(task: FlashTask, answer: Square | 'win' | 'draw'): boolean {
  return task.ask.kind === 'where' ? answer === task.ask.square : answer === task.ask.answer;
}

// ---------- generators ----------

type Rand = () => number;
const pick = <T>(list: readonly T[], rand: Rand): T => list[Math.floor(rand() * list.length)]!;
const ATTEMPTS = 5000;

/** Distinct random squares. */
function squares(n: number, rand: Rand, ok: (s: Square, taken: Square[]) => boolean = () => true): Square[] {
  const out: Square[] = [];
  while (out.length < n) {
    const s = sq(Math.floor(rand() * 8), Math.floor(rand() * 8));
    if (!out.includes(s) && ok(s, out)) out.push(s);
  }
  return out;
}
const randomColor = (rand: Rand): Color => (rand() < 0.5 ? 'w' : 'b');
const randomPiece = (rand: Rand, pool: readonly PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p']): Piece => ({ type: pick(pool, rand), color: randomColor(rand) });
/** Squares where a pawn may stand. */
const pawnOk = (p: Piece, s: Square) => p.type !== 'p' || (rankOf(s) >= 1 && rankOf(s) <= 6);

function placeRandom(n: number, rand: Rand): Pieces {
  const pieces: Pieces = new Map();
  for (let i = 0; i < n; i++) {
    const p = randomPiece(rand);
    const [s] = squares(1, rand, (c) => pawnOk(p, c) && !pieces.has(c));
    pieces.set(s!, p);
  }
  return pieces;
}

/** Three-piece endgame: White king, White piece (or pawn), Black king, kings apart. */
function endgame(type: PieceType, rand: Rand): { wk: Square; bk: Square; p: Square } {
  const [wk, bk, p] = squares(3, rand, (s, taken) => (taken.length === 1 ? !near(taken[0]!, s) : taken.length === 2 ? type !== 'p' || (rankOf(s) >= 1 && rankOf(s) <= 6) : true));
  return { wk: wk!, bk: bk!, p: p! };
}
const endgamePieces = (type: PieceType, g: { wk: Square; bk: Square; p: Square }): Pieces =>
  new Map<Square, Piece>([[g.wk, { type: 'k', color: 'w' }], [g.bk, { type: 'k', color: 'b' }], [g.p, { type: type, color: 'w' }]]);

function candidate(set: SetId, rand: Rand, content: FlashContent): string | null {
  switch (set) {
    case 'king-alone': {
      const [s] = squares(1, rand);
      return `${set}|${toFen(new Map([[s!, { type: 'k', color: randomColor(rand) }]]), 'w')}|${s}`;
    }
    case 'one-piece': {
      const p = randomPiece(rand);
      const [s] = squares(1, rand, (c) => pawnOk(p, c));
      return `${set}|${toFen(new Map([[s!, p]]), 'w')}|${s}`;
    }
    case 'few-pieces': {
      const pieces = placeRandom(2 + Math.floor(rand() * 3), rand);
      const lone = [...pieces].filter(([, p]) => ![...pieces.values()].some((o) => o !== p && o.type === p.type && o.color === p.color));
      return lone.length ? `${set}|${toFen(pieces, 'w')}|${pick(lone, rand)[0]}` : null;
    }
    case 'lesson-positions': {
      if (!content.positions.length) return null;
      const fen = pick(content.positions, rand);
      const kings = [...(parse(fen)?.pieces ?? [])].filter(([, p]) => p.type === 'k');
      return kings.length ? `${set}|${fen}|${pick(kings, rand)[0]}` : null;
    }
    case 'kqk-where':
    case 'krk-where': {
      const g = endgame(set === 'kqk-where' ? 'q' : 'r', rand);
      return `${set}|${toFen(endgamePieces(set === 'kqk-where' ? 'q' : 'r', g), 'b')}|${g.bk}`;
    }
    case 'kpk-where': {
      const g = endgame('p', rand);
      return `${set}|${toFen(endgamePieces('p', g), 'b')}|${g.p}`;
    }
    case 'win-or-draw':
      return null;
  }
}

/** A win-or-draw candidate: K+P with either side to move, K+Q or K+R v K with Black to move. */
function resultCandidate(rand: Rand): string {
  const kind = pick(['p-w', 'p-b', 'q', 'r'] as const, rand);
  const type: PieceType = kind === 'q' ? 'q' : kind === 'r' ? 'r' : 'p';
  const g = endgame(type, rand);
  return `win-or-draw|${toFen(endgamePieces(type, g), kind === 'p-w' ? 'w' : 'b')}|result`;
}

export function generateTask(set: SetId, rand: () => number, content: FlashContent): FlashTask | null {
  if (set === 'lesson-positions' && !content.positions.length) return null;
  // "Win or draw" is balanced: the answer is chosen first, then positions are sampled until one has it.
  const want = set === 'win-or-draw' ? (rand() < 0.5 ? 'win' : 'draw') : null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const key = want ? resultCandidate(rand) : candidate(set, rand, content);
    const task = key ? taskFromKey(key, content) : null;
    if (task && (!want || (task.ask.kind === 'result' && task.ask.answer === want))) return task;
  }
  return null;
}
