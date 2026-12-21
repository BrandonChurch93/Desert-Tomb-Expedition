# Restart report, Dec 21: the key room

(a) `/root/king2_mpfb_figure_builder`, builder of the key room (area 6). Work tree intact, clean. Now on own branch `agent/keyroom-play-r34`, cut from `join/candidate-494kc` `d4721a34` (newest join head by commit date, MEASURED; that it is the merge of record is my reading, UNKNOWN). Disk: local pictures that can be made again deleted; 1282 MB free (MEASURED).

(b) Stand-ins: 0 (MEASURED, `parts/PARTS.json`: key room 17 built; whole file 146 built, 1 fallback, 0 stand-in). Key room and parts tests: 16 files, 48 tests pass (MEASURED).

(c) Mechanics not working in ordinary play: 1 (MEASURED by reading). The two wall torches cannot be lit: `light_keyroom_torches` stands only in the scripted route and the performer; `src/walk/live-step.ts` has no press for it. The room stays dark for a visitor. Take key, slabs, ceiling, set-back, jam gears, pry bar back, doors locked open: live code exists; proof held is one seeded test. Proof from a real walk from Dig Camp: none.

(d) Play-blocking defects: 0 known; UNKNOWN until job 1.

(e) Jobs:
1. Node proof: live walk from Dig Camp through the key room, keys only, no seeded state. 60 minutes.
2. Live lighting of the two wall torches, with test, gate green. Touches shared `src/walk/live-step.ts`. 45 minutes.
3. Fix what job 1 finds. 30 minutes.

Outside my area, by reading: ramp brazier, ramp wall torches, bridge far bowls and gallery torches also have no live press.
