# Key Room on the 98th, three modes

Base `59252322`. H tracked hands, C controllers: emulator iwer 2.9.2, walker placed at [0,-63.5] by the test. D desktop: real key presses, walked from the camp. Rows MEASURED. Real Quest 3 UNKNOWN. No source edited.

|step|H/C/D|measured|test|
|---|---|---|---|
|key taken, slabs shut|PASS all|`take_key`|T1:455,:502|
|floor let-go, words, taken back|PASS all|"Pick up the key." 3.5/3.5/3.55 s|T1:549,T5:155|
|let-go at shut far slab|PASS all|H,C unreachable, rides again 8.0 s. D lands 0.38 m short, reachable|T2:144|
|ceiling set-back|PASS all|20.00/20.00/19.85-20.02 s; key to pedestal|T1:467|
|jam, margin|PASS all|15.80/19.12/16.68+ s|T1:480|
|hand opened after touch-jam|PASS/FAIL/-|H belts bar; C drops it|T4:44|
|Door 4 hold, through, back|PASS all|z -69.600|T3:100|
|Gallery let-go, taken back|PASS all|words 3.5/3.5/3.57 s|none|
|Q over shaft|-/-/PASS|rides again 7.93 s|T2:100|
|flagged stand-in rows drawn|PASS all|0|none|

T1 `src/walk/hand-play-areas456.test.ts`, T2 `src/walk/out-of-reach.test.ts`, T3 `src/core/door4-hold-position.test.ts`, T4 `src/walk/hands-keyroom-538ro.test.ts`, T5 `src/world/keyroom/droppedKeyFirst.test.ts`. Vitest: 9 files, 98 of 98.

## Key or pry bar

H and C: the nearer one (`src/walk/live-step.ts:803`, `:843`). H: bar/key 0.085/0.094 m gives bar; 0.103/0.076 gives key. So bar 0.09 beats key 0.13. Yes, reachable: the key rides 0.18 m toward the left hip. C: same code (`src/walk/session-input.ts:472`); squeeze 0.02 m from the satchel gave key; six-point probe running. D: E takes neither (`:811`); K takes the key (`:1630`).

Findings. C: squeeze opened after the jam drops the bar (`session-input.ts:616`, hands only). D: Q within 1.8 m of the iron holder stands the torch; key stays (`live-step.ts:1492`).

Not reached: sarcophagus lock. Scorpion files held by the test. Four audio 404s: Sound's.
