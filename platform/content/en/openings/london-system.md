---
id: london-lesson
group:
  kind: strategy
  id: london-system
title: The London System
about: "One setup against almost everything: the bishop outside the gate, a pyramid of pawns and an attack on the king."
experience: basic
library: london-system
---

## s01-play {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 0, playTo: 15}

::: kids
You play White. Press ▶ and watch the whole setup. You do not have to remember Black's moves: White builds almost always the same house.
:::

## s02-first {scene: "board+roads", same: true, ply: 2}

::: kids
Back to the start. The d4 pawn took the centre and opened the road of the bishop on c1. Now we want to play two moves: Bf4 and e3.
:::

? Which move first?
- The pawn to e3
- [x] The bishop to f4
- It does not matter
! Yes: first the bishop goes out, then we close the gate.

## s03-gate {scene: "board+roads", pgn: "1. d4 d5 2. e3", ply: 3}

::: kids
And this is what happens when e3 goes first. Look at the bishop on c1: its road has ended.
:::

? Which pawn closed the road of the bishop on c1? Tap it. {tap: e3}
! Yes: the e3 pawn is a closed gate, and the bishop was left inside.

## s04-outside {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 5}

::: kids
Now in the right order: first Bf4, then e3. The gate is closed, but the bishop already stands outside and works. This is the most important rule of the London.
:::

## s05-pyramid {scene: "board", same: true, ply: 9}

::: kids
The pawns c3, d4 and e3 stand like a pyramid: two at the bottom, one on top.
:::

? Which pawn is guarded by two other pawns? Tap it. {tap: d4}
! Yes: d4. If Black takes it, you take back with a pawn.

## s06-knight {scene: "board", same: true, ply: 11}

::: kids
The knights came out to f3 and d2. Both look at the centre of the board.
:::

? Why did the b1 knight go to d2, not to c3?
- [x] A pawn is already on c3
- A knight cannot jump there
- Somebody would take it on c3
! Yes: c3 belongs to a pawn of the pyramid.

## s07-bishop {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O", ply: 14}

::: kids
The black king hid by castling. The bishop on f1 is still asleep. We want it to look all the way to h7, next to the king.
:::

? Which square should the f1 bishop go to, so it looks at h7? Tap it. {tap: d3}
! Yes: from d3 the bishop sees e4, f5, g6 and h7.

## s08-ready {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 15}

::: kids
The house is almost ready: the pyramid, bishops on g3 and d3, knights on f3 and d2.
:::

? What has White not done yet?
- Brought out the bishops
- [x] Castled
- Built the pyramid
! Yes: the king is still on e1. Castling is usually the next move.

## s09-chased {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 Nh5 4. Qxh5", ply: 6, solve: "Find the best answer"}

::: kids
Now three things to watch for. The first: the black knight jumped to h5 and chases the bishop on f4. Before you run, check whether anybody guards it.
:::

## s10-free {scene: "board", same: true, ply: 7}

::: kids
Nobody guarded the knight on h5, so the queen took it for free. The road from d1 to h5 was open, because the g1 knight was not yet on f3. Once it is there, the bishop simply moves away, for example to g5.
:::

## s11-b2 {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3 Qb6 5. Qb3", ply: 8}

::: kids
The second: the bishop left c1 and stopped guarding one pawn. The black queen on b6 noticed at once.
:::

? Which white pawn does the black queen aim at? Tap it. {tap: b2}
! Yes: b2. Behind this pawn there is also the rook on a1.

## s12-guard {scene: "board", same: true, ply: 8}

::: kids
The queen wants to take on b2, and then the rook on a1. Your queen can stop it.
:::

? Which move guards the b2 pawn?
- The knight to f3
- The queen to d3
- [x] The queen to b3
! Yes: the queen stands right above the pawn and guards it.

## s13-queens {scene: "board+roads", same: true, ply: 9}

::: kids
The queen on b3 guards b2 and faces the black queen. If Black takes it, you take back with the a pawn, and the rook on a1 gets an open road. The quiet Qc2 is good too.
:::

## s14-take {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 Bd6 5. Bg3 O-O 6. Bd3 b6 7. Nbd2 Bxg3 8. hxg3 Bb7 9. Ne5 Nfd7 10. Bxh7+ Kh8 11. Bd3+ Kg8 12. Qh5 Nxe5 13. Qh7#", ply: 14, solve: "Take the bishop back"}

::: kids
The third: Black took the bishop on g3. You can take back with the f pawn or the h pawn. Think which rook will be happy.
:::

## s15-open {scene: "board+roads", same: true, ply: 15}

::: kids
The h pawn went to g3 and the rook on h1 got an open road. The bishop on d3 looks that way too.
:::

? Which black pawn do the rook and the bishop aim at? Tap it. {tap: h7}
! Yes: h7, right next to the black king.

## s16-outpost {scene: "board+territory", same: true, ply: 17, focus: "h7"}

::: kids
The knight jumped to e5, the centre of the board, and opened the queen's road from d1 to h5. The rook and the bishop attack h7: two attackers.
:::

? Who guards h7?
- Only the king
- [x] The king and the f6 knight
- The king and the f8 rook
! Yes: two against two. The knight on f6 is very important.

## s17-strike {scene: "board", same: true, ply: 18, solve: "Strike at the king"}

::: kids
Black wanted to chase the knight from e5 and moved their own from f6 back to d7. Count again who guards h7, and strike.
:::

## s18-guarded {scene: "board+roads", same: true, ply: 19}

::: kids
The bishop took the pawn on h7 and gives check. It stands right next to the king.
:::

? Can the black king take the bishop?
- Yes, it is next to it
- [x] No, the h1 rook guards it
- No, the e5 knight guards it
! Yes: the rook guards the bishop from the very bottom of the board. That is why we took back with the h pawn.

## s19-uncover {scene: "board+roads", same: true, ply: 21}

::: kids
The king ran to h8, and the bishop went back to d3 and uncovered the rook. Now the rook gives check. This is a discovered check: one piece moves, another one gives check.
:::

## s20-mate {scene: "board", same: true, ply: 24, solve: "Give mate"}

::: kids
The queen came to h5, in front of the rook, and Black took the knight on e5. Do not take back: there is something better.
:::

## s21-why {scene: "board+kings", same: true, ply: 25}

::: kids
Mate! The rook on h1, the bishop on d3 and the queen did it together. Each of them stood where the London puts it.
:::

## s22-remember {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 15}

::: kids
Remember: 1. The bishop to f4 before e3. 2. The pyramid c3, d4, e3. 3. When the queen aims at b2, guard the pawn. 4. On g3 take back with the h pawn. Now open the “London System” board and play the computer.
:::
