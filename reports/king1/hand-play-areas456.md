# Hand-driven play: Hall of Pillars, Blade Bridge, Key Room and their escape leg

King 1's builder, Ruling 538ly item 4. Monday Dec 21, 2026, Mountain Time. Base: `origin/join/candidate-494kc @ d4721a34`, read through `agent/king1-restart`.

Every mark is MEASURED unless it says otherwise. Proof is the test `src/walk/hand-play-areas456.test.ts` (20 of 20) plus code reading. In the test the route's script only brings the walker to a room's door (`pillars_entry`, `pillars_mirrors_aligned`, `bridge_far_ledge`, `escape_keyroom_start`); from there every step, turn and press goes through the live tick (`stepLiveTicks`, `interactLive`, `dropHeldLive` in `src/walk/live-step.ts`), which is what the desktop keys and the headset hands call (`src/walk/session-input.ts:249-259`). One chained hand walk from the hall's entry to the gallery door is not yet in the test: it comes with the mirror fix.

What the test cannot show: anything drawn or heard. A row marked WORKS means the game state changes as the row says when a person's input drives it.

## Counts

- WORKS: 28
- FAILS: 3 (mirrors; key room wall torches; escape columns)
- NO PROOF: 7

## Area 4, Hall of Pillars (`STATE-TABLE.md` lines 124-146)

| Row | Mark | What was measured | File and line |
| --- | --- | --- | --- |
| `pillars_entry` to `pillars_lit`, oil troughs | WORKS | Prompt "E: Light oil trough"; press at [-1.6, -29.6] lights it; fire progress 1 after 6 s. Headset grip and trigger both light it. | `live-step.ts:326-329`, `simulation.ts:661`, `mechanisms.ts:495` |
| Mirrors, sunlight and sealed door: four mirrors turned | FAILS | One press near the far door with no mirror turned and the trough unlit sets all four and opens the door. At mirror 3's stand the press completes all four. Pressing twice at mirror 1 completes all four. The layout's fourth mirror at [2.0, -44.993] has no prompt and no press; the code's fourth point is the far door [0, -51.5]. | `live-step.ts:330-348`, prompts `:460-469`, `world/pillars/spec.ts:204-236` |
| Far door leaves stop the walker while shut | WORKS | Walker held at z -52.8. | `blockoutCore.ts:2924` |
| Far door opens after the beam; walk to the near ledge | WORKS | Door progress 1 after 3 s; walker reaches [0, -55], area 5. | `mechanisms.ts:500` |
| Treasury doorway (optional) | WORKS | Walker reaches x 5.6 at z -39.75, area 4a. | layout colliders |
| Fire race drawn at 6 s; mirror and door speeds (open point 14) | NO PROOF | State timing only; drawing not checked. | `blockoutCore.ts:2718-2731` |
| Set-backs: none | WORKS | No set-back in any hall run on the way in. | |
| Small scorpions scatter | NO PROOF | No code found that draws or moves them in areas 4, 5 or 6; only `src/world/treasury/` has small scorpions. | |

## Area 5, Blade Bridge (lines 178-209)

| Row | Mark | What was measured | File and line |
| --- | --- | --- | --- |
| `bridge_near_ledge`, bridge swung away | WORKS | A step off the ledge is `sb_bridge_fall`. | `live-step.ts:98-103` |
| Oil basin, gutter, far bowls | WORKS | Press at [-1.75, -55.2]: basin and far bowls lit in the same tick. | `live-step.ts:354-357`, `simulation.ts:707` |
| Gutter fire run of 4 s | NO PROOF | No state holds the run; bowls light at once. | `simulation.ts:707-710` |
| Pull chain, bridge level in 6 s | WORKS | Swing below 1 at 3 s, 1 at 6.1 s. | `live-step.ts:358-361`, `simulation.ts:711`, `mechanisms.ts:505` |
| `pull_bridge_chain_dark` (optional) | WORKS, with a catch | Works from x 2.2. From x 1.6 the same press lights the basin 3.35 m away instead, because the basin is tried first. | `live-step.ts:354-358` |
| Step on while the bridge still swings | WORKS | `sb_bridge_fall`. | `live-step.ts:98` |
| Blades swing out of step; timing a crossing | WORKS | 15 start times 0.3 s apart: some cross clean, some are hit. Earlier probe: walking, 27 of 45 clean; running, 3 of 45. | `mechanisms.ts:510`, `live-step.ts:86-92` |
| `sb_bridge_blade` | WORKS | Back at [0, -3.5, -55]; bridge level, chain pulled, fires lit, tools kept; cues U03 / U06. | `live-step.ts:90`, `simulation.ts:462-520` |
| `sb_bridge_fall` off the side | WORKS | Cue U05; bridge stays level. | `live-step.ts:98-103`, `simulation.ts:1105` |
| Tool let go over the shaft returns after 8 s | WORKS | `unreachable` at 7.9 s, on the belt at 8.1 s. | `live-step.ts:516`, `hands/tools.ts:565` |
| `bridge_far_ledge` to key room doorway | WORKS | Walker reaches z -66.4, area 6. | |
| Small scorpions scatter | NO PROOF | As area 4. | |

