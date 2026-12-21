# Candidate: a blocked press shows words (ruling 538mg, item 3)

Base: the crates candidate `candidate/camp-crates-538ma` @ `7d846bcfe8e6832adeeeccec39dceee880e88255` (= `join/candidate-494kc` @ `d4721a34` + the map `dd33ea15` + the crates; the judge ruled both IN at 1:15 PM, queued as 494kv and 494lb, STATED by the judge). "Candidate on 494kc" is read as this: the crate without the pry bar is one of the three presses the ruling names, and it exists only from `7d846bcf` on. This candidate is one commit on that base.
Each claim is marked MEASURED (by me, on this base), STATED (by someone else) or UNKNOWN.

## What is asked

- Ruling 538mg, item 3: "a blocked press must show words. Desktop keys: use the answer that src/main.ts line 279 drops, for every blocked press (door, gears, crate without the pry bar). Headset hands: find by code whether the answer recorded at src/walk/session-input.ts line 260 is ever shown, and show it if not."
- `kit/02-SUBJECT.md`, The pick-up messages, line 358: "These messages are the only words in the world that are not carved, painted or written on a thing". So no new words: only the kit's lines in `config/showcase.json`, `messages`.

## What was missing on the base (all MEASURED by reading the code)

- Desktop keys: `src/main.ts` line 279 calls `engine.interactBlockout()` and drops what it returns. Nothing reads the answer.
- Headset hands: `src/walk/session-input.ts` line 259 calls `interactLive`, line 260 pushes the answer to `out.actions`. `src/core/engine.ts` line 998 copies it to `sessionActions`, which is read in one place only, line 1315, the session's written record. It is never shown to the walker.
- Of the six blocked answers (`door_blocked`, `treasury_chest_blocked`, `jam_gears_blocked`, `strike_scorpion_blocked`, `unlock_sarcophagus_blocked` in `src/walk/live-step.ts`; `camp_crate_blocked` in `src/world/camp/campCrates.ts`) only the tomb door showed anything: `evaluateDoorSealGate` puts the gate's words in `tools.doorSealMessages`. The other five showed nothing on keys or hands.

## What this candidate adds

- One path for keys and hands. `interactLive` now passes every answer through `showBlockedPressWords`. The desktop (`engine.interactBlockout`), the headset (`stepSessionFrame`) and the capture interface all press through `interactLive`, so `src/main.ts`, `src/walk/session-input.ts` and `src/core/engine.ts` are not touched.
- An answer whose action ends in `_blocked` and whose detail reads `Missing: <things>` puts the kit's line for each missing thing in `tools.doorSealMessages`, the list both the desktop and the headset already draw (`engine.ts` line 703; `blockoutCore.ts`, `syncWorldMessages`). The line:
  - thing never taken, walker in the camp (layout area 1): its `take` line, "Take the pry bar."
  - thing never taken, walker elsewhere: its `leftBehind` line, "Your pry bar is still at the camp."
  - otherwise its `dropped` line, "Pick up your pry bar.", "Pick up the key."
  - the walker has the thing, or the kit has no line: nothing.
- Where: floating in the world at the reading distance (1.5 m, `messages.readDistanceM`) from the walker on the floor plan, the way he faces on keys, toward the pressing hand on a headset; height eye + 0.08 m, a second line 0.2 m higher (the height rule of `computeMessageWorldPosition` in `src/hands/tools.ts`). Never fixed to the screen. Stronger shadow in areas 1 and 2 (open sky).
- Clear of walls: the words are drawn with a depth test (`createFloatingWordSprite`, `depthTest: true`), so inside a wall nobody would read them. Where a standing solid of `world/layout.json` is met on the way out, the words stop 0.3 m short of it, and never come nearer than 0.6 m.
- When they go: on the first live tick on which the walker has the thing, or is more than 3.0 m on the floor plan from the words. A second blocked press replaces the earlier press words; it does not pile them up.
- The tomb door is left as it is. `door_blocked` is skipped (the gate has already placed its words), and the tidy never removes an entry within 4.5 m of the seal at (0, 1.1) (the seal's 3.0 m reach plus the reading distance). Entries of kind `take` (the "Escape route settling" line) are never touched.

## Files

- `src/walk/press-words.ts` (new, 185 lines): `missingThingsOf`, `missingThingLine`, `showMissingThingWords`, `showBlockedPressWords`, `tidyPressWords`, `clearReadDistanceM`, `pointInLayoutSolid`; numbers `PRESS_WORDS_LEAVE_M` 3.0, `PRESS_WORDS_CLEAR_M` 0.3, `PRESS_WORDS_LEAST_M` 0.6.
- `src/walk/press-words.test.ts` (new, 340 lines, 9 tests).
- `reports/camp/candidate-press-words-538mg.md` (this note).

## Hook lines outside my own files (ruling 538ma: listed one by one)

All in `src/walk/live-step.ts`, 13 lines added, none removed or changed:

1. Line 8: `import { showBlockedPressWords, tidyPressWords } from './press-words';`
2. Line 142, first statement of the tick loop in `stepLiveTicks`: `tidyPressWords(s); // words of a blocked press go when the walker has the thing or has left the place`
3. Lines 199 to 209, between the signature of `interactLive` and its old body: `interactLive` returns `showBlockedPressWords(sim.state, n.eyeHeightM, pressLive(sim, n, by, opts), by)`, and the old body, word for word, is now the private `pressLive` with the same four parameters (11 lines: the return type line, one comment, the return, the closing brace, a blank line, one doc comment, and the five lines of the `pressLive` signature).

No line of `src/main.ts`, `src/walk/session-input.ts`, `src/core/engine.ts`, `src/scenes/*`, `src/hands/*` is changed.

## Agreed with the two builders who share the file

- King 3's builder (1:20 PM, STATED by it): "You own the shared message path; I write none and need no call from you." Its mirrors candidate changes line 6, a constant near line 139, the area 4 block of `interactLive` and the "E: Turn mirror" prompt. My three hooks are at lines 8, 142 and 199 to 209: none inside those.
- King 7's builder (1:21 PM, STATED by it): its private `syncDoorSealWords` runs once per live tick right after `stepOneTick`, replaces the whole list while the seal is shut and the walker is within 3.0 m of (0, 1.1), filters kinds `leftBehind` and `dropped_far_once` on the one leaving tick, and otherwise does not read or write the list. My words are never placed by a press within that reach (no blocked press but the door's own exists there), and my tidy leaves the door's zone alone. My hook is at the top of the tick loop, its hook after `stepOneTick`: different lines.

