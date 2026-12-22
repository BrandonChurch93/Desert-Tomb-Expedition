# Candidate: the camp map leaves the hand only when the player lets it go (Ruling 538oc item 2, the silent map drop)

Branch `candidate/camp-map-keeps-hand-538oc` (working branch `agent/camp-map-keeps-hand-538oc`).
Base: `origin/join/candidate-494nz-494of-494mu @ d60b3d03d4a1b52812b7f93e4e3977c0bc941653` (the newest join when it
was cut). It does not hold the lamp-reach candidate (`candidate/camp-lamp-reach-538oc @ 75fc440a`, the Judge's 494og, queued to the Joiner);
the two touch no file in common.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The fault (MEASURED, failing first)

A fresh walk on the desktop keys: the map is taken at the table first (into the main hand), then the three tools at
the open crate. On the base:

`press 1: pickup (Picked up torch) -> map main_hand | press 2: pickup (Picked up disc) -> map ground; torch other_hand, prybar camp_crate, disc main_hand`

The map lay on the floor 0.75 m ahead one tick after the second press: no let-go was pressed, nothing told the
player (kit/09 item 11 gives the map no message, so it cannot be told either). `carryCampMap` put it down whenever a
tool came into the map's hand with the other hand full. The new test on the old code: 2 failed, exit 1
(`mapkeep-before.log`, 3,538 bytes, sha256 3197436148dd77816baecf8422135c3acb4ed2612268345cc4431d931cdfaa8c).

## The change

Own files only; no hook line outside them, `src/walk/live-step.ts` and `dropHeldLive` not touched.

- `src/world/camp/campMap.ts` +14 -4, in `carryCampMap` (run once a tick by the live step): when a tool has come
  into the map's hand and the other hand holds a tool too, the tool that came goes to ride (belt, satchel:
  `holsterTool`) if it can and the map keeps its hand; else the other hand's tool goes to ride and the map takes that
  hand. Only two things that cannot ride put the map down. The other hand empty: the map goes there, as before.
- `src/world/camp/campMapKeepsHand.test.ts` +119 (new): one hand-driven test (a fresh walk, the live step's own
  press and let-go on the desktop keys, nothing set by hand) and one of the rule alone, said so in its title.
- `src/world/camp/campMap.test.ts` +5 -3 (mine): the rule test that asserted the old "or to the floor" now asserts
  the pry bar on the belt and the map in its hand.

A tool that rides counts as with the walker everywhere the desktop asks (the crate lever, the door seal, the tools'
reminders), as it did when the hands were full of tools before this change.

## After (MEASURED)

`press 1: pickup (Picked up torch) -> map main_hand; torch other_hand | press 2: pickup (Picked up disc) -> map main_hand; disc rides_at | press 3: pickup (Picked up prybar) -> map main_hand; prybar rides_at, disc rides_at`

`camp_tools_taken` is reached; with the map still in the hand the press at the reading place lights the torch
(`light_torch`); carried out to (27.440, 56.931) the map is still in the hand; the let-go key answers
`drop (Dropped map)`, the map lies 0.750 m from him and the torch is still held; no message names the map.

| Gate | Result | Log under `out/work/restart_dec21/recut/` |
| --- | --- | --- |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-mapkeep.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the new test and `campMap.test.ts` | 2 files, 13 tests, all passed, exit 0 | `mapkeep-after.log`, 5,459 bytes, sha256 3b3aae7b1e5e295abd112e76ed99fbd84f260e633489d924beca47b7d7dd29c9 |
| `npm run build` (deleted after) | exit 0 | `build-mapkeep.log`, 1,032 bytes, sha256 8840aa9b55380d638bcc8bbfa2359773eb14bcf9025bb2376542c89865612bc8 |
| `npx vitest run --maxWorkers=2` (the whole suite) | 316 files, 1,780 tests, all passed, exit 0, 604.65 s | `full-2workers-mapkeep.log`, 683,477 bytes, sha256 336c21b988ad85035620cd18f09d749e5daf7c75d385ef8bcda649f7ade63a27 |

The logs are local evidence (not on this branch).

## Known limits, plainly

- The torch and the mask cannot ride. With the lit torch in one hand, the map in the other and the mask lifted at
  the sarcophagus, the map is still put down with no let-go (MEASURED at the rule's level only; not walked there
  hand-driven). Both are needed to finish and the map is not.
- With the map and the torch in the hands, the desktop's K key away from the sarcophagus takes the tomb key into a
  hand and the next tick sends it back to the satchel; beside the locked sarcophagus the same press unlocks it at
  once. Read in the code (`toggleSatchelKeyLive`), not run.
- A headset: a hand that holds the map has its grip closed, and a second take with that hand needs a release
  first, which lets the map go at the hand (`dropHeldLive`, not touched). So this path was not reachable by a
  hand before and is not changed. The emulator was not run on this branch. A real headset: UNKNOWN.
- For one tick after the press the tool and the map are both in the same hand in the state; the settle is at the
  next tick (60 a second), in `carryCampMap`, to keep `live-step.ts` untouched.
