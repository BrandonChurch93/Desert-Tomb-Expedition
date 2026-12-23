# Job 494tn item 2: live rows for job 494tj under ruling 538sf (three ways)

Written by the second Key Room helper (king2), Wed Dec 23 2026, Mountain Time. New files only; nothing of the game is
edited; no shared file; no file of Key Room's candidate. The software headset (iwer) is not a real Quest 3; real
Quest 3: UNKNOWN.

Ruling 538sf, as given by the lead (STATED): after the jam the bar stays wedged in the gears; the pull is allowed only
once the slabs are fully up; M35 plays once at the pull and never at the jam; the trap stays off and the doors stay
open; a walker who leaves without the bar can come back through Door 4 and pull it.

## Files

- `pull_lib.mjs`: the shared reading (sound starts, the wedge, the words).
- `pull_rows.mjs`: the emulated session. `MODE=hand` (tracked hands: pinch, Dig Camp's shared arm swing) or
  `MODE=controller` (squeeze takes, trigger uses, left stick walks). `PART=A` or `PART=B`.
- `pull_rows_desktop.mjs`: desktop keys from the Dig Camp (W, Shift, mouse drag, E, K) sent by the browser driver.
  `PART=A` or `PART=B`.

They run from `out/work/keyroom_r52/` of a checked-out tree (they import `tools/lib/*.mjs`, `tools/arm-swing.mjs`,
`audio/packs.json`, `world/layout.json`): one browser at a time, memory read first.

## Rows (each way)

| row | what is done | PASS when (all read from the page by code) |
|---|---|---|
| 1 jam | the pry bar held to the gears (hand, controller); E at the gears (desktop) | `keyRoomGearsJammed` true and a jam action |
| 2 bar drawn wedged in the gears | read inside the lift and again once the slabs are up | the page's place for the pry bar is not a hand, not the belt, not the floor; and its own mesh is drawn within 1.0 m of the gears' point [-2.875, -2.1, -69], or a Key Room mesh row with pry, bar or wedge in its name came to be drawn |
| 3 no pull offered during the lift | the empty hand closed at the bar (then the trigger, controllers); E twice (desktop), while `keyRoomDoorDropProgress` is above 0 | the bar is still wedged; no text with "pull" or "free" was drawn from the jam to the top of the lift; no such message; M35 not started. NOT REACHED if the try fell after the lift |
| 4 pull (part A) | once `keyRoomDoorDropProgress` is 0: the empty right hand closed at the bar (then the trigger); E (desktop) | the bar was wedged before, and its place goes to a hand |
| 5 bar in the pulling hand | read 40 ticks (0.7 s desktop) after the pull | emulator: the place is `main_hand` (the right hand pulled); desktop: a hand |
| 6 M35 once | the page's own starts of a sound, counted over the whole run | exactly 1 start of M35, within 0.5 s of the pull, 0 before it (so 0 at the jam) |
| 7 doors still open, trap off | 10 s read each second (5 s in part B), then through Door 4 to the Gallery and back with the bar | slab drop stays 0, `keyRoomDoorsLockedOpen` true, `keyRoomTrapActive` false, the ceiling no lower, set-backs unchanged; the walker reaches area 7 and comes back to area 6 |
| 8a leave without the bar (part B) | after the lift, no pull: through Door 4 to [0, -71.0] | area 7; the bar still wedged; M35 not started |
| 8b come back (part B) | back through Door 4 to the jam's stand | area 6; the bar still wedged and drawn |
| 8c pull after coming back (part B) | as row 4 | as row 4; rows 5, 6, 7 follow |

## What is SET BY THE TEST (said in every log)

- Emulator ways: SEEDED. After the camp's tools are taken by hand the walker is put on the Bridge's far ledge
  [0, -63.5], before the Key Room. Desktop: nothing placed; walked from the camp.
- Sound: the four packs are 404 here (with Sound, ruling 538rn; not chased). The test answers the page's requests for
  them with a few seconds of SILENCE, so that the page decodes a pack and its own calls to start a sound can be
  counted. A started sound is named from `audio/packs.json` (M35: `pack_mechanisms` at 80.34 s). `SILENT_PACK=0`
  turns this off; row 6 then says NOT REACHED.

## Safety rule (kit lines 76 and 77), word for word

"never draw a grid, cells, numbered squares, rulers or lines across a picture or a render, and never open one that has them. Measure from `world/layout.json` and from the scene by code. Compare pictures side by side, unmarked."

No picture is saved or opened by these tools.
