# Key Room on the 98th: controllers, key or pry bar (follows the three-mode report)

Base `59252322`. Controllers, emulator iwer 2.9.2, walker placed at [0,-63.5] by the test. Rows MEASURED. Real Quest 3 UNKNOWN. No source edited.

|step|PASS or FAIL|measured (hand to bar / to key)|test|
|---|---|---|---|
|squeeze, both within 0.35 m|PASS|0.017/0.183 m: bar|none (run log)|
|same|PASS|0.045/0.138 m: bar|none|
|same|PASS|0.079/0.103 m: bar|none|
|same|PASS|0.097/0.085 m: key|none|
|same|PASS|0.132/0.051 m: key|none|
|same|PASS|0.177/0.017 m: key|none|
|squeeze opened after touch-jam|FAIL|bar dropped, again|`src/walk/hands-keyroom-538ro.test.ts:44` covers hands only|
|bar taken from floor, belted|PASS|words "Pick up your pry bar." at 3.5 s|none|

So controllers get the nearer one, as tracked hands do (`src/walk/live-step.ts:843`); the key is reached by moving the hand about 0.09 m toward the left hip. All other controller rows PASS again. Four audio 404s: Sound's. Not reached: sarcophagus lock.
