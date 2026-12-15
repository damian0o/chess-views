---
id: french-lesson
group:
  kind: strategy
  id: french-defence
title: Obrona francuska
about: "Grasz czarnymi: e6, d5 i uderzenie w łańcuch pionków. Jak wygrać pionka d4 i nie stracić hetmana."
experience: basic
library: french-chain
---
<!-- draft: review -->

## s01-play {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6", ply: 0, flip: true, playTo: 10}

::: kids
Tym razem grasz czarnymi. Białe zawsze zaczynają, a obrona to sposób, w jaki odpowiadają czarne. Białe grają e4 i d4, a czarne odpowiadają e6 i d5. Właśnie te ruchy białych i takie odpowiedzi czarnych to obrona francuska. Naciskaj ▶ i zobacz początek. Cały plan czarnych to jedno zdanie: uderzaj w pionka d4.
:::

## s02-helper {scene: "board", same: true, ply: 2, flip: true}

::: kids
Białe zagrały e4, a czarne odpowiedziały skromnie: e6. Pionek poszedł tylko o jedno pole, ale ma swoje zadanie. Za chwilę czarne zagrają d5.
:::

? Po co czarne zagrały e6?
- Żeby dać szacha
- [x] Żeby pilnować pola d5
- Żeby schować króla
! Tak: gdy białe zbiją na d5, pionek e6 odbije.

## s03-shut {scene: "board+roads", same: true, ply: 4, flip: true}

::: kids
Wszystko ma swoją cenę. Pionek e6 pilnuje pola d5, ale zamyka bramę gońcowi c8. Goniec został w środku.
:::

? Który pionek zamyka drogę gońcowi z c8? Dotknij go. {tap: e6}
! Tak: e6. Ten goniec to największy kłopot czarnych w obronie francuskiej.

## s04-chain {scene: "board", same: true, ply: 5, flip: true}

::: kids
Białe poszły dalej: e5. Pionki d4 i e5 to łańcuch: jeden trzyma drugiego. Łańcuch psuje się od dołu, tam, gdzie żaden pionek nie pilnuje.
:::

? Który biały pionek trzyma pionka e5? Dotknij go. {tap: d4}
! Tak: d4 to podstawa łańcucha. W niego będziemy uderzać.

## s05-hit {scene: "board", same: true, ply: 5, flip: true}

::: kids
Teraz uderz w d4 pionkiem. Pionki biją na ukos.
:::

? Na które pole ma pójść czarny pionek c, żeby zaatakować d4? Dotknij tego pola. {tap: c5}
! Tak: c5! To najważniejszy ruch w tej lekcji.

## s06-two {scene: "board", same: true, ply: 8, flip: true}

::: kids
Białe podparły d4 pionkiem c3, a czarne dołożyły skoczka na c6.
:::

? Ile czarnych bierek atakuje teraz d4?
- Jedna
- [x] Dwie
- Trzy
! Tak: pionek c5 i skoczek c6.

## s07-queen {scene: "board+roads", same: true, ply: 10, flip: true}

::: kids
Hetman wszedł na b6 i stanął za pionkiem c5. Gdy c5 zniknie, hetman też będzie patrzył na d4. A drugą drogą celuje już teraz.
:::

? W którego białego pionka hetman z b6 celuje już teraz? Dotknij go. {tap: b2}
! Tak: b2. Goniec c1 musi go pilnować i nie może spokojnie wyjść.

## s08-free {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Nxd4 8. Nxd4 Qxd4 9. Bb5+ Bd7 10. Bxd7+ Kxd7 11. Qxd4", ply: 13, flip: true}

::: kids
Pionki zbiły się na d4 i biały pionek stoi tam znowu. Skoczek c6 i hetman b6 atakują go razem. Wygląda na darmowego.
:::

? Kto pilnuje pionka d4?
- Nikt
- [x] Tylko skoczek f3
- Skoczek f3 i hetman d1
! Tak: hetmana d1 zasłania goniec d3. Ale uwaga, to pułapka!

## s09-trap {scene: "board", same: true, ply: 16, flip: true, solve: "Złap czarnego hetmana"}

::: kids
Czarne zbiły na d4 skoczkiem, a potem hetmanem. Na jeden ruch zamień się stronami i zagraj białymi. Goniec d3 zasłania hetmana: odsuń go tak, żeby czarne nie miały czasu uciec.
:::

## s10-uncover {scene: "board+roads", same: true, ply: 17, flip: true}

::: kids
Goniec dał szacha z b5 i odsłonił drogę d. Czarne muszą ratować króla, więc nie zdążą uratować drugiej bierki.
:::

