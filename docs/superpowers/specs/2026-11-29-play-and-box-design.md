# Play against the computer, and the Box view

Status: approved by the user (2026-11-29).

## Intent

The library's "Mat hetmanem" note tells the child to shrink the box with the queen and walk the king up.
The board cannot be played on, and no view draws the box. The user reported both from an iPhone.

## Approaches

- A. The child plays the side to move; the computer (Stockfish, already in the app) answers. Chosen by the user.
- B. The child moves both sides: simpler, but the lone king goes where the child wants, so nothing is learnt.
- C. A, then a switch to B: more UI for no current need.

## Design

### Play (any free board or library board)
- "Zagraj z komputerem" under the board when the shown position can be judged (`isJudgeable`).
- The child plays the side to move; taps as in the guess mode (piece, then square; promotion to a queen).
- The computer answers with the engine's best move (depth 12, one line), shown no sooner than 500 ms after
  the child's move.
- Status: your move / the computer is thinking / mate (who won) / stalemate / draw (insufficient material
  or the fifty-move rule). "Cofnij" takes back the child's last move and the reply; "Od nowa" restarts;
  "Zakończ" leaves play.
- Engine failure: a message and "Spróbuj jeszcze raz".
- Nothing is saved: not the address, not the profile. Leaving the board forgets the game. While playing,
  the ply buttons, the move strip and the guess and knight taps are hidden or off.

### The Box view ("Pudełko", strategy group)
- For a side with a lone king (the other side has more than its king): the squares that king can reach by
  king steps if the other side stood still, over squares the other side does not attack (attacks counted
  with the lone king removed, so lines pass through it) and that hold no piece. The king's own square counts.
- No lone king, or both kings lone: no box, and the line under the board says the view needs a lone king.
- Under the board: "Pudełko: N pól".
- Mixable like the other drawings; on the free board always available; lessons do not unlock it yet.

### Library
- queen-mate: fixed to a legal position (8/8/8/4k3/8/8/8/3QK3 w), scene board+box. rook-mate: board+box.
- A content test: every library FEN is legal (the side not to move is not in check); a mate or stalemate on the board is allowed.

## Left to the builder
- The box's tint, the layout of the play panel, message wording.
