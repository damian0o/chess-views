/** Mate tasks: king and queen, or king and rook, against a lone king; a random start for practice. */
import type { Fen } from './types';
import { mateDistance, type Heavy } from './tablebase';

const near = (a: number, b: number) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7))) <= 1;

function fenOf(wk: number, x: number, bk: number, piece: Heavy): Fen {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '', gap = 0;
    for (let c = 0; c < 8; c++) {
      const s = r * 8 + c;
      const ch = s === wk ? 'K' : s === bk ? 'k' : s === x ? piece.toUpperCase() : '';
      if (ch) { if (gap) row += gap; gap = 0; row += ch; } else gap++;
    }
    rows.push(row + (gap ? gap : ''));
  }
  return `${rows.join('/')} w - - 0 1` as Fen;
}

/**
 * A random legal start, White to move: kings apart, Black not in check, and a mate White can force in
 * at least `min` moves (never a quick one). `rng` gives numbers in [0, 1).
 */
export function randomMateStart(piece: Heavy, rng: () => number = Math.random, min = 5): Fen {
  for (let n = 0; n < 5000; n++) {
    const wk = Math.floor(rng() * 64), bk = Math.floor(rng() * 64), x = Math.floor(rng() * 64);
    if (wk === bk || wk === x || bk === x || near(wk, bk)) continue;
    const fen = fenOf(wk, x, bk, piece);
    // Black in check with White to move is not a legal position.
    if (attacked(fen, bk)) continue;
    const d = mateDistance(fen);
    if (d !== null && d >= min) return fen;
  }
  return fenOf(60, 59, 28, piece);
}

/** Whether the white piece or king attacks square `s` (a check on the black king). */
function attacked(fen: Fen, s: number): boolean {
  const rows = (fen.split(' ')[0] ?? '').split('/');
  const at = new Map<number, string>();
  rows.forEach((row, r) => { let c = 0; for (const ch of row) { if (/\d/.test(ch)) c += Number(ch); else { at.set(r * 8 + c, ch); c++; } } });
  for (const [sq, ch] of at) {
    if (ch === 'K' && near(sq, s) && sq !== s) return true;
    if (ch !== 'Q' && ch !== 'R') continue;
    const dirs = ch === 'Q' ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dr, dc] of dirs) {
      let r = (sq >> 3) + dr!, c = (sq & 7) + dc!;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const t = r * 8 + c;
        if (t === s) return true;
        if (at.has(t)) break;
        r += dr!; c += dc!;
      }
    }
  }
  return false;
}
