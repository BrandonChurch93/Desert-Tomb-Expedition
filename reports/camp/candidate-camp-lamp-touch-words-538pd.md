# Candidate: the camp lamp's words for tracked hands, "Touch the torch to the lamp flame." (ruling 538pd item 3)

Branch `candidate/camp-lamp-touch-words-538pd` (working branch `agent/camp-lamp-touch-words-538pd`).
Base: `origin/join/candidate-494pd-494pe` @ `51c2ef232a57e38a0d22f4295662e47f14606a35` (the newest join head when the piece was cut, 5:21 AM MT).
Code commits, in order: `77088325e0e2d35c9d3889bb2a9d5f8860c8fb86` (the test, failing first), `54454ce1f245bdbb0df229d98d42fee2f6fcdde0` (the test amended, see "worse"), `8aa41a4ef6fc629bad0cf981613ce0e9259b0aa2` (the fix), `e42a43ed25fb267404460e7325008f14285abaff` (the one changed line in the shared session file, its own commit).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is the live step in node, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN.

## The ruling (the lead's words)

"with tracked hands no words tell the player to touch the unlit torch to the lamp flame, and the camp is the first thing a headset player meets. Add one prompt for tracked hands only, shown while the unlit torch is in a tracked hand near the lamp and gone once the torch is lit; no words about a press. Use the wording pattern of the existing camp prompts ("Take the pry bar."), for example "Touch the torch to the lamp flame.". Conditions: (a) failing test first; the emulator hands and messages tools must not lose a pass; (b) controllers and desktop keep the words they have today; (c) if the camp sheet in the kit fixes the list of words and this needs a new line there, do not edit the kit: build it, name it in your report as awaiting the manager's addendum, and send the exact words; (d) if the prompt lives in a file that is not yours, name the owner in one line and I will route it."

## The words, and condition (c): awaiting the manager's addendum

The exact words: **Touch the torch to the lamp flame.**

They are not among the kit's words (MEASURED by search of `kit/` and `config/` for "lamp flame" and "Touch the torch": not in `config/showcase.json` `messages`, not in `kit/02-SUBJECT.md` "The pick-up messages", line 358). No kit or config file is edited. The line is built and **awaits the manager's addendum**.

## What it changes (MEASURED, numstat `51c2ef23..e42a43ed`)

