# Play and Box Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The child plays a position against the computer, and a "Pudełko" view draws the lone king's box.
**Architecture:** Box and play rules are pure core code (`core/analysis/box.ts`, `core/play.ts`); the app adds a
`usePlay` hook and a `PlayPanel` on the free board. The engine is the existing `useEngine().analyse`.
**Tech Stack:** TypeScript, React 19, Vitest/jsdom, Playwright.
**Spec:** docs/superpowers/specs/2026-11-29-play-and-box-design.md

## Global Constraints
- Nothing from play is saved (no address change, no profile field).
- Polish first, English too; all copy through i18n keys.
- No new dependencies. Core stays UI-free.
- The computer's reply waits at least 500 ms after the child's move; engine depth 12, multipv 1.

## Review Focus
1. The child taps while the computer thinks: ignored, never two moves for one side.
2. Undo right after the child's move while the computer thinks: the late reply is dropped.
3. Leaving play (Zakończ) or the board while thinking: no reply lands later.
4. The child's move mates or stalemates: no engine call, the end shows.
5. The queen is taken (K v K): a draw, not "your move" forever.

---

### Task 1: Box analysis and view
**Files:** Create `platform/src/core/analysis/box.ts`; modify `core/types.ts` (STRATEGY_DRAWINGS + 'box'),
`core/analysis/index.ts` (LayerData.box, analyse), `core/look.ts` (OPTIONS.box), i18n pl/en (optBox, legendBox,
boxCount, boxNone), `app/board/Board.tsx` (tint). Test `platform/tests/box.test.ts`.
**Produces:** `kingBox(board: Board): { king: Square; color: Color; cells: Square[] } | null`.
- [ ] Tests: K+Q (queen d1, K e1, k e5) box excludes the d-file and the queen's diagonals and holds e5;
  K+R a1 box = ranks 2–8 minus attacked squares; K v K → null; both sides with pieces → null;
  box after Qd1-d4 is smaller than before. `lookOf('board+box')` gives strategy 'box'.
- [ ] Implement; run `npx vitest run tests/box.test.ts` → PASS; `npm run check` → PASS. Commit.

### Task 2: Play rules
**Files:** Create `platform/src/core/play.ts`; modify `core/chess/rules.ts` (`drawReason(fen): 'insufficient' | 'fifty' | null`). Test `platform/tests/play.test.ts`.
**Produces:** `type PlayState = { me: Color; fens: Fen[]; sans: string[] }`, `startPlay(fen)`, `playUci(s, uci): PlayState | null`,
`playEnd(s): { kind: 'mate'; winner: Color } | { kind: 'stalemate' } | { kind: 'draw'; reason } | null`,
`toMove(s): Color`, `undoPlay(s)` (back to the last position with `me` to move, before the child's last move).
- [ ] Tests: start from K+Q; illegal uci → null; undo after a pair returns two plies; undo after only the child's
  move returns one; mate detected with winner; K v K is a draw; halfmove 100 is a fifty-move draw.
- [ ] Implement; vitest → PASS. Commit.

### Task 3: Play on the free board
**Files:** Create `app/board/usePlay.ts`, `app/board/PlayPanel.tsx`; modify `app/screens/FreeBoard.tsx`; i18n.
Test `platform/tests/app/play.test.tsx` (fake worker that answers a scripted legal move).
- [ ] Tests: start, tap a move, the computer's move appears; taps while thinking are ignored; Cofnij during thinking
  drops the reply; Zakończ returns the session's position; mate ends with "Mat"; the address does not change;
  Box count line shows "Pudełko: N pól" with the box view.
- [ ] Implement; vitest → PASS; `npm run check` → PASS. Commit.

### Task 4: Library and e2e
**Files:** `content/library.yaml` (queen-mate FEN, board+box for queen-mate and rook-mate); notes if they name
squares; a content test that every library FEN is legal; `e2e/play.spec.ts` (phone: open /position/queen-mate,
close the note, Zagraj, play one move, see the reply).
- [ ] Tests fail first (the FEN test fails on queen-mate); fix; `npm run check` and e2e → PASS. Commit.