? Którą czarną bierkę atakuje teraz hetman d1? Dotknij jej. {tap: d4}
! Tak: hetmana. Tak przegrywa się hetmana za pionka i skoczka.

## s11-first {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Bd7 8. Nc3 Nxd4 9. Nxd4 Qxd4", ply: 13, flip: true, solve: "Zabezpiecz króla"}

::: kids
Ta sama pozycja, znowu grasz czarnymi. Pułapka działa, bo goniec daje szacha z b5. Najpierw zamknij tę drogę do króla, potem bierz pionka.
:::

## s12-now {scene: "board+roads", same: true, ply: 18, flip: true}

::: kids
Czarne najpierw zagrały Bd7, a dopiero potem zbiły na d4. Ten sam pionek, ale teraz jest naprawdę wygrany.
:::

? Dlaczego Gb5 już nie łapie hetmana?
- [x] Goniec d7 zasłania króla
- Goniec nie może iść na b5
- Hetman stoi na b6
! Tak: nie ma szacha, więc hetman zdąży uciec albo zbić.

## s13-knight {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Be2 cxd4 7. cxd4 Nge7 8. O-O Nf5 9. Nc3 Nfxd4 10. Nxd4 Qxd4 11. Qxd4 Nxd4", ply: 13, flip: true}

::: kids
Inna droga: biały goniec stoi skromnie na e2. Teraz pora na skoczka z g8. On też chce atakować d4.
:::

? Na którym polu zbiłby go pionek e5? Dotknij tego pola. {tap: f6}
! Tak: f6. Dlatego we francuskiej skoczek idzie przez e7.

## s14-third {scene: "board", same: true, ply: 15, flip: true, solve: "Dołóż trzeciego napastnika na d4"}

::: kids
Skoczek stoi na e7, a białe zrobiły roszadę. Pionka d4 atakują skoczek c6 i hetman b6, a pilnują skoczek f3 i hetman d1: dwóch na dwóch.
:::

## s15-count {scene: "board+territory", same: true, ply: 16, flip: true, focus: "d4"}

::: kids
Drugi skoczek doszedł na f5. Policz jeszcze raz wszystkich, którzy celują w d4.
:::

? Ilu napastników i ilu obrońców ma d4?
- 2 napastników, 2 obrońców
- 3 napastników, 3 obrońców
- [x] 3 napastników, 2 obrońców
! Tak: napastników jest więcej, więc pionek spadnie.

## s16-won {scene: "board", same: true, ply: 22, flip: true}

::: kids
Białe nie obroniły pionka. Czarne zbiły na d4 skoczkiem z f5, potem hetmanem i drugim skoczkiem. Skoczki i hetmany się wymieniły.
:::

? Kto ma teraz więcej pionków?
- Białe
- [x] Czarne
- Tyle samo
! Tak: czarne mają siedem, białe sześć. A skoczek d4 atakuje jeszcze gońca e2.

## s17-exchange {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. exd5 exd5", ply: 5, flip: true, solve: "Odbij pionka"}

::: kids
Białe nie zawsze grają e5. Czasem od razu biją na d5. Odbij tak, żeby zamknięty goniec c8 się ucieszył.
:::

## s18-open {scene: "board+roads", same: true, ply: 6, flip: true}

::: kids
Pionek e6 odszedł na d5 i brama się otworzyła. Goniec c8 ma długą drogę aż do h3. Największy kłopot czarnych zniknął.
:::

## s19-pin {scene: "board+roads", pgn: "1. e4 e6 2. d4 d5 3. Nc3 Bb4", ply: 6, flip: true}

::: kids
Białe mogą też bronić e4 skoczkiem na c3. Czarne odpowiadają Bb4 i goniec patrzy na skoczka, a za nim na jeszcze kogoś.
:::

? Dlaczego skoczek c3 nie może się ruszyć?
- [x] Za nim stoi biały król
- Jest zablokowany pionkami
- Nie ma wolnych pól
! Tak: to związanie. Skoczek zasłania króla i musi zostać.

## s20-remember {scene: "board", pgn: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6", ply: 10, flip: true}

::: kids
Zapamiętaj: 1. Najpierw e6, potem d5. 2. Gdy białe zagrają e5, uderz c5. 3. Policz, kto atakuje i kto pilnuje d4. 4. Zanim weźmiesz d4, sprawdź szacha z b5. Teraz otwórz planszę „Łańcuchy pionków we francuskiej” i zagraj z komputerem.
:::