## Area 6, Key Room (lines 213-240)

| Row | Mark | What was measured | File and line |
| --- | --- | --- | --- |
| Take key: slabs drop, ceiling starts | WORKS | Press takes the key; state `keyroom_trap_active`; key rides; slabs shut in 1 s; walker held at z -66.2 and -69.8. Headset: a grip at the key takes it; a trigger does not; a grip 0.5 m off does not. | `live-step.ts:215-220`, `simulation.ts:723`, `mechanisms.ts:518`, `blockoutCore.ts:2927` |
| Jam gears with the pry bar | WORKS | State `keyroom_unlocked`; ceiling stops; slabs up after 3 s; pry bar back in the main hand. Headset grip works. | `live-step.ts:365-369`, `simulation.ts:730` |
| Jam with the pry bar left behind | WORKS | `jam_gears_blocked`; the bar is out of reach behind the slab, rides again by 9 s, then the jam works. | `simulation.ts:730-747` |
| `sb_keyroom_ceiling` | WORKS | Caught at 20.0 s; back at [0, -3.5, -65]; key on the pedestal, slabs up, ceiling 0, gears free, pry bar on the belt; cues U04 / U06; the trap can be sprung again. | `simulation.ts:398-402`, `:485`, `mechanisms.ts:637`, `hands/tools.ts:411-438` |
| Two wall torches can be lit; "lit wall torches stay lit" | FAILS | No hand path writes `keyRoomWallTorchesLit`. A press by the far-wall torch takes the key; a hand at the right-wall torch gives nothing. Only the scripted action and staged views write it. | `simulation.ts:721`, `engine.ts:1896, 1947, 2974`, `blockoutCore.ts:2794` |
| `enter_gallery`; way back to the bridge | WORKS | Walker reaches z -70.6 (area 7) and z -65 (area 5). | |
| Key message "Pick up the key." | NO PROOF | Not measured. | `hands/tools.ts:565` |
| Cues M26, M06, H07, H14 heard | NO PROOF | Sound not checked. | |
| Small scorpions scatter | NO PROOF | As area 4. | |

## Escape leg: key room, bridge, hall (lines 319-326, 336-337, 346-349)

| Row | Mark | What was measured | File and line |
| --- | --- | --- | --- |
| Keeping moving is never caught | WORKS | Far door of the key room to the ramp foot, running and walking: 0 set-backs, 0 piece hits. | `mechanisms.ts:553-640` |
| Key room doors locked open | WORKS | Both slabs at 0. | |
| Blades fall ahead of the walker | WORKS | All four fallen before the walker reaches them. | `mechanisms.ts:565` |
| Span breaks behind the walker | WORKS | 5 segments broken by the hall door. | `mechanisms.ts:574` |
| `sb_escape_keyroom` | WORKS | Stop for 18.6 s; back at [0, -3.5, -70]; doors open; sand reset; mask in hand. | `simulation.ts:188`, `:1131` |
| `sb_escape_bridge_sand` | WORKS | Stop on the far ledge 20.0 s; back at [0, -3.5, -65]. | `simulation.ts:189`, `:1136` |
| `sb_escape_bridge_fall`: stop, turn back, off the side | WORKS | Stop 2.6 s; cue U05; bridge whole, 4 blades hanging, mask in hand. | `live-step.ts:98-103`, `simulation.ts:432`, `:1141` |
| `sb_escape_pillars` | WORKS | Stop 19.4 s; back at [0, -3.5, -53]; column count 0. Going back onto the broken span gives the same set-back. | `simulation.ts:190`, `:1146`, `mechanisms.ts:658-667` |
| Columns fall beside a passable aisle | FAILS | `escapePillarsFallen` counts to 3 by walker z, but no drawing code reads it and no fallen column is solid. Walking through the spot of a fallen column logged 46 `fallingPieceHits` with no stop and no set-back. Owner under check by Escape. | `mechanisms.ts:602-607`, `:318`, `:667`, `simulation.ts:1242` |

