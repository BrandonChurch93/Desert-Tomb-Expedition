# Key Room rows on the 107th, three ways (after 494sr)

Base: 107th merge `ff100dbf` (MEASURED on origin; holds 494sr `f1506eae`, MEASURED by is-ancestor). H tracked hands, C controllers: emulator iwer 2.9.2, SEEDED, walker placed at [0,-63.5] by the test. D desktop: key presses sent by the browser driver, walked from the camp. Rows MEASURED. No source edited.

Result: every row passes in all three ways. H 18 of 18, C 18 of 18, D 16 of 16 and one measure.

|step|H/C/D|measured|
|-|-|-|
|key taken, slabs shut|PASS all|`take_key`|
|floor let-go, words, taken back|PASS all|"Pick up the key." 3.5/3.5/3.52 s|
|let-go at shut far slab|PASS all|H,C unreachable, rides again 8.0 s|
|ceiling set-back|PASS all|20.00/20.00/19.82-20.02 s|
|jam, margin|PASS all|15.80/19.12/16.72+ s|
|hand opened after touch-jam|PASS/PASS/-|C now belts the bar, as H|
|Door 4 hold, through, back|PASS all|z -69.600|
|Gallery let-go, taken back|PASS all|words 3.5/3.5/3.55 s|
|key or bar, both near|PASS all|H,C the nearer one|
|Q over shaft|-/-/measure|rides again 7.97 s|
|flagged stand-in rows drawn|PASS all|0|

Ruling 538ru row: on the 98th the controller squeeze opened after the touch-jam dropped the bar. Here, opened 0.93 m from the belt, it gives `holster` (Returned prybar to belt after jamming gears); no pick-up row arises, so C has 18 rows, not 19.

Vitest, same 9 files: 99 of 99 (98 before; 494sr adds one).

Not reached: real Quest 3 UNKNOWN. Scorpion files held by the test. Four audio 404s are Sound's.

Proofs: `agent/keyroom-play-proofs-r34 @ 76243e71453c2bcbb657cc7b5ffeb860acddb60d`, `r51/play18`, `play19`, `play20`, vitest log.
