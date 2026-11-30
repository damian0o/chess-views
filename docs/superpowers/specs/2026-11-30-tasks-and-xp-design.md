# Mate tasks, eksp and levels (2026-11-30)

## Why
In the Końcówki room it is unclear what the lesson's "Plansza" button does, and the queen-mate position
disappears from Pozycje because the lesson takes it over. The child also needs fresh starting positions
to practise on, and a sense of progress: eksp for every task and a level for each position.

## What the user decided
- The room shows **tabs**: Lekcje · Pozycje (· Błysk in Końcówki), not one long page.
- The **Plansza** button on lesson cards goes. Positions a lesson uses (queen-mate) **also** show in Pozycje.
- Mate positions (king + queen or rook against a king) start **two ways**: *Zadana* (the library position)
  or *Losowa* (white's piece and both kings placed at random). Stalemate ends the try as a miss.
- **Saving (new, approved):** results go into the child's profile in the browser, next to lesson progress.
  This covers the last 10 tries per position and per lesson, the total eksp, and nothing else.
- **Level:** the moves the child needed compared with the ideal number from our own tables. Time is kept
  and shown as a record, but it does not set the level.

## Design
- **Tabs:** `?tab=lessons|positions|flash` in the room address, so Back returns to the same tab. Nothing is saved.
  Lekcje is the default tab when the room has lessons.
- **Rooms:** positions linked to a lesson are listed in Pozycje too (`buildRooms` stops hiding them).
  `LessonCard` loses the board button.
- **Task:** a position whose material is KQK or KRK (`heavyOf`) is a *mate task*. Its card gets two buttons,
  Zadana and Losowa. Both open the board with the game against the computer already started (`&task=fixed|random`).
- **Random start** (`core/tasks.ts`, `randomMateStart(piece, rng)`):
  - white king, piece and black king are placed so the position is legal, with white to move and black not stalemated;
  - the ideal (DTM) is between 5 and the table's maximum, so it is never a mate in a few moves;
  - the FEN goes into the address, so the same task can be shared or replayed.
- **A try** ends when the game ends (mate, stalemate or draw), or when the child starts again or leaves after
  making at least one move.
  - It records `{ at, ms, moves, ideal, result, undos }`: `moves` counts the child's moves in the final line,
    `ideal` is the DTM at the start, and `ms` is from the first move to the end.
  - Tries are keyed by library entry id; a random task uses its entry's id. A board with no entry records nothing.
- **Eksp per try:**
  - mate: 10, plus 5 if moves ≤ ideal + 1, or 2 if moves ≤ ideal + 4;
  - with a take-back, no bonus;
  - stalemate or draw: 0.
- **Lessons count too** (user, 2026-11-30: doing a lesson once does not show the skill is learnt):
  - every run through a lesson to its end is a try: `{ at, ms, questions, firstTry }`, where `firstTry`
    counts the questions answered right at the first attempt;
  - eksp per run: 10, plus 2 for each question right at the first attempt;
  - the lesson card shows how many times the lesson was done, and a level:
    - ⭐ *Umie*: done once;
    - ⭐⭐ *Dobrze*: done twice or more, the last run with at least 80% right at the first attempt;
    - ⭐⭐⭐ *Mistrz*: done on 3 different days, the last 2 runs with every question right at the first attempt.
- **Level per position** (from the last 5 tries):
  - ⭐⭐⭐ *Mistrz*: the last 3 tries are mates, each with moves ≤ ideal + 1;
  - ⭐⭐ *Dobrze*: at least 3 of the last 5 are mates, averaging ≤ ideal + 4;
  - ⭐ *Umie*: at least one mate;
  - *Ćwiczy*: tries but no mate yet; nothing shown with no tries.
- **Shown:**
  - the end banner says "+15 eksp · Mat w 9 ruchach (idealnie 7)";
  - the position card shows the level and the best time;
  - the home screen shows the total eksp next to the player.
- **Profile v5:** `xp: number`, `results: Record<entryId, Try[]>` and `lessonRuns: Record<lessonId, Run[]>`
  (at most 10 each), plus a run count per lesson that keeps going past 10; v4 migrates with zeros. Export and import carry them.

## Non-goals
Leaderboards, sharing scores, levels for Błysk, any server.

## Left to the builder
The exact look of the tabs and the badges (following the existing chip and card styles).
