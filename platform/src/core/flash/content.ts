/** The positions Błysk may draw on: the moments of finished lessons and small library positions. */
import type { Fen, Lesson, LessonId, LibraryEntry, PositionSource } from '../types';
import { loadGame } from '../chess/rules';
import type { FlashContent } from './tasks';

const MAX_LIBRARY_PIECES = 12;

const fenOf = (src: PositionSource): Fen | null => {
  try { const g = loadGame(src); return g.fen(src.kind === 'pgn' ? src.ply : 0); } catch { return null; }
};
const pieces = (fen: Fen) => (fen.split(' ')[0]!.match(/[a-z]/gi) ?? []).length;

/** Lessons' order, then the library's; each FEN once. Inputs are not changed. */
export function flashContent(lessons: Lesson[], library: LibraryEntry[], done: Set<LessonId>): FlashContent {
  const seen = new Set<Fen>();
  const positions: Fen[] = [];
  const add = (fen: Fen | null) => { if (fen && !seen.has(fen)) { seen.add(fen); positions.push(fen); } };
  for (const l of lessons) if (done.has(l.id)) for (const m of l.moments) add(fenOf(m.board));
  for (const e of library) { const f = fenOf(e.source); if (f && pieces(f) <= MAX_LIBRARY_PIECES) add(f); }
  return { positions };
}
