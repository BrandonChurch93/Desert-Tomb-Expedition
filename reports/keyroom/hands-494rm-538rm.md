# Key Room, tracked hands, 494rm (538ri item 4, 538rm)

Emulator iwer 2.9.2: real Quest 3 UNKNOWN. All MEASURED. Walked with Dig Camp's `tools/arm-swing.mjs` (uncommitted copy).

Run: on 9d02175f, steps 1 to 5 with the body turn and the thumb turn; on the re-cut 04736912, the jam twice: by empty pinch, and by the held bar's touch.

On 9d02175f:
- Catches gone: after the hands stop the walker moves 0.011 m (was 0.43 m); body turn in the Key Room, 90 degrees in 1.0 s and in 0.5 s, out and back: 0.000 m (was 1.439 m).
- Thumb-to-middle turn works: 45 degrees each 0.4 s.
- Steps 1 to 5 work: torches ticks 2371 and 2835, key 3073, set-back 20.1 s after the key.

On 04736912 (`src/walk/` differs from 9d02175f in the torch and mask let-go only: no turn code):
- Row 11, pinch jam (tick 2122): hand opened, `holster`, bar on the belt, no pry-bar line. Cured.
- Gear touch: the held bar jams, no pinch (tick 2108). Hand opened 0.93 m from the belt: `drop`, bar on the ground, "Pinch to pick up your pry bar." showing into area 7. Remains.
- New, stated only: before the pinch jam, bar on the belt, "Pinch to pick up the pry bar." at [-2.85, -1.77, -68.70] replaces "Jam gears with pry bar" (`src/walk/live-step.ts:1834-1841`, `src/walk/press-words.ts:170-185`).
- Area 7 both times, set-backs 0.

Dig Camp's four-case turn check: stopped after 24 minutes. Proof: `agent/keyroom-play-proofs-r34`. No source edited.
