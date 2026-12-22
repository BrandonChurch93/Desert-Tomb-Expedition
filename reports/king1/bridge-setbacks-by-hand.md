# Blade Bridge: the set-backs by hand on the built page, and a blade that passed through a standing walker

King 1 builder, Tue Dec 22, 2026. Every figure below is MEASURED by me unless it says STATED or UNKNOWN. No picture was saved or opened.

## Why

`tools/bridge-hand-play.mjs` crosses the bridge with no set-back; its note said "A blade's hit and the fall: not tried here." This is that reading: each set-back the room has, taken on purpose, in live play on the built page, playable detail (rough), the emulated Quest 3 session. After the walker is put on the near ledge every step is the left stick and every press the right controller.

## What was found

A blade swung through a walker who stood still in its line. The blade was asked about only inside `moveTo` (`src/walk/live-step.ts`), which runs on a tick with a stride. A walker who walked into a blade's line while the blade was out, and then let the stick go, was never set back however often the blade came through.

- Without the change, built walk, no page: a walker standing at [0, -3.5, -57.4] (blade 1's line), bridge in place, 1,200 ticks (20 s; the blade crossed the middle about 8 times): 0 set-backs.
- The kit: `kit/02-SUBJECT.md` line 292, "The blade bridge (area 5) | A blade, or a fall from the bridge | The near ledge, at the start of the bridge: [0, -3.5, -55.0]"; `config/showcase.json`, `walk.note`: the body's shape "is what a dart, a blade, a creature's strike or a falling piece touches".

## The change

`src/walk/live-step.ts`: on a live tick with no stride, a walker over the shaft is asked about the blades at the place he stands (the same `hitBridgeBlade` the stride uses, same body width and height) and is set back as `sb_bridge_blade`. Not in the escape, where no blade strikes (`kit/02-SUBJECT.md` line 325). The layout's waiting points, 0.4 m before each blade, are outside a blade's reach (0.24 m) as before. Nothing else changes: no number, no file under `world/`, `sound/`, `parts/` or `public/`.

Test: `src/walk/blade-standing.test.ts` (4): standing in blade 1's line; standing at the waiting point; standing between blades and on both ledges; the escape. Without the change 2 of 4 fail; with it 4 of 4 hold.

## On the built page, by hand: `tools/bridge-setback-hand-play.mjs`

With the change, one run, 10 checks of 10 hold:

| Check | Reading |
| --- | --- |
| Torch | taken with the left hand at the crate; lit at the lamp by the left trigger |
| Near ledge | dark, bridge swung away, 29 meshes of the room drawn, set-backs 0 |
| Basin | lit by the right trigger; after 4.5 s gutter fire 1.00, far bowls lit |
| Fall, no bridge | stick held on from [0, -55.00] for 46 ticks: `sb_bridge_fall`; walker at [0.00, -3.50, -55.00], state `bridge_near_ledge`; basin and far bowls stay lit; torch lit in the hand |
| Chain | pulled by the right squeeze; after 6.5 s swing 1.00 |
| Blade, walking in | from the waiting point with blade 1 coming in at 1.64 m off the middle, stick held on 11 ticks: `sb_bridge_blade`; walker at [0.00, -3.50, -55.00]; bridge stays in place (swing 1.00), chain pulled, basin, gutter fire and far bowls lit, torch lit in the hand |
| Blade, standing | walked 20 ticks into blade 1's line with the blade 3.11 m out, let the stick go, stood 65 ticks: `sb_bridge_blade` as the blade came within 0.95 m of the middle the first time; back at [0.00, -3.50, -55.00]; the same things stay |
| Fall, from the side | from [0.00, -56.45] on the span (deck 1.60 m wide), stick held toward the side 37 ticks: `sb_bridge_fall`; back at [0.00, -3.50, -55.00]; the same things stay |
| Flagged and drawn, unit bridge | 0 at every reading (31 meshes drawn at the end) |

Set-backs in the room: 4. Ticks stepped: 3,325.

Without the change, one run on `join/candidate-494op @ 8f38565e`: the first 7 checks held with the same readings (fall with no bridge after 46 ticks; blade, walking in, after 11 ticks). The run was stopped by its own time limit (1,500 s) while the walker stood in the blade's line, so that check printed nothing: on the page without the change, UNKNOWN. The built-walk reading above is the measure of it.

## Not shown

- The other three blades (the code path is the same; only blade 1 was stood under).
- The sounds and the flash of a set-back.
- The "re-hit" play note (a walker hit again walking straight back): not touched, by order.

## UNKNOWN

Headset. Preview and film detail. Desktop keys on the built page.
