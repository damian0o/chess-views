# Błysk — flash training for reading and remembering the board

Status: for the user's review (2026-11-29). Builder check done; the user answered the one open question (C).

## Intent

The user wants their 8-year-old to read a chessboard fast and remember what was on it. The model is the
Renshaw system the US Navy used from 1942 to teach aircraft recognition: a shape flashes for a fraction
of a second, the learner names it, and the exposure shrinks as they get better. The user calls this a
must-have.

The training should start simple and grow:

1. one piece alone on the board, shown for about a second, then gone: where was it?
2. a position with more pieces flashes and disappears: where was the king (or another piece)?
3. endgames: first the set-ups (K+Q v K, K+R v K, K+P v K), then "do White win, or is it a draw?"

Later the user wants more variants: several boards at once, rebuilding a position from memory, other
kinds of answers. The engine must take those without a rewrite.

## What the research says, and how it shapes this

- **Renshaw (flash, whole form)**: the exposure shrinks after right answers and grows after wrong ones.
- **WEFT (features)**: after a mistake, show what to look at: mark the asked piece, draw the pawn's square.
- **Confusable pairs side by side** (Navy comparison of Renshaw and WEFT): near-identical positions with
  different answers, such as two K+P v K positions one square apart, one won and one drawn.
- **Chunking and templates (Chase & Simon, Gobet)**: strong players remember meaningful positions, not
  random ones. Single pieces, and boards with at most 4 pieces, can be random (board vision). Bigger
  positions come from lessons and the library, not from random placement.
