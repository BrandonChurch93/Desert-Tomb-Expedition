# Candidate: Hall of Pillars far door, refused download and hold cue (Ruling 538ml items 2 and 3)

Branch `candidate/hall-far-door-hold-494lg`, cut from the join head `join/candidate-494lg @ 16210299`. King 1.

## What the player sees at the far door (item 3)

Read from `src/scenes/blockoutCore.ts` on 494lg (MEASURED by reading; the cue was built under Ruling 538eu):

- Mirrors not lined up: a shut door. No cue. Nothing is waiting.
- Mirrors lined up and the next section (`bridge_keyroom`) ready: the leaves open over 3 seconds.
- Mirrors lined up and the next section NOT ready: the leaves stay shut and solid. After 0.3 s of waiting the
  floating words "Stone door grinding — stand clear" stand in front of the leaves (z -53.35, 1.55 m above the
  floor, drawn over the stone), sand dust falls from the lintel and the words shudder. They stay for as long as
  the wait lasts (the existing test holds them 90 s) and go at once when the section is ready. The wait is
  counted in `__DTE__.doorHoldStats()` under `door3_bridge_keyroom`.

The gap found: on 494lg the cue showed only while the player stood within 1.8 m of the leaves (z between -51.0
and -53.5). The last mirror stands at z -51.5 and answers from 3.5 m, so a player who lined it up from further
back (as far as z -48.0) saw the beam on the seal and a shut door with no cue. This candidate shows the cue
from z -48.0 (`PILLARS_FAR_DOOR_CUE_NEAR_Z`). The door's hold time now counts from there too.

Whether the words are readable from 5 m: UNKNOWN (not looked at; no picture opened).

## Refused download (item 2)

Before: a refused `bridge.glb` or `keyroom.glb` was caught inside each room ("the unit stays as built in
code"), the section then read ready, the door opened and the code-built shell showed. A refused download of the
section's code marked the section failed and was never tried again.

Now, in live play only (`mode=live`):

- The shared download of the two models and their maps (`loadBridgeKeyroom`) is tried again after 1, 2, 4, 8,
  16 and then every 30 seconds, without end. It does not fail, so neither room falls back to its code-built
  shell; the section stays not ready, both rooms stay hidden, the far door stays shut and its hold cue shows.
- The same rule holds for the section's code (the `bridge_keyroom` group as a whole).
- `__DTE__.deferredLoadStatus()` shows `failed: true` and `failedTries: n` on the group while it is failing,
  and `failed: false` once it has loaded.
- Capture, stills, film and unit tests set no rule: one try, as before.

## Files

- `src/core/sectionLoadRetry.ts` (new): the waits and the loop. Imports nothing.
- `src/core/sectionLoadRetry.test.ts` (new): 4 tests.
- `src/world/bridge_keyroom/loader.ts`: hook, 3 code lines (import, `BK_SECTION`, `loadSection(...)` around `loadAll`).
- `src/world/bridge_keyroom/refusedDownload.test.ts` (new): 2 tests.
- `src/scenes/blockoutCore.ts`: hook lines: import; `failedTries` on the status; `PILLARS_FAR_DOOR_CUE_NEAR_Z`
  and its use in `clampWalkerZForDoorHolds`; `sectionRetrySleep` and `sectionRetryRule`; one line in the
  constructor and one in `dispose`; a fourth argument on `triggerDeferredGroup`, passed `true` for
  `bridge_keyroom` only. Other sections are unchanged.
- `src/scenes/bridge-keyroom-refused-download.test.ts` (new): 2 tests.
- `tools/bridge-keyroom-refused.mjs` (new): the page check below.

## MEASURED

Checks on this branch (Dec 21, 3:16 PM MT), all MEASURED:

- By-folder tests (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform
  src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture`):
  91 files, 485 of 485 tests. The whole-repo run was not run (it stays off for me).
- `npx tsc --noEmit`: 0 errors.
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

Unit tests added (8):

- The waits are 1, 2, 4, 8, 16, 30, 30 … seconds; 200 refused tries in a row do not end the loop; it ends only
  when the scene is gone; with no rule set it is one try.
- `loadBridgeKeyroom()` with the models refused: with no rule it fails once; under the live rule it stays open
  through 9 refused tries with waits 1, 2, 4, 8, 16, 30, 30, 30, 30 s, and both rooms get the same open promise.
- Scene, live rule, `bridge.glb` then `keyroom.glb` refused (4 tries each): section not ready, `failed` true,
  more than 50 meshes of the two rooms built, 0 drawn, 0 flagged drawn; a walker running at the far door from 0.6 m
  is stopped before z -53.0 and the cue is up; the cue is up from z -48.2 and not from z -47.8; after the
  download goes through the section is ready, the cue is gone and the walker passes z -53.5.
- Scene, the section's code refused 6 times: `failedTries` 1 to 6, waits 1, 2, 4, 8, 16, 30 s, door 3 line
  held, then ready on the 7th.

Built page, `node tools/bridge-keyroom-refused.mjs` (rough tier, live mode, this machine's software drawing;
exit 0, "all checks hold"). The same numbers came out for `bridge.glb` and for `keyroom.glb` unless said:

| State | Section `bridge_keyroom` | Units bridge + keyroom | Far door |
| --- | --- | --- | --- |
| File refused, 4 askings | ready false, failed true, tries failed 4 | 86 meshes, 0 drawn, 0 flagged and drawn | walker ran at it from z -52.20, stands at z -52.80; hold counted 1,866.76 ms |
| File let through | ready true, failed false, 19.1 s (bridge.glb) and 18.4 s (keyroom.glb) after | 80 meshes, 53 drawn | not walked in the page (unit test only) |

- Seconds between the page's askings for the refused file: 1.1, 2.1, 4.0 (`bridge.glb`); 1.1, 2.0, 4.0
  (`keyroom.glb`).
- The 18 to 19 s after the file was let through include the rest of the 8 s wait that was running; on
  localhost, not on a slow link.
- In the loaded state 494lg itself draws 14 flagged meshes in these two rooms (bridge ledges x2, bridge shaft
  x2, key in hand x2, gear pair x2, wall torches x6). They are not from this candidate; the two bridge rows are
  what my queued 494lo clears.
- In an emulated headset session the same load took over 120 s to turn ready on this machine (one mesh a frame
  is compiled in a session). So the tool lets the file through on the desktop page. On a real headset: UNKNOWN.

## Not done, and known limits

- The unit test of the scene has no page, so the rooms' model download is put in by the test (the same
  `loadSection` call, with a refused download). The real wiring is checked by the page tool only.
- A failed try does not release the maps it had already read (existing behaviour of `loadAll`); each further
  try reads them again from the browser's store. Not measured.
- Each room's smaller made parts (planks, chains, cobwebs and so on) keep their own handling: a refused one
  leaves that part as its stand-in. Not in this ruling's wording; say if they should follow the same rule.
- `tools/bridge-standin-rows.mjs --count-refused` (on my queued 494lo) reads the refused state after `failed`
  turns true; with this candidate it will read the hidden rooms (0 drawn). Its text needs one line changed when
  the two meet.
- The wait on a cold 10 Mbit/s link was not measured here; the judge is measuring it.