## Tests (MEASURED)

`npx vitest run src/walk/press-words.test.ts`: 9 tests, exit 0. What they show:

- Desktop keys, hand-driven from a fresh walk: 317 live ticks from the start to the stack of crates, stands (20.478, 50.606), 0.895 m from the top crate, press answers `camp_crate_blocked`; "Take the pry bar." at (19.712, 0.530, 51.895), 1.500 m ahead, 0.83 m over the top of the stack (stack top y −0.300). The words stay through 5 s standing and a turn on the spot; walking away they went at 3.022 m (limit 3.0 m); a second press does not pile them; with the pry bar they go on the next tick, and the same press then answers `pry_camp_crate` and shows nothing.
- Headset hands, through `stepSessionFrame` with a controller's trigger and the hand on the top crate's lid (0.895 m from the head on the plan): the session lists `use > camp_crate_blocked (Missing: prybar)` as before, and "Take the pry bar." floats toward the hand at 1.500 m.
- Gears: `jam_gears_blocked`, "Pick up your pry bar." (pry bar let go earlier), 1.500 m ahead; still there 2.0 m from the words, gone at 3.2 m.
- Treasury chest: `treasury_chest_blocked`, "Your pry bar is still at the camp."; facing the room's back wall the words stand 1.400 m out, 0.3 m short of the wall, not inside it.
- Scorpion: `strike_scorpion_blocked`, "Pick up your pry bar.". Sarcophagus: `unlock_sarcophagus_blocked`, "Pick up the key."; gone on the next tick once the key is with him.
- Tomb door: `door_blocked (Missing: torch, prybar, disc)` shows the gate's own three lines, the same as `evaluateDoorSealGate` gives alone; a tick at the seal and a tidy with the walker far off leave all three.

Gates: see the end of this note.

## What went worse, plainly

- No picture, no browser, no headset. Everything above is state read by code. Whether the words read well in the camp's daylight or against the crates is UNKNOWN. Real Quest 3: UNKNOWN.
- Only the camp crate is reached by a walk from the start. For the gears, chest, scorpion and sarcophagus the test puts the walker in the room and only the press goes through the live path. That the door press of row 2 of the ruling shows words by hand-driven play rests on King 7's door work, not on this candidate.
- The renderer draws ONE message at a time (`syncWorldMessages`: the first that is not a `take` prompt). So of the three lines of a door press only the first is drawn, and a press word hides the camp's `take` prompts until it goes. If the tools' own list already holds a dropped or left-behind line, that one is drawn and mine waits behind it. I did not change the renderer.
- The words are placed the way the walker faces, not "in the direction of the thing" as the kit says of the door's words (`messages.note`). Toward a thing that lies behind him he would not see them at the press. Builder's choice; the lead may rule otherwise.
- The `take` line is stored with kind `leftBehind`, because the renderer holds back kind `take` behind its own 2.5 m and crate-ready rules. The kind is a drawing class here, not the kit's meaning.
- "Pick up the key." is the only line the kit has for the key. A walker at the sarcophagus who never took the key reads it although the key stands on its pedestal a room away.
- The wall check knows only the standing solids of `world/layout.json` (boxes and drums, turned; tilt ignored; moving solids such as door slabs left out). Drawn models that are not in the layout (the gear train, a chest's lid, the crates) are not known to it: the words can still stand inside or behind one. Nearer than 0.6 m to a wall the words are inside it.
- 3.0 m, 0.3 m, 0.6 m and the stronger shadow in areas 1 and 2 are the builder's numbers.
- The base is `7d846bcf`, not the merge of record `join/candidate-494ki` @ `2297b8ff`. 494ki changes `src/walk/live-step.ts` (helpers at the top, a gallery block in `interactLive`) and `session-input.ts`. My hooks are pure insertions at three places away from those, but the join was not tried by me: UNKNOWN whether it merges without a hand.

## Gates (MEASURED, Dec 21, on this commit's tree)

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/walk/press-words.test.ts`: 9 tests, exit 0.
- `npx vitest run src`: 223 files, 1153 tests, all green, exit 0, 218 s (the base had 222 files and 1144 tests). No existing test was changed.
- Not run: the whole `npx vitest run` (barred), any browser, any render.
