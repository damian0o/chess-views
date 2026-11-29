---
id: queen-mate-lesson
group:
  kind: endgame
  id: queen-mate
title: Queen mate
about: "King and queen against king: the box, the king walks up, the stalemate trap, and mate."
experience: basic
library: queen-mate
---

## s01-box {scene: "board+box", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1"}

::: kids
King and queen against a lone king. The yellow squares are the box: where the black king can still walk. The plan is simple: shrink the box until it is mate.
:::

? How many squares does the box have?
- [x] 25
- 16
- 64
! Yes: 25 squares. The number is under the board too.

## s02-shrink {scene: "board+box", same: true}

::: kids
The queen shrinks the box, but it must not stand next to the black king, which would take it.
:::

? Which queen move shrinks the box most and is safe?
- [x] Qd3
- Qd4
- Qd2
! Yes: after Qd3 the box has 16 squares. Qd4 stands next to the king, and Qd2 leaves 20 squares.

## s03-king {scene: "board+kings+box", fen: "8/8/4k3/8/8/3Q4/8/4K3 w - - 0 1"}

::: kids
The queen holds the box. It cannot mate alone: your king has to help. A check is not always a good move.
:::

? Which move is best?
- [x] Ke2: the king walks up
- Qd5+: check!
- Qg3: the queen runs far away
! Yes: the king comes to help. After Qd5+ the black king would take the queen.

## s04-stalemate {scene: "board+box", fen: "k7/8/1K6/8/8/8/7Q/8 w - - 0 1"}

::: kids
Watch out for stalemate! The black king has no free squares left. With no check and no move, it is stalemate: a draw.
:::

? Which move is stalemate?
- [x] Qc7
- Qh8
- Qd2
! Yes: after Qc7 the black king has no move and no check. Qh8 is mate.

## s05-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1\"]\n\n1. Qd7# *", ply: 0, solve: "Give mate"}

::: kids
The box has only a few squares left, and your king is close. Mate in one move.
:::

## s06-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"8/4Q3/8/5K1k/8/8/8/8 w - - 0 1\"]\n\n1. Qh7# *", ply: 0, solve: "Give mate"}

::: kids
The black king is by the edge. The queen and the king work together. Give mate.
:::

## s07-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"4k3/8/4K3/8/8/8/8/Q7 w - - 0 1\"]\n\n1. Qa8# *", ply: 0, solve: "Give mate"}

::: kids
The kings face each other. Now the queen can mate from far away.
:::

## s08-play {scene: "board+kings+box", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1"}

::: kids
You know it all now. Now the whole game: open the "Queen mate" board and play the computer. Under the board, turn on the hints: Direction, How much and Your king.
:::
