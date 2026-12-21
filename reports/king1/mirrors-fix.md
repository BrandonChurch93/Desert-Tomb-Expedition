King 1's builder, Ruling 538ly item 4, first FAIL fixed on my branch: the hall's mirrors. 12:27 PM MT. All MEASURED.

Before (494kc @ d4721a34): one press near the far door, no mirror turned, opened the door; the layout's fourth mirror had no press.

Change, `src/walk/live-step.ts` only (press, lines 331-352; prompts, the area 4 block):
- One press turns one mirror: the nearest one not yet turned within 2.2 m of the walker, measured to the four mirror centres of `world/layout.json` area 4 (read from `src/world/pillars/spec.ts`).
- The beam and the far door come only with the fourth press. The far-door press point is gone.
- Prompt "E: Turn mirror" shows only when a press would work.
- Scripted route and performer untouched.

Proof: `src/walk/hand-play-areas456.test.ts` 24 of 24, `src/walk/live-expedition-actions.test.ts` 6 of 6; with six neighbouring test files, 102 of 102. `npx tsc --noEmit` clean. `node tools/gate.mjs --start` 14 PASS, 0 FAIL. New in the test: one hand-only walk from the hall's entry to the gallery door (troughs, four mirrors, door, basin, chain, bridge, key, gears).

Not checked: the drawn turn of each mirror and the drawn beam. No picture made.

Two notes for you:
- Mirrors turn with the troughs unlit. `STATE-TABLE.md` puts the troughs first. Left as is; say if it must be barred.
- Bridge: a walker who walks straight back 0.3 s after each blade hit was hit 12 times running. Longer waits cross.

Escape STATED: nobody draws or owns the fallen hall columns; it asks that `mechanisms.ts:553-640` stay untouched.

Next: Key Room wall torches (second FAIL).