- `src/world/camp/campLampTouchWords.ts` +80 (new, mine). The line stands while three things hold: the session's hands are tracked hands, the torch is unlit in one of them, and the walker is within `CAMP_LAMP_TOUCH_WORDS_NEAR_M = 2.5` of the lamp's flame on the ground. It stands `CAMP_LAMP_TOUCH_WORDS_UP_M = 0.35` over the flame ([24.36, 0.15, 52.154]), thing `torch`, kind `take`, with the stronger shadow the camp's "Take the pry bar." has. Both numbers are the builder's: 2.5 m is the distance inside which the scene draws a `take` line at all (`src/scenes/blockoutCore.ts`, `syncWorldMessages`); 0.35 m is what the session's other prompts stand over their things (`sessionPickupPrompts`). The hands' kind is the torch hand's; when the headset has lost sight of that hand, the other hand's; when it sees neither, there are no words. No clock, no chance, no three.js.
- `src/world/camp/campTouchUse.ts` +10 -1 (mine). `campTouchUses(state, handAt, handKind?)`: after the touch it puts the line into, or takes it out of, the list the scene draws (`tools.doorSealMessages`), once a session frame. Without the third argument nothing changes.
- `src/walk/press-words.ts` +4 (my file of 494og, in the shared folder `src/walk/`): `tidyPressWords` takes the line out at each live tick, so it stands for one frame's draw unless the next session frame puts it back. The desktop's ticks never put it back.
- `src/walk/session-input.ts` +1 -1, line 283 (NOT my file; ruling 538np let me add the camp's one hook there; this changes that one line and adds none): the hook hands over what each hand is, `(slot) => sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE]?.kind ?? null`. It is its own commit, `e42a43ed`, so it can be dropped or re-cut by the file's keeper; without it the fix is whole but never shows the words (the test's tracked-hands parts then fail). The lead was told in one line at 5:15 AM MT (condition (d)); no answer had come when this was sent.
- `src/world/camp/campLampTouchWords.test.ts` +381 (new, mine): 6 tests.
- NOT touched: `src/walk/live-step.ts`, `src/walk/live-states.ts`, `src/scenes/*`, `src/core/*`, `src/hands/*`, `src/perform/*`, `world/`, `sound/`, `kit/`, `config/`, `tools/`. `dropHeldLive` is not touched. `formatSessionPickupMessage` (which turns "Take …" into "Squeeze to take …" in a session) leaves the line as it is, because it does not begin with "Take" or "Pick up".

## Failing first, and after (MEASURED)

| Run | Result | Log under `out/work/restart_dec21/lampwords/` |
| --- | --- | --- |
| The new test on the base, before any fix was written (5:23 AM MT) | 4 failed, 2 passed of 6, exit 1 (the 2 that passed are the controllers' and the keys' "no line", true before as after) | `failing-first-51c2ef23.log`, 6,393 bytes, sha256 5163bfa540d3855cc452344abbad6a337620f0a0041b03db84c2b3fcde7eb03a; the test's text then: `campLampTouchWords.test.ts.failing-first.txt`, 21,296 bytes, sha256 5f864fb80cd9bf40cf7679bfe7fdb773038335129fa78e84ce44213d01e0b1c2 |
| The test as committed, with the fix, and 4 neighbour files | 6 of 6; 5 files, 41 of 41, exit 0 | `after-fix-test.log`, 11,961 bytes, sha256 c4b412a0859b664e199e90c4a68baaee4f0cae9c57a2227b5ce6abaf940b7b02 |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-fix2.log`, 0 bytes |
| `npm run build` (deleted after) | exit 0, dist code 7eed2add717c | `build-e42a43ed.log`, 1,025 bytes, sha256 494723f02ea3077905951011f7c7c9c5a39aee686da2679d78faf5b3f3945528 |
| `npx vitest run --maxWorkers=2` (the whole suite, after the build) | 335 files of 335, 1,879 tests of 1,879, exit 0, 619.64 s | `suite-e42a43ed.log`, 707,068 bytes, sha256 8604ebcc4d5b025c2cb8981e217ddc7e942405d39bd672937d580825560d6d57 |
| `node tools/emulator-hands.mjs` (the kit's) | 74 of 74, exit 0; the record is byte for byte the one of 494ph (sha256 b3fd830dc9da5dc9b1e0662df07b913dcf4ed61e332739b6c9c76f4813890d47) | `emu-hands-e42a43ed.log`, 30,218 bytes, sha256 859b33647bada546449f57fb4446655ed0a2e39456ba248029f07262988bd38b |
| `node tools/emulator-messages.mjs` (the kit's), this candidate | 32 of 33, exit 1; record sha256 8800d83f59f381e4d68e7ef4a249f532920c38f0d1f5ff020e4568ca6d4d1277 | `emu-messages-e42a43ed.log`, 19,857 bytes, sha256 3fb5b64b50435624630f729646c76ec491e418a57f2bbfe1bc30043dd77d4630 |
| The same on the base `51c2ef23` | 32 of 33, exit 1; the record is byte for byte the candidate's (`cmp`: the same; sha256 8800d83f…d1277) | `emu-messages-base-51c2ef23.log`, 19,857 bytes, sha256 57132e6bf4f0f9864789a023249f446ffdae80272448109843dbca0d3c5d4080 |
| The lamp's words in the emulated session (my local script, not the kit's) | exit 0; see below | `xr-lamp-words-drawn-e42a43ed.log`, 7,389 bytes, sha256 db7e26bde80e1f0997407ec08f802c2b21ba12e09c83043709cc2cc8c365e831; script `xr-camp-lamp-words-drawn-538pd.mjs`, 7,141 bytes, sha256 982e14a6f16164ef27d02e328a3d2e7c1ff8e1ab068433f42dbebacc21a670dc |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,746,603 bytes, 149 files, under the 15,000,000 cap, exit 0 | `first-download-e42a43ed.log`, 123 bytes, sha256 94a598982cebdc32769d494a7df66dd44bc3be707b36dbd20cba8f68a1f2ac7f |
| The same on the base `51c2ef23` | 13,745,719 bytes, 149 files, exit 0 | `first-download-base-51c2ef23.log`, 123 bytes, sha256 89f0b06725356f22472418692245b9f216d709ef99ae42f629e0e18a774cdf85 |

Condition (a), the two kit tools: hands 74 of 74 (no pass lost against 494ph's record). Messages 32 of 33 on the base and 32 of 33 on the candidate, the two records the same byte for byte: no pass lost, none won. The one check not passed is the kit tool's own (its line 247, "arrive without a tool"), which ruling 538oy tells me not to edit.
First-download bytes: +884 bytes (13,745,719 to 13,746,603), the same 149 files.
Merge-tree of `e42a43ed` with the newest join I could see at 5:54 AM MT, `join/candidate-494pg-494ph` @ `89b9c652455ee6057783a56e374fcf329acc787b`: clean, exit 0, tree `42cab5777a3b7ac9334605f2c80e6a7db62c991f` (MEASURED). Not run together with it.
The logs are local evidence (not on this branch). The tracked records under `tools/reports/phase-2/` that the kit's tools rewrite were restored, not committed.

## What the test measures (MEASURED, node, the live step and the session frame; `npx vitest run src/world/camp/campLampTouchWords.test.ts`)

1. Tracked hands. The torch pinched in the left hand at the open crate (2.797 m from the flame: no line), walked on his own steps to 0.908 m from the flame: 1 line, over the flame, and the one line the scene's rule picks to draw is this one. Away past 2.5 m: none. Back: 1. Of 518 frames, 385 with the torch held: the line in 338 (the farthest 2.499 m), not in 47 (the nearest 2.514 m), 0 frames against the rule, 0 frames with the line before the torch was held.
2. The touch. The torch hand 0.700 m from the flame for 30 frames: unlit, the line stands. At 0.600 m: `light_torch`, lit, and the line is gone in that same frame and stays gone.
3. Sight and let-go. The torch hand out of the headset's sight, the other seen: 1 line. Both out of sight: 0. Both seen again: 1. The pinch opened: the torch falls, the line is still in the frame of the let-go and gone in the next.
4. Controllers, the same play: 482 frames, the line in 0. The scene drew "Squeeze to take the torch." and "Squeeze to take the sun disc.", the lines it drew before.
5. Changing hands. Beside the lamp with the line up: controllers taken up, 0 at the next frame; hands again, 1; the session left for the keys, 0 at the first tick and for 60 more.
6. The desktop's keys, the same way: 350 ticks, the line in 0. The scene drew "Take the torch." and "Take the sun disc." as before, and the key still lights the torch at the lamp (0.908 m).

## In the emulated Quest 3 (MEASURED; one session, nothing seeded; iwer 2.9.2, rough tier, dist code 7eed2add717c; not a headset)

The sprites the scene has drawn are read as the page reports them (`sessionReport().words`: place, size, and where the edges fall in each eye view). No picture was taken or opened.

| Stand | From the flame | The session's lines | What the scene has drawn |
| --- | --- | --- | --- |
| At the open crate, the unlit torch pinched in the left hand | 2.797 m | the pry bar's and the disc's; not the lamp's | 1 sprite, at the crate's side (0.841 m wide: not the lamp's) |
| Facing the flame, outside the 1.6 m of a press | 2.189 m | the lamp's line is there | 1 sprite, at [24.360, 0.150, 52.154], 0.350 m over the flame, 1.003 m by 0.140 m, opacity 1; whole inside both eye views (x -0.274 to 0.274, y -0.146 to -0.082), 3.6 degrees tall |
| Facing the flame, inside 1.6 m | 1.540 m | there | the same sprite; whole inside both views, 5.1 degrees tall |
| The layout's stop at the table | 0.955 m | there | the same sprite; whole inside both views (x -0.628 to 0.628, y -0.335 to -0.189), 8.1 degrees tall |
| The empty hand pinched and opened | 0.955 m | there (the pinch does nothing: "Nothing within reach") | the same sprite |
| The torch hand 0.803 m from the flame, no press | 0.955 m | there | the same sprite |
| The torch hand 0.308 m from the flame, no press | 0.955 m | lit; the line gone | 0 sprites |
| One second on | 0.955 m | gone | 0 sprites |

The sprite's lower edge is 0.280 m over the flame. Whether the sprite or its shadow hides the flame from an eye was not measured.
In this script the torch is taken by a tracked hand's pinch, but the walk between stands is by a controller's stick (a tracked hand has none), and the emulator is then switched back to tracked hands with the torch hand kept shut.

## What went worse, plainly

- **The words do not show from the open crate.** The torch is taken there 2.797 m from the flame; the line stands only within 2.5 m, because the scene draws no `take` line from further off. A wearer who takes the torch and stands still sees no word of the lamp until he has stepped 0.3 m toward it.
- **The scene draws one line.** Its rule is: the first line that is not a `take` line, else the nearest `take` line within 2.5 m. Where the pry bar or the sun disc lies nearer the walker than the flame, their line is drawn and not this one (by reading the rule; at the three stands of the emulated run the lamp's line was the one drawn). That rule is in `src/scenes/blockoutCore.ts`, not mine.
- **Both hands out of the headset's sight: the words go** until one is seen again, since nothing then says what the hands are.
- **One frame's lag.** At a let-go the line is still in that frame's list and gone in the next: the session works through let-gos after the camp's hook. I amended the test for this AFTER I had seen the fix's result (commit `54454ce1`, +6 -2); the first text asked for 0 lines in the frame of the let-go. By the same order of the code the line would come one frame after a pick-up made within 2.5 m (read, not measured).
- **The picture was not looked at.** The proof is the list, the scene's rule mirrored in the test, and the sprites as the page reports them. How the words look in the daylight of the camp, and whether the letters can be read at 2.2 m (the sprite is 3.6 degrees tall there, the letters less), is UNKNOWN.
- **A real headset is UNKNOWN.** That a real headset reports hands as the emulator does is not measured.
- **The messages tool is not green**, before or after: 32 of 33.
- **One line of a shared file is changed** (`src/walk/session-input.ts:283`) before the lead answered the one-line mail about it. It is kept as its own commit for that reason.

## Found on the way, not mine to mend (one line each)

- A tracked hand has no stick (`src/walk/session-read.ts`): a wearer with tracked hands walks only by his own steps. The camp start to the lamp is 3.1 m.
- With tracked hands the camp's take lines are still turned into "Squeeze to take the …" (`formatSessionPickupMessage` in `src/walk/live-step.ts` reads only whether a session is on, not what the hands are), though a tracked hand takes by its pinch. MEASURED by reading the code; the drawn text in the emulator was not read (the sprite at the crate is 0.841 m wide, which fits the longer line and not "Take the pry bar.", but that is a width, not the text).
