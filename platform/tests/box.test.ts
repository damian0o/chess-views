import { describe, expect, test } from 'vitest';
import { boardFromFen, kingBox, analyse } from '@core/analysis/index';
import { lookOf } from '../src/content/resolve';
import type { Fen } from '@core/types';

const box = (fen: string) => kingBox(boardFromFen(fen));

describe('the lone king\'s box', () => {
  test('a rook on a1 and the king on e1 shut the black king off the a-file and the first rank up to the king', () => {
    const b = box('8/8/8/3k4/8/8/8/R3K3 w - - 0 1')!;
    expect(b.king).toBe('d5');
    expect(b.color).toBe('b');
    expect(b.cells).toHaveLength(48);
    for (const sq of ['a5', 'b1', 'd2', 'e2', 'f2']) expect(b.cells).not.toContain(sq);
    for (const sq of ['d5', 'b2', 'h8', 'g2', 'g1']) expect(b.cells).toContain(sq);
  });
  test('a queen\'s file and diagonals are walls; squares beyond the file are not in the box', () => {
    const b = box('8/8/8/4k3/8/8/8/3QK3 w - - 0 1')!;
    expect(b.cells).toContain('e5');
    for (const sq of ['d8', 'd5', 'd2', 'f3', 'g4', 'h5', 'b7', 'a4']) expect(b.cells).not.toContain(sq);
  });
  test('the queen stepping up shrinks the box', () => {
    const before = box('8/8/8/4k3/8/8/8/3QK3 w - - 0 1')!.cells.length;
    const after = box('8/8/8/4k3/8/8/3Q4/4K3 b - - 1 1')!.cells.length;
    expect(after).toBeLessThan(before);
  });
  test('a white lone king is boxed too', () => {
    expect(box('8/8/8/3K4/8/8/8/r3k3 b - - 0 1')!.color).toBe('w');
  });
  test('no lone king, or two lone kings: no box', () => {
    expect(box('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).toBeNull();
    expect(box('4k3/4p3/8/8/8/8/4P3/4K3 w - - 0 1')).toBeNull();
  });
  test('the box is a switch a scene can name next to a strategy drawing', () => {
    expect(lookOf('board+box')).toEqual({ pieces: 'pieces', box: true });
    expect(lookOf('board+kings+box')).toEqual({ pieces: 'pieces', strategy: 'kings', box: true });
    expect(analyse('8/8/8/3k4/8/8/8/R3K3 w - - 0 1' as Fen, { pieces: 'pieces', strategy: 'kings', box: true }).box?.cells).toHaveLength(48);
  });
});

describe('the box walls', () => {
  const QR = '8/8/8/4k3/8/4K2R/5Q2/8 w - - 0 1';
  test('the white king blocks the rook and the queen: the squares the holes open are the escape route', () => {
    const b = box(QR)!;
    expect(b.cells).toHaveLength(26);
    expect([...b.escape].sort()).toEqual(['a3', 'a7', 'b3', 'b6', 'c3', 'c5']);
  });
  test('a hole in a line along the edge opens a pocket, not an escape route', () => {
    const b = box('8/8/8/4k3/8/8/8/3QK3 w - - 0 1')!;
    expect(b.escape).toEqual([]);
    expect([...b.gap].sort()).toEqual(['g1', 'h1']);
  });
  test('a line blocked by its own king carries the hole past it', () => {
    const b = box(QR)!;
    const rook = b.lines.find((l) => l.from === 'h3' && l.to === 'e3')!;
    expect(rook).toMatchObject({ blocked: true, hole: { to: 'a3' } });
    const diag = b.lines.find((l) => l.from === 'f2' && l.to === 'e3')!;
    expect(diag.hole).toEqual({ to: 'a7' });
  });
  test('only lines that border the box or have a hole are walls', () => {
    const b = box(QR)!;
    expect(b.lines.find((l) => l.from === 'f2' && l.to === 'f1')).toBeUndefined();
    expect(b.lines.find((l) => l.from === 'f2' && l.to === 'f8')).toBeDefined();
    expect(b.lines.find((l) => l.from === 'h3' && l.to === 'h8')).toBeUndefined();
  });
  test('the attacking king is a wall too, and the squares next to both kings are no man\'s land', () => {
    const b = box(QR)!;
    expect(b.guard).toEqual({ king: 'e3', cells: ['d4', 'e4', 'f4', 'd3', 'f3', 'd2', 'e2', 'f2'].sort() });
    expect([...b.noMansLand].sort()).toEqual(['d4', 'e4', 'f4']);
  });
  test('the queen mate with a hole behind the white king', () => {
    const b = box('8/5k2/8/8/3Q1K2/8/8/8 b - - 0 1')!;
    expect([...b.escape].sort()).toEqual(['e1', 'e2', 'f1', 'g2', 'h1', 'h2', 'h3', 'h4']);
    expect(b.lines.find((l) => l.from === 'd4' && l.to === 'f4')?.hole).toEqual({ to: 'h4' });
  });
  test('no hole, no escape; a piece the lone king can take is hanging', () => {
    const b = box('8/8/8/4k3/4Q3/8/8/4K3 b - - 0 1')!;
    expect(b.escape).toEqual([]);
    expect(b.hanging).toEqual(['e4']);
    expect(box('8/8/8/4k3/4Q3/4K3/8/8 b - - 0 1')!.hanging).toEqual([]);
  });
});

describe('the box walls, review fixes', () => {
  test('a line through the lone king\'s own square that opens nothing has no hole', () => {
    const b = box('8/8/8/R1K1k3/8/8/8/5Q2 b - - 0 1')!;
    expect(b.escape).toEqual([]);
    expect(b.lines.filter((l) => l.hole)).toEqual([]);
  });
  test('a hole runs on past more of its own pieces, so every escape square has a line that explains it', () => {
    const b = box('7k/8/8/8/8/R1K1P3/8/8 b - - 0 1')!;
    expect(b.escape.length).toBeGreaterThan(0);
    expect(b.lines.find((l) => l.from === 'a3' && l.to === 'c3')?.hole).toEqual({ to: 'h3' });
  });
  test('no man\'s land leaves out squares with a piece on them', () => {
    expect(box('8/8/8/4k3/4Q3/4K3/8/8 b - - 0 1')!.noMansLand.sort()).toEqual(['d4', 'f4']);
  });
});