## Side findings, outside the three areas

- Headset: everything riding on the body shares one grab point, so a hand at the satchel took the brush, not the key (`src/hands/tools.ts:472-478`).
- Gallery escape: a straight line from [-0.3, -96] to the key room door is held by "Sand cone on the gallery floor, 2" and caught; a person can steer round.
- `stateId` does not advance by walking in live play; only presses and set-backs move it. Its one reader outside the walk code is `src/core/engine.ts:3320`.

## Items 2, 3 and 5 of the ruling

- Item 2: on 494kc the chevron inlay source map, its RECIPE and `pipeline/kings/king1/` are absent (0 files each). Not brought over.
- Item 3: `src/world/gallery/bay1/contact.test.ts` 5 of 5 on 494kc. King 1's model passes his statue box toward the aisle by 0.098 m; 0.702 m of aisle is clear beside him.
- Item 5: deleted `.git/objects/pack/tmp_pack_rw60o1` (803 MB, left by a failed fetch) and `out/work/stills/` (3,066 MB, 1,625 git-ignored renders that can be made again). Free now: 2,536 MB.

## Changes since 12:24 PM (the rows above are as measured on 494kc alone)

| Row | Now | Where | Proof |
|---|---|---|---|
| Mirrors (area 4, FAILS) | WORKS on the candidate, not yet in the merge of record | `candidate/pillars-mirrors-hand-play-494kc @ 943b5e15` | MEASURED: `hand-play-areas456.test.ts`, troughs first, four presses, door 3 s after the fourth |
| Small scorpions, area 4 (NO PROOF) | Required by `STATE-TABLE.md` line 146. WORKS on the candidate | `candidate/pillars-bridge-small-scorpions-494kc @ e83862bb` | MEASURED: 4 hand-play tests, 15 unit tests |
| Small scorpions, area 5 (NO PROOF) | Required by `STATE-TABLE.md` line 209. WORKS on the candidate | same | same |
| Small scorpions, area 6 (NO PROOF) | Key Room's builder holds it (STATED by it, 12:29 PM) | | |
| Key Room wall torches (FAILS) | Key Room's builder: built on `agent/keyroom-play-r34 @ af240bdb` (STATED by it) | | not measured by me |
| Escape columns (FAILS) | Escape's builder, Ruling 538mb | | |
| Oil basin, gutter, far bowls (WORKS) | Confirmed: the hand press `light_bridge_oil` (`live-step.ts:380`) lights the basin and both far bowls in one tick (`simulation.ts:717-718` on 494kc + mirrors) | | MEASURED: test "lights the basin and the far bowls" |
| Gutter fire run of 4 s (NO PROOF) | WORKS on the candidate: the basin lights at the press, the far bowls 4 s later (`world/layout.json` line 3514) | `candidate/bridge-gutter-run-494kc @ a58a3f39` | MEASURED: timed tick by tick, 240 ticks within one tick |
| Far bowls by hand | The line: press `live-step.ts:380` -> `simulation.ts:717-719` (basin) -> `mechanisms.ts:519-526` (run; 524 lights the bowls), on the gutter candidate | same | MEASURED |
| Key message "Pick up the key." (NO PROOF) | WORKS, no game code changed | `candidate/key-message-hand-proof-494kc @ 9f7bf10f` | MEASURED: 5 hand tests (3 s above the key; once at 1.5 m past 4 m; gone when taken; none and back in the satchel after 8 s when out of reach) |
| Fire race drawn at 6 s (NO PROOF) | BUILT: each flame, sconce and trough light comes on as the fire reaches it, round the hall | `candidate/pillars-fire-race-drawn-494kc @ 5af2f3b0` | MEASURED on the built unit from a live press: left trough 0.07 s to 2.50 s, right trough 3.23 s to 5.70 s, progress 1 at 6.00 s. On the built page by hand (report 75): the walk's fire 0.08 each half second, round by the 6.5 s reading, both flame meshes drawn from 0.5 s; flame by flame on the page UNKNOWN (the page gives no reading per flame) |
| Mirror turn and beam as drawn; door speed (NO PROOF) | CHECKED by code and put right: each turned mirror faces the way that throws the drawn beam on; the beam is drawn leg by leg | `candidate/pillars-mirror-beam-drawn-494kc @ 220c8aa8` | MEASURED: turned mirrors were all at 45 degrees, 28.7, 20.0, 2.9 and 54.0 degrees off the bounce; now 0 level with the floor. Beam legs 1, 2, 3, 4 with the presses. Door leaves 1.4 m each in 3 s. The turn is one frame. In a browser: UNKNOWN |
| Bridge stand-in rows (judge, Ruling 538mh item 3) | Shaft and ledges: the row was wrong, not the room; rows now count what is drawn. Dust motes: a ruling is asked | `candidate/bridge-stand-in-rows-494kc @ 86add092` | MEASURED in the built page: shaft 6 meshes, 3 flagged, 0 flagged and drawn; ledges 3, 1, 0; dust motes 1 flagged and drawn with the fires lit |
| Dust motes, area 5 (Ruling 538mi item 5) | BUILT: one made card and a baked map; new row `bridge.dust-motes` | `candidate/bridge-dust-motes-538mi @ 6a68aa67` (gated in, 494mn, 4:22 PM) | MEASURED in the built page, rough, preview and film: fires out 1 mesh, 0 drawn, 0 flagged; fires lit 1 drawn, 0 flagged; not named in view from five eyes. With only the two mote files refused: fires lit 1 flagged and drawn (the card made in code stands) |
| Trough flames, area 4 (Ruling 538mj item 3) | BUILT the Blade Bridge way: both flame meshes carry the baked flame picture once it has loaded | `candidate/pillars-trough-flames-494kn @ b039f5ac` (494mk) | MEASURED in the built page, rough, preview and film: troughs out 6 meshes, 0 drawn, 0 flagged; lit 2 drawn, 0 flagged; row not named in view. With the picture refused: lit 2 flagged and drawn; kept so by Ruling 538mt (a lit trough always shows fire) |
| Sounds (NO PROOF) | Wait for the sound pass (lead, 12:30 PM) | | |
| Far door while the next rooms download (Ruling 538ml items 2, 3) | BUILT: a refused download of `bridge.glb` or `keyroom.glb` is not ready; the door stays shut, the hold cue shows from z -48.0, the download is asked for again at 1, 2, 4, 8, 16, 30, 30 s and on, without end | `candidate/hall-far-door-hold-494lg @ ea47447a`, merge code 494ma | MEASURED in the built page: refused reads ready false, failed true, 0 drawn; askings 1.1, 2.1, 4.0 s apart; let through, ready after 19.1 s. Real headset UNKNOWN |
| Trough reach (Ruling 538mm) | BUILT: the troughs light by distance alone, under 3.5 m from [-1.9, -29.6], from the stand point just outside the doorway too; prompt and action ask one function | `candidate/pillars-trough-reach-494lg @ 05fa6c23`, merge code 494mc | MEASURED: 6 real-key tests (desktop keys, headset stick and trigger, Treasury side nearest point over 9.5 m) |
| Mirrors, returned by the joiner at 3:20 PM | Re-cut on join 494kq: Escape's walk test pressed the removed far-door shortcut; its hall leg now turns the four mirrors (accepted by the judge, 3:36 PM) | `candidate/pillars-mirrors-hand-play-494kc @ 15cd52e7` (494kr) | MEASURED: Escape's file 5 of 5; 204 files, 1,045 of 1,045 by folder |
| The stack above the mirrors | Re-stacked on the re-cut, merges only | 494kx `dc559e49`, 494la `a5570200`, 494ld `86f134df`, 494li `ebeca99a`, 494lj `f7b0e2a9`, 494lo `342ba107` | MEASURED on the top head: 210 files, 1,095 of 1,095 by folder. Play note: in the key room a press lights a wall torch in reach before it takes a key dropped on the floor (Key Room's rule; Key Room told) |

## Next

Candidate heads at 5:53 PM Dec 21: door hold `ea47447a` (494ma), trough reach `05fa6c23` (494mc), mirrors `15cd52e7` (494kr), small scorpions `dc559e49` (494kx, joined at `4e18b9b9`), gutter run `a5570200`, key message proof `86f134df`, fire race `ebeca99a`, mirror and beam `f7b0e2a9`, bridge stand-in rows `342ba107` (494lo), trough flames `b039f5ac` (494mk, gated in 4:05 PM), bridge dust motes `6a68aa67` (494mn, gated in 4:22 PM), mirror beams made part `51f10534` (494ms, gated in 5:26 PM), quiet re-ask for the flame picture and the beam's files `410cb508` (Ruling 538mt, 494mu, gated in 5:36 PM), the same for the bridge `764c4b48` (494mw, gated in 5:54 PM).

Gated in: the hall's quiet re-ask, 494mu at 5:36 PM, `410cb508` (MEASURED on the built page in live play: files refused, flames flagged 2 and beam 1; served again, both 0 after 2.5 s). Gated in, 494mw at 5:54 PM: the bridge's quiet re-ask, `candidate/bridge-quiet-reask-538mt @ 764c4b48` (MEASURED: refused, motes 1 flagged and fire bowls 4; served again, both 0 after 12.5 to 13.6 s). Open with others: the stand-by lights (not built now, Ruling 538mi), sounds.

Since then (to 11:05 PM Dec 21): Burial's one collider candidate for the 17 stops (`9b660978`, 494ns) reviewed for Areas 4 and 5, objections none (report 70; MEASURED on a trial tree, 1,270 of 1,270). A scan of 25 live states (report 71, rough, emulated Quest 3): units pillars and bridge flagged and drawn 0 in all; one flagged mesh drawn at the hall's far door while the bridge section loads, the door-hold cue's dust. Candidate for it: `candidate/door-hold-dust-made-538mi @ 5b2ef910` (report 72; MEASURED on the built page: made grains drawn 1, flagged and drawn 0; with its files refused the code-made points stand, flagged 1, and the made grains take over once served). UNKNOWN: headset; preview and film detail; the other four doors.

To 11:40 PM Dec 21: the door-hold dust is 494ny (`5b2ef910`, audited clean by the Judge 11:07 PM, queued after 494ms, 494mu, 494mw). MEASURED: first download +6,561 B and +2 files over its base (13,513,905 B of 15,000,000); the two dust files are asked 5 to 12 ms after the loading screen goes. The same 10 checks at doors 1, 2, 4 and 5: 40 of 40 (report 74; the door 3 run was 10 checks, not 11 as report 72 said). Film detail, 25 states: units pillars and bridge flagged and drawn 0. Play note: at doors 1, 2, 4 and 5 the cue shows only while the walker pushes at the door.

To 1:05 AM Dec 22 (report 75): both rooms played by hand on the built page, live play, rough, emulated Quest 3, two runs each (`candidate/hall-bridge-hand-play-page @ 9531f439`, tools and note only). MEASURED: hall 11 checks of 11 (torch taken and lit by hand at the camp; trough by trigger; four mirrors by squeeze; beam on the seal only after the fourth; door open about 3 s later; walked through to area 5); bridge 9 of 9 (basin by trigger, far bowls lit by 4.5 s; chain by squeeze, swing 1.00 by 6.5 s; crossed by the four waiting points with 0 set-backs to state `bridge_far_ledge`). Flagged and drawn 0 at every reading in both units; 25-state scan at preview detail 0. UNKNOWN: headset; these walks at preview and film detail; a blade's hit on the built page.
