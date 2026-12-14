---
id: london-lesson
group:
  kind: strategy
  id: london-system
title: System londyński
about: "Jedno ustawienie prawie przeciw wszystkiemu: goniec przed bramą, piramida z pionków i atak na króla."
experience: basic
library: london-system
---
<!-- draft: review -->

## s01-play {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 0, playTo: 15}

::: kids
Grasz białymi. Naciskaj ▶ i zobacz całe ustawienie. Nie musisz pamiętać ruchów czarnych: białe budują prawie zawsze ten sam domek.
:::

## s02-first {scene: "board+roads", same: true, ply: 2}

::: kids
Wracamy na początek. Pionek d4 zajął środek i otworzył drogę gońcowi z c1. Teraz chcemy zagrać dwa ruchy: Bf4 i e3.
:::

? Który ruch najpierw?
- Pionek e3
- [x] Goniec na f4
- Wszystko jedno
! Tak: najpierw goniec wychodzi, potem zamykamy bramę.

## s03-gate {scene: "board+roads", pgn: "1. d4 d5 2. e3", ply: 3}

::: kids
A tak jest, gdy e3 idzie pierwsze. Popatrz na gońca c1: jego droga się skończyła.
:::

? Który pionek zamknął drogę gońcowi z c1? Dotknij go. {tap: e3}
! Tak: pionek e3 to zamknięta brama, a goniec został w środku.

## s04-outside {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 5}

::: kids
A teraz po kolei: najpierw Bf4, potem e3. Brama jest zamknięta, ale goniec stoi już na zewnątrz i pracuje. To najważniejsza zasada Londynu.
:::

## s05-pyramid {scene: "board", same: true, ply: 9}

::: kids
Pionki c3, d4 i e3 stoją jak piramida: dwa na dole, jeden na górze.
:::

? Którego pionka pilnują dwa inne pionki? Dotknij go. {tap: d4}
! Tak: d4. Gdy czarne go zbiją, odbijesz pionkiem.

## s06-knight {scene: "board", same: true, ply: 11}

::: kids
Skoczki wyszły na f3 i d2. Oba patrzą na środek planszy.
:::

? Dlaczego skoczek z b1 poszedł na d2, a nie na c3?
- [x] Na c3 stoi już pionek
- Skoczek nie umie tam skoczyć
- Na c3 ktoś by go zbił
! Tak: c3 to miejsce pionka z piramidy.

## s07-bishop {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O", ply: 14}

::: kids
Czarny król schował się za roszadą. Goniec z f1 jeszcze śpi. Chcemy, żeby patrzył aż na h7, obok króla.
:::

? Na które pole ma pójść goniec z f1, żeby patrzeć na h7? Dotknij go. {tap: d3}
! Tak: z d3 goniec widzi e4, f5, g6 i h7.

## s08-ready {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 15}

::: kids
Domek prawie gotowy: piramida, gońce na g3 i d3, skoczki na f3 i d2.
:::

? Czego białe jeszcze nie zrobiły?
- Nie wyszły gońcami
- [x] Nie zrobiły roszady
- Nie zbudowały piramidy
! Tak: król stoi jeszcze na e1. Roszada to zwykle następny ruch.

## s09-chased {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 Nh5 4. Qxh5", ply: 6, solve: "Znajdź najlepszą odpowiedź"}

::: kids
Teraz trzy rzeczy, na które trzeba uważać. Pierwsza: czarny skoczek skoczył na h5 i goni gońca f4. Zanim uciekniesz, sprawdź, czy ktoś go pilnuje.
:::

## s10-free {scene: "board", same: true, ply: 7}

::: kids
Skoczka h5 nikt nie pilnował, więc hetman wziął go za darmo. Droga z d1 do h5 była wolna, bo skoczek g1 jeszcze nie stał na f3. Gdy już tam stoi, goniec po prostu ucieka, na przykład na g5.
:::

## s11-b2 {scene: "board+roads", pgn: "1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3 Qb6 5. Qb3", ply: 8}

::: kids
Druga rzecz: goniec wyszedł z c1 i przestał pilnować jednego pionka. Czarny hetman z b6 od razu to zauważył.
:::

