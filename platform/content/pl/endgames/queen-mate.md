---
id: queen-mate-lesson
group:
  kind: endgame
  id: queen-mate
title: Mat hetmanem
about: "Król i hetman przeciw królowi: pudełko, podejście królem, pułapka pata i mat."
experience: basic
library: queen-mate
---
<!-- draft: review -->

## s01-box {scene: "board+box", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1"}

::: kids
Król i hetman przeciw samotnemu królowi. Żółte pola to pudełko: tam czarny król może jeszcze chodzić. Plan jest prosty: zmniejszać pudełko, aż zostanie mat.
:::

? Ile pól ma pudełko?
- [x] 25
- 16
- 64
! Tak: 25 pól. Liczba jest też pod planszą.

## s02-shrink {scene: "board+box", same: true}

::: kids
Hetman zmniejsza pudełko, ale nie może stanąć obok czarnego króla, bo ten go zbije.
:::

? Który ruch hetmanem najbardziej zmniejsza pudełko i jest bezpieczny?
- [x] Hd3
- Hd4
- Hd2
! Tak: po Hd3 pudełko ma 16 pól. Hd4 stoi obok króla, a Hd2 zostawia 20 pól.

## s03-king {scene: "board+kings+box", fen: "8/8/4k3/8/8/3Q4/8/4K3 w - - 0 1"}

::: kids
Hetman trzyma pudełko. Sam nie da mata: potrzebny jest twój król. Szach to nie zawsze dobry ruch.
:::

? Który ruch jest najlepszy?
- [x] Ke2: król podchodzi
- Hd5+: szach!
- Hg3: hetman ucieka daleko
! Tak: król idzie pomóc. Po Hd5+ czarny król zbiłby hetmana.

## s04-stalemate {scene: "board+box", fen: "k7/8/1K6/8/8/8/7Q/8 w - - 0 1"}

::: kids
Uwaga na pata! Czarny król nie ma już wolnych pól. Jeśli nie dostanie szacha, a nie ma ruchu, to jest pat i remis.
:::

? Który ruch daje pata?
- [x] Hc7
- Hh8
- Hd2
! Tak: po Hc7 czarny król nie ma ruchu i nie ma szacha. Hh8 to mat.

## s05-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1\"]\n\n1. Qd7# *", ply: 0, solve: "Daj mata"}

::: kids
Pudełko ma już tylko kilka pól, a twój król stoi blisko. Daj mata jednym ruchem.
:::

## s06-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"8/4Q3/8/5K1k/8/8/8/8 w - - 0 1\"]\n\n1. Qh7# *", ply: 0, solve: "Daj mata"}

::: kids
Czarny król stoi przy brzegu. Hetman i król pracują razem. Daj mata.
:::

## s07-mate {scene: "board+box", pgn: "[SetUp \"1\"]\n[FEN \"4k3/8/4K3/8/8/8/8/Q7 w - - 0 1\"]\n\n1. Qa8# *", ply: 0, solve: "Daj mata"}

::: kids
Królowie stoją naprzeciw siebie. Teraz hetman może dać mata z daleka.
:::

## s08-play {scene: "board+kings+box", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1"}

::: kids
Umiesz już wszystko. Teraz cała partia: otwórz planszę „Mat hetmanem” i zagraj z komputerem. Pod planszą włącz podpowiedzi: Kierunek, Ile mniej i Twój król.
:::
