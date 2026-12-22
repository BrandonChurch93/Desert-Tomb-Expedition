Report 85, King 1. Tue Dec 22 2026, 9:14 AM MT. Ruling 538qd items 2b to 2d.

Candidate `candidate/bridge-blade-swing-538qd` @ `d07e5e22b14b0b6be6bd3cbdf08d8217ec4824d5`: on 494pq (`4f057ad2`), 70th head `7071a925` merged in.

MEASURED
- All four blades, deck middle: in reach 48-49 ticks a pass, safe 85-86 (was 23-24, 111-112). Deck edge: in reach 141-142, safe 127-128 (was 24-25, 89-132).
- Pin test (2d), 3,601 ticks, four blades: across 0 m, along 0 m, height 0.208 m at most (tolerance 0.21).
- By folder with tools, dist built: 328/328 files, 1,783/1,783 tests. Walk 43 PASS, byte-same. Gate 14 PASS, 0 FAIL. tsc 0. First download 13,752,358 B. bridge-hand-play 9/9. bridge-setback-hand-play: 8 of 10 hold, both blade checks among them; my 45 min limit cut the run; last two UNKNOWN, re-run started.

Flags, for ruling
1. Line 579 reads a constant. I changed the constant (`mechanisms.ts` 142-143), which lines 444-447 also read. 579 untouched.
2. 18 tests re-timed, not 17: `hand-play-areas456.test.ts:824`, 0.4 to 0.5 s; `tries < 6` kept.
3. 538qa test (a): the set-back is settled one tick after the frame that hit. (a) now reads that frame: 0 clear, 12 cases. Same tick: 1 a pass, 0.041 m at most. Curing it needs `live-step.ts`.

Worse: in reach doubled at the middle; edge walker in reach 141 ticks on end; acting volume 0.09 m narrower each side than the made blade.

Real headset UNKNOWN. Free disk 2,205 MB. Changed lines: second mail to the Judge.
