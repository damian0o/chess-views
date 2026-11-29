# Box walls: a clearer box for kids

## Why
Children learning the queen and rook mates should see *why* the lone king is shut in, and where it can still slip out.
The stepped orange fence along diagonals read as jagged, and the green box blended with the King houses' green.

## Goals
- The box is a yellow fill (no stepped fence).
- The walls are shown by what makes them:
  - every queen, rook or bishop line that borders the box is a straight orange line;
  - the attacking king's 3×3 gets a green outline;
  - squares next to both kings are "no man's land" in grey hatching.
- Holes: where an attacker's line is blocked by its own piece (usually its king), the line continues past the blocker as a red dashed line, and the squares the hole opens (the escape route) get red stripes.
- A red ring marks an attacking piece the lone king can capture (undefended and next to it).
- While playing, the box line under the board shows the change since the child's previous turn: "Pudełko: 26 → 12 pól".
- A new library board, "Hetman i wieża: mat w 3": `8/8/8/4k3/8/4K2R/5Q2/8 w - - 0 1` (first move Rh6, checked by a mate-in-3 search).

## Non-goals
Arrows for the escape path; changes to King houses; anything saved in the browser.

## Approaches
- **A (chosen by Claude; the user handed over the how):** yellow box + straight cut lines + escape stripes + king wall.
- B: a smooth fence (one slanted line along diagonals). Prettier but it doesn't say who cuts the board.
- C: keep the fence, recolour it. The least work, but the jagged steps stay.

## Definitions (core)
- Attacker = the side that is not the lone king. The lone king is lifted off the board (as today).
- Real box = today's `kingBox` cells.
- Ideal box = the same breadth-first search, but each attacker piece's attacks are computed with the other attacker pieces removed (lines see through their own pieces).
- Escape = real box cells not in the ideal box.
- Wall line = one direction of an attacker slider's ray, up to and including the first occupied square. Kept when one of its squares is a king step from a box cell, or when it has a hole.
- Hole = the ray stopped on its own piece, and the continuation past it (up to the edge or the next piece) contains a box cell. `hole.to` is the last continuation square.
- King wall = the attacker king's square and its neighbours; no man's land = squares a king step from both kings.
- Hanging = an attacker non-king piece a king step from the lone king and not attacked by another attacker piece.

## Left to the builder
Exact colours and stroke widths (yellow `#facc15`, red `#dc2626`, green from the King houses).
The two existing mates keep their `board+kings+box` scene, and so does the new board.