? W którego białego pionka celuje czarny hetman? Dotknij go. {tap: b2}
! Tak: b2. Za tym pionkiem stoi jeszcze wieża na a1.

## s12-guard {scene: "board", same: true, ply: 8}

::: kids
Hetman chce zbić na b2, a potem wieżę na a1. Twój hetman może temu zapobiec.
:::

? Który ruch pilnuje pionka b2?
- Skoczek na f3
- Hetman na d3
- [x] Hetman na b3
! Tak: hetman staje tuż nad pionkiem i go pilnuje.

## s13-queens {scene: "board+roads", same: true, ply: 9}

::: kids
Hetman na b3 pilnuje b2 i staje naprzeciw czarnego hetmana. Gdy czarne go zbiją, odbijasz pionkiem a, a wieża a1 dostaje wolną drogę. Dobry jest też spokojny ruch Qc2.
:::

## s14-take {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 Bd6 5. Bg3 O-O 6. Bd3 b6 7. Nbd2 Bxg3 8. hxg3 Bb7 9. Ne5 Nfd7 10. Bxh7+ Kh8 11. Bd3+ Kg8 12. Qh5 Nxe5 13. Qh7#", ply: 14, solve: "Odbij gońca"}

::: kids
Trzecia rzecz: czarne zbiły gońca na g3. Możesz odbić pionkiem f albo pionkiem h. Pomyśl, która wieża się ucieszy.
:::

## s15-open {scene: "board+roads", same: true, ply: 15}

::: kids
Pionek h odszedł na g3 i wieża h1 dostała otwartą drogę. Goniec d3 też patrzy w tę stronę.
:::

? W którego czarnego pionka celują wieża i goniec? Dotknij go. {tap: h7}
! Tak: h7, tuż obok czarnego króla.

## s16-outpost {scene: "board+territory", same: true, ply: 17, focus: "h7"}

::: kids
Skoczek wskoczył na e5, na środek planszy, i otworzył hetmanowi drogę z d1 na h5. Wieża i goniec atakują h7: dwóch napastników.
:::

? Kto pilnuje h7?
- Tylko król
- [x] Król i skoczek f6
- Król i wieża f8
! Tak: dwóch na dwóch. Skoczek f6 jest bardzo ważny.

## s17-strike {scene: "board", same: true, ply: 18, solve: "Uderz w króla"}

::: kids
Czarne chciały przegonić skoczka z e5 i cofnęły swojego z f6 na d7. Policz jeszcze raz, kto pilnuje h7, i uderz.
:::

## s18-guarded {scene: "board+roads", same: true, ply: 19}

::: kids
Goniec zbił pionka na h7 i daje szacha. Stoi tuż obok króla.
:::

? Czy czarny król może zbić gońca?
- Tak, stoi obok
- [x] Nie, pilnuje go wieża h1
- Nie, pilnuje go skoczek e5
! Tak: wieża pilnuje gońca z samego dołu planszy. Dlatego odbiliśmy pionkiem h.

## s19-uncover {scene: "board+roads", same: true, ply: 21}

::: kids
Król uciekł na h8, a goniec wrócił na d3 i odsłonił wieżę. Teraz to wieża daje szacha. To szach z odsłony: rusza się jedna bierka, a szachuje druga.
:::

## s20-mate {scene: "board", same: true, ply: 24, solve: "Daj mata"}

::: kids
Hetman stanął na h5, przed wieżą, a czarne zbiły skoczka na e5. Nie odbijaj: jest coś lepszego.
:::

## s21-why {scene: "board+kings", same: true, ply: 25}

::: kids
Mat! Pomogły wieża h1, goniec d3 i hetman. Każda z tych bierek stała tam, gdzie stawia ją Londyn.
:::

## s22-remember {scene: "board", pgn: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3", ply: 15}

::: kids
Zapamiętaj: 1. Goniec na f4 przed e3. 2. Piramida c3, d4, e3. 3. Gdy hetman celuje w b2, obroń pionka. 4. Na g3 odbijaj pionkiem h. Teraz otwórz planszę „System londyński” i zagraj z komputerem.
:::
