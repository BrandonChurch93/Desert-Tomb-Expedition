# The Hall of Pillars and the Blade Bridge played by hand on the built page

King 1's builder, Dec 22, 2026 (Mountain Time). Branch `candidate/hall-bridge-hand-play-page`, on `candidate/door-hold-dust-doors-538ok @ bcca6897` (494ny). Two tools and this note; no line of `src`, `public`, `parts`, `world` or `config`.

Why: the hand-play table still read "In a browser: UNKNOWN" for the hall's fire and had no reading of either room played end to end on the built page. Hand-driven play here is the kit's meaning: the live step and interact paths, by the emulated Quest 3's left stick, trigger and squeeze. The scripted performer is not used.

## What the tools do

Both: built page, live play, rough (playable detail), emulated Quest 3 session (iwer; never a headset). At the camp the torch is taken from the crate with the left hand and lit at the map table's lamp by the left trigger. Then the test puts the walker at the room's entrance. From there nothing is set by the test.

- `node tools/pillars-hall-hand-play.mjs`: walker put at [0, −28.6]. Stick to the trough's stand, right trigger. Stick to each mirror's stand, right squeeze. Stick through the far door to the near ledge.
- `node tools/bridge-hand-play.mjs`: walker put at [0, −55.0]. Stick to the basin's point, right trigger. Stick to the chain's point, right squeeze. Stick to the layout's four waiting points, 0.4 m before each blade; at each the walker stands until the blade ahead is more than 1.10 m off the middle and still going out (read from the walk's state, where a player would watch the blade), then walks on to the far ledge and half a metre past its point.

## MEASURED (two runs of each, 12:17 to 1:02 AM)

Hall, 11 checks of 11 in each run:

| Step | Reading |
|---|---|
| Troughs | action `light_pillars_oil` from [−1.56, −29.58] |
| Fire's run, each half second | 0.08, 0.17, 0.25 … 0.92, 1.00 to two places at the 6.0 s reading; all the way round at the 6.5 s reading |
| Mirrors | `align_mirror`, `align_mirror`, `align_mirror`, `align_four_mirrors`; stands reached within 0.05 m |
| Beam on the seal | false, false, false, true |
| Far door's opening | 0.02 four ticks after the fourth turn; 1.00 after 184 ticks more |
| Walk out | 474 ticks from the aisle to [0.00, −54.96], area 5; the door's hold counted 0 ms |
| Flagged and drawn, unit pillars | 0 at every reading (20 meshes drawn dark, 23 at the end) |

Bridge, 9 checks of 9 in each run:

| Step | Reading |
|---|---|
| Basin | action `light_bridge_oil` from [−1.70, −55.19] |
| Gutter fire, each half second | 0.12, 0.25 … 0.87, 1.00 to two places at the 4.0 s reading; at the gutter's end, and the far bowls lit, at the 4.5 s reading |
| Chain | action `pull_bridge_chain` by the squeeze from [1.76, −55.40] |
| Bridge's swing, each half second | 0.08, 0.17 … 0.92, 1.00 to two places at the 6.0 s reading; in place at the 6.5 s reading |
| Crossing | waits of 44, 4, 2, 2 ticks (run 1) and 2, 2, 2, 2 ticks (run 2); set-backs 0 in both |
| Far ledge | walker at [0.00, −63.96], area 5, state `bridge_far_ledge` (run 2; run 1 stopped 0.04 m short of the point, state `bridge_crossing`, before the tool walked half a metre on) |
| Flagged and drawn, unit bridge | 0 at every reading (29 meshes drawn dark, 31 lit) |

Also MEASURED: the 25-state scan at preview detail, units pillars and bridge flagged and drawn 0 (rough and film were reports 71 and 74).

## Not shown by these tools

- The hall's fire flame by flame: the two flame meshes hold every flame as a copy, and the page gives no reading of each copy. Both meshes read drawn from the first half second. The flame-by-flame times are MEASURED only on the built unit (`fireRace.test.ts`).
- The door holds (`tools/door-hold-dust-doors.mjs` does).
- A blade's hit and the fall: not tried here.

## Side reading, not my area, no claim

Inside the stepped session the page's own wait for sections never returns (frames run only when the test steps), so both tools step and poll. The section `gallery_hall` was set off by the page and read not ready at the end of both hall runs (3,390 and 3,422 ticks); the bridge's section took 496 to 920 ticks. This is software drawing; `tools/vr-frame-yield-session.mjs` is the guard for it.

## UNKNOWN

Headset. Preview and film detail for these two walks. Desktop keys on the built page (the unit tests cover the keys).
