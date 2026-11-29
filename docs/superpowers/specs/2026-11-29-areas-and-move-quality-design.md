# Areas (Go-like territory) and better move hints

Approved by the user in chat on 2026-11-29.

## A. A new strategy view "Obszary"
- A square belongs to the side whose piece reaches it in fewer moves, given how each piece moves and what blocks it. A tie leaves it contested (no colour).
- Occupied squares belong to the piece standing there.
- White areas get a warm wash and black areas a cool one. Every border between owners, or between an owner and a contested square, is drawn as a line, so connected areas read as one region.
- Under the board: "Białe: 54 · Czarne: 2 · Sporne: 8".
- It sits in the Strategia row next to Terytorium and Domki (one strategy drawing at a time). Terytorium is unchanged.

## B. Better hints in the box view
- **⚠ on a dot:** after that move, the lone king can attack the moved piece on its next move, and nothing defends it. Computed by rules, with no engine.
- **"Mat za" switch:** the dots show "M7" (mate in 7, from the engine; one search per dot) instead of the box change. "…" while counting, "Mat" when the move mates.
- **Under the board, with "Twój król" on:** "Biały król potrzebuje N ruchów, żeby pomóc". N is the king steps to the nearest square two steps from the lone king, keeping off squares next to it and off squares where the king would grow the box.

## Not saved
Nothing is saved in the browser; the switches live in the link like the other box hints.
