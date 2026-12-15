---
id: french-lesson
group:
  kind: strategy
  id: french-defence
title: The French Defence
about: "You play Black: e6, d5 and a blow at the pawn chain. How to win the d4 pawn and not lose the queen."
experience: basic
library: french-chain
---

## s01-play {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6", ply: 0, flip: true, playTo: 10}

::: kids
This time you play Black. White always moves first, and a defence is the way Black answers. White plays e4 and d4, and Black answers e6 and d5. These White moves with these Black answers are the French Defence. Press ▶ and watch the start. Black's whole plan is one sentence: hit the d4 pawn.
:::

## s02-helper {scene: "board", same: true, ply: 2, flip: true}

::: kids
White played e4, and Black answered modestly: e6. The pawn moved only one square, but it has a job. In a moment Black will play d5.
:::

? Why did Black play e6?
- To give check
- [x] To guard the d5 square
- To hide the king
! Yes: when White takes on d5, the e6 pawn takes back.

## s03-shut {scene: "board+roads", same: true, ply: 4, flip: true}

::: kids
Everything has its price. The e6 pawn guards d5, but it closes the gate for the c8 bishop. The bishop was left inside.
:::

? Which pawn closes the road of the bishop on c8? Tap it. {tap: e6}
! Yes: e6. This bishop is Black's biggest worry in the French.

## s04-chain {scene: "board", same: true, ply: 5, flip: true}

::: kids
White went on: e5. The pawns d4 and e5 are a chain: one holds the other. You break a chain at the bottom, where no pawn stands guard.
:::

? Which white pawn holds the e5 pawn? Tap it. {tap: d4}
! Yes: d4 is the base of the chain. That is what we will hit.

## s05-hit {scene: "board", same: true, ply: 5, flip: true}

::: kids
Now hit d4 with a pawn. Pawns take diagonally.
:::

? Which square should the black c pawn go to, to attack d4? Tap that square. {tap: c5}
! Yes: c5! It is the most important move of this lesson.

## s06-two {scene: "board", same: true, ply: 8, flip: true}

::: kids
White supported d4 with the c3 pawn, and Black added a knight on c6.
:::

? How many black pieces attack d4 now?
- One
- [x] Two
- Three
! Yes: the c5 pawn and the c6 knight.

## s07-queen {scene: "board+roads", same: true, ply: 10, flip: true}

::: kids
The queen came to b6 and stands behind the c5 pawn. Once c5 is gone, the queen will look at d4 too. And along another road it aims already.
:::

? Which white pawn does the b6 queen aim at right now? Tap it. {tap: b2}
! Yes: b2. The c1 bishop has to guard it and cannot calmly come out.

## s08-free {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Nxd4 8. Nxd4 Qxd4 9. Bb5+ Bd7 10. Bxd7+ Kxd7 11. Qxd4", ply: 13, flip: true}

::: kids
The pawns traded on d4 and a white pawn stands there again. The c6 knight and the b6 queen attack it together. It looks free.
:::

? Who guards the d4 pawn?
- Nobody
- [x] Only the f3 knight
- The f3 knight and the d1 queen
! Yes: the d3 bishop stands in front of the d1 queen. But careful, it is a trap!

## s09-trap {scene: "board", same: true, ply: 16, flip: true, solve: "Catch the black queen"}

::: kids
Black took on d4 with the knight, then with the queen. For one move, change sides and play White. The d3 bishop stands in front of the queen: move it so Black has no time to run.
:::

## s10-uncover {scene: "board+roads", same: true, ply: 17, flip: true}

::: kids
The bishop gave check from b5 and opened the d road. Black has to save the king, so there is no time to save another piece.
:::

? Which black piece does the d1 queen attack now? Tap it. {tap: d4}
! Yes: the queen. This is how you lose a queen for a pawn and a knight.

## s11-first {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Bd7 8. Nc3 Nxd4 9. Nxd4 Qxd4", ply: 13, flip: true, solve: "Make the king safe"}

::: kids
The same position, and you are Black again. The trap works because the bishop gives check from b5. First close that road to the king, then take the pawn.
:::

## s12-now {scene: "board+roads", same: true, ply: 18, flip: true}

::: kids
Black first played Bd7 and only then took on d4. The same pawn, but now it is really won.
:::

? Why does Bb5 no longer catch the queen?
- [x] The d7 bishop covers the king
- The bishop cannot go to b5
- The queen is on b6
! Yes: there is no check, so the queen has time to run or take.

## s13-knight {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Be2 cxd4 7. cxd4 Nge7 8. O-O Nf5 9. Nc3 Nfxd4 10. Nxd4 Qxd4 11. Qxd4 Nxd4", ply: 13, flip: true}

::: kids
Another way: the white bishop stands modestly on e2. Now it is time for the g8 knight. It wants to attack d4 too.
:::

? On which square would the e5 pawn take it? Tap that square. {tap: f6}
! Yes: f6. That is why in the French the knight goes through e7.

## s14-third {scene: "board", same: true, ply: 15, flip: true, solve: "Add a third attacker on d4"}

::: kids
The knight is on e7 and White has castled. The c6 knight and the b6 queen attack the d4 pawn, the f3 knight and the d1 queen guard it: two against two.
:::

## s15-count {scene: "board+territory", same: true, ply: 16, flip: true, focus: "d4"}

::: kids
The second knight reached f5. Count again everyone who aims at d4.
:::

? How many attackers and defenders at d4?
- 2 attackers, 2 defenders
- 3 attackers, 3 defenders
- [x] 3 attackers, 2 defenders
! Yes: there are more attackers, so the pawn will fall.

## s16-won {scene: "board", same: true, ply: 22, flip: true}

::: kids
White did not save the pawn. Black took on d4 with the f5 knight, then with the queen and the other knight. Knights and queens were traded.
:::

? Who has more pawns now?
- White
- [x] Black
- The same
! Yes: Black has seven, White has six. And the d4 knight also attacks the e2 bishop.

## s17-exchange {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. exd5 exd5", ply: 5, flip: true, solve: "Take the pawn back"}

::: kids
White does not always play e5. Sometimes they take on d5 at once. Take back so the shut-in c8 bishop is happy.
:::

## s18-open {scene: "board+roads", same: true, ply: 6, flip: true}

::: kids
The e6 pawn went to d5 and the gate opened. The c8 bishop has a long road all the way to h3. Black's biggest worry is gone.
:::

## s19-pin {scene: "board+roads", pgn: "1. e4 e6 2. d4 d5 3. Nc3 Bb4", ply: 6, flip: true}

::: kids
White can also guard e4 with a knight on c3. Black answers Bb4, and the bishop looks at the knight, and at somebody behind it.
:::

? Why can the c3 knight not move?
- [x] The white king is behind it
- Pawns block it
- It has no free squares
! Yes: this is a pin. The knight covers the king and has to stay.

## s20-remember {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6", ply: 10, flip: true}

::: kids
Remember: 1. First e6, then d5. 2. When White plays e5, hit with c5. 3. Count who attacks and who guards d4. 4. Before you take d4, check for the check from b5. Now open the “French pawn chains” board and play the computer.
:::