- **Perceptual learning (Kellman's PALMs and ARTS)**: many short trials; items the child gets wrong come
  back soon; items answered right and fast come back later; response time counts.
- **Board vision drills (chess.com, lichess)**: square names on at first, off later.

There are no studies on chess flash training for children specifically. The methods come from aviation,
medicine and maths.

## Goals

- A flash trainer, "Błysk", with sets of tasks the child can play in short rounds.
- A flash time adapted to the child for each set, kept between days (A).
- A per-task history that decides what comes next and when, kept between days (C).
- Exact answers for every endgame question, with no engine guesses.
- New show and answer modes (several boards, rebuild) added as new parts of the same engine.

## Non-goals (for now)

- Rebuilding a whole position from memory (planned as a later answer mode).
- Several boards in one flash (planned as a later show mode).
- Random positions with more than 4 pieces.
- Scores against other players, leaderboards, sounds, timers that rush the child.
- Endgames beyond K+Q v K, K+R v K and K+P v K.

## Anti-goals

- A flash so short at the start that an 8-year-old fails over and over. Start generous and adapt.
- A "win or draw" answer that is ever wrong. Every label is exact or the task is not shown.
- Saving anything the user has not approved. Approved for this feature: the flash time per set (A) and
  the per-task history (C), both inside the player's profile and its export.

## Constraints

- Phone first (iPhone, Chrome iOS = WebKit), Polish first with English, the existing themes.
- No new dependencies without asking.
- The core stays UI-free TypeScript in `platform/src/core`; the React UI in `platform/src/app`.
- Profiles are versioned with migrations (`ProfileSchema` is version 3 today).

## Approaches considered

1. **Flash as a step type inside lessons.** Least code, but lessons have a fixed step order; the
   history-driven choice of the next task (C) cannot live there. Dropped.
2. **A separate trainer with each level written as its own code.** Quick to start, but every new variant
   (several boards, rebuild) is new code with no common base. Dropped.
3. **A flash engine plus task sets as data.** Chosen by the user. The engine shows, times, asks, judges,
   schedules and records. Sets describe what to show, what to ask and how to answer; some generate their
   tasks, some take positions from lessons and the library.

## Design

### Where it lives

- Home gets a "Błysk" card next to "Rozpoznaj". It opens `#/flash`: the list of sets, each with its
  current flash time ("0,8 s"), and a recommended order.
- `#/flash/<set>` plays a round of that set.
- Endgame sets also appear in the Końcówki room, next to its lessons and positions.
- All sets are open from the start; the list marks the recommended next one: the first set in the
  list order whose flash time is still above 1000 ms. *(my call: derived from the saved flash times, no
  extra data; unlocking rules can come later if the child skips ahead too much)*
- Square names follow the player's existing setting (`showsSquareNames`), as on every board. Błysk does
  not switch them by itself. *(my call)*

### A round

- 10 tasks. *(my call)*
- Each task: a short "Uwaga…" pause (about 0.7 s), the flash, then the question and the answer.
- After the flash only the asked piece disappears; every other piece stays on the board (the user's
  example: "a position with more pieces, and the king disappears"). With one piece the board is empty.
  In the endgame sets the black king (or the pawn) disappears and the other pieces stay.
- Whose move it is ("Ruch białych" / "Ruch czarnych") is written above the board for the whole task,
  never flashed.
- Right: a short "✓", the next task.
- Wrong: the position shows again with the hint (asked piece circled, the square of the pawn drawn, the
  stalemate or the hanging piece marked), then "Dalej".
- End of round: right answers out of 10, the set's flash time now and its best, and "Jeszcze raz".

### Flash time (A)

- Per player per set: starts at 2000 ms. *(my call: the values below)*
- Right answer: × 0.85, down to 200 ms. Wrong: × 1.25, up to 4000 ms.
- Kept between days in the profile: current time, best time, rounds played.

### "Wygrana czy remis?": judge first, flash later (the user's choice C)

An 8-year-old cannot apply the rule of the square in 0.3 s, so this set works in two stages:

1. **Judge.** The position stays on the board until the child answers. Only the response time is
   measured: right and fast answers count as mastery (the ARTS idea).
2. **Flash.** When the child is right and quick, the set switches to flashing: the position shows for
   the set's own flash time (starting at 5000 ms, never below 1500 ms) and the child answers from memory.
   *(my call: the switch happens when 8 of the last 10 answers are right with a median response time
   under 5 s; a later run of mistakes, 4 of the last 10 wrong, switches back to judging)*

The stage is part of the set's saved state (A). The set list shows "bez błysku" while it is judging.

### Task history and scheduling (C)

- Every task has a stable key (set id + generator seed or position id + question).
- Per task: times seen, a streak of right answers, the last response time, the round it was last seen,
  and the round it is due.
- Choosing the next task in a round: first tasks that are due, wrong ones first, then new tasks, then the
  rest. A wrong task comes back within 2–4 tasks in the same round. A right task's interval grows with its
  streak, and grows less when the answer was slow (the ARTS idea). *(my call: exact numbers in the plan)*
- Confusable pairs are scheduled together: after one of a pair, its twin comes soon.
- Capped at 500 tasks per player; the least recently seen are dropped first.

### The first sets

| Set | Show | Ask | Answer | Tasks |
|---|---|---|---|---|
| Król sam | one king, random square | Gdzie stał król? | tap a square | generated |
| Jedna bierka | one piece of any kind and colour | Gdzie stał/a …? | tap a square | generated |
| Dwie i trzy bierki | 2–4 random pieces | Gdzie stał …? (one of them) | tap a square | generated |
| Pozycje z lekcji | positions from lessons and the library the child has seen | Gdzie stał biały/czarny król? (later: other pieces) | tap a square | from content |
| Hetman i król na króla | K+Q v K | Gdzie stał czarny król? | tap a square | generated |
| Wieża i król na króla | K+R v K | Gdzie stał czarny król? | tap a square | generated |
| Pionek i król na króla | K+P v K | Gdzie stał pionek? | tap a square | generated |
| Wygrana czy remis? | K+P v K, White's pawn, either side to move; also K+Q v K and K+R v K with Black to move | Wygrana czy remis? | two big buttons | generated, labelled exactly; judged first, flashed later (below) |

### Exact endgame answers

- **K+P v K**: the pawn is always White's ("Do White win?"). Both sides to move are used. A table of
  every position and side to move with its result (win or draw), computed by retrograde analysis
  in code. It is checked in tests against known positions (the rule of the square, opposition, rook
  pawns). It is generated at build time or on first use; no engine, no network.
- **K+Q v K and K+R v K, Black to move**: draw exactly when Black is stalemated or the black king can
  take the undefended queen or rook. Otherwise a win.
- **Confusable pairs**: positions one king or pawn step apart with different results, found from the
  table. The same position with the other side to move also counts as a twin when the result flips,
  since that is exactly what the opposition teaches. *(my call)*

### Engine parts (for the later variants)

- **Show mode**: one board today; several boards later.
- **Question**: "where was X" today; "win or draw", "which piece stood on e4", "how many pieces" can follow.
- **Answer mode**: tap a square, choose a button; "rebuild the position" later.
- **Task source**: generator or content.
- **Hint**: what to mark after a mistake.

A set names one of each. A new variant adds a new show mode, question or answer mode, not a new trainer.

### Profile

- Version 4 adds `flash: { sets: Record<setId, { ms, bestMs, rounds, stage? }>, tasks: Record<taskKey, TaskHistory> }`
  (`stage` is `judge` or `flash`, only for "Wygrana czy remis?").
- Version 3 profiles migrate with an empty `flash`.
- Export and import carry it.

## Left to the builder

- Exact scheduling numbers, within the shape above.
- How the K+P v K table is stored (computed on first use and cached in memory, or generated into a module).
- The look of the pause, the flash and the end of a round, within the existing themes.
- Which lesson and library positions feed "Pozycje z lekcji": those from lessons the child has finished,
  plus library positions with up to 12 pieces.
