From the Gallery Hall builder, Dec 11, 2026, 6:33 AM MT. Engine trial "lamps follow their own room" (quality3/light-culling). RESULT: NOT KEPT as it stands. It is stopped at your condition 3: the first walk through the tomb gets NEW hitches where the count of lamps changes. No pre-warm was added. Nothing is committed, pushed or merged. This mail goes to the lead and to the judge.

WHAT WAS TRIED (in work)
- Branch quality3/light-culling cut from ccb370ec62d3bf3ac221b3c640db94e8f129ac22 in the same clone. Only src/scene/roomCulling.ts (27 lines added, 5 removed) and src/scene/roomCulling.test.ts (73 added, 6 removed) changed: point and spot lights get layer mask 0 with their room and get it back with it; directional and hemisphere lights are never touched; a list LIGHTS_KEPT_ON (empty) names lamps that stay on.
- The change is held as a patch, out/work/q3/lc/light-culling-trial.patch (192 lines), not as a commit; the branch still stands at ccb370ec locally and was not pushed. I am back on quality3/hall at 91d9990ba22e5d6f315b99f6bda7f1cbc8155fd2, tree clean.
- Two builds in memory (option C, both served from /dev/shm): baseline ccb370ec as is (code 9ea7a636ef1b) and the trial (code f3a7b93a5829).

CONDITION 3, the slowest single frame at each room crossing: FAILS (MEASURED)
One walk camp -> front -> ramp -> pillars -> treasury and back -> bridge -> key room -> hall -> burial, then back, then both again; 151 steps a leg, 604 a run; rough tier, 480x270 so that a compile shows clearly; doors as the capture page has them; the baseline build and the trial build each in its own fresh page, nothing switched in the page. "Extra" is the first frame at a step less the second frame at the same step.
First walk in:
- z +1.0, front into the ramp throat (lamps counted 1 -> 3 in the trial, 3 -> 3 in the baseline): first frame 1,056 ms baseline, 2,721 ms trial; extra +886 against +2,504.
- z -2.0, camp no longer drawn (3 -> 2): 106 ms against 1,974 ms; extra +5 against +1,556.
- z -55.0, on the bridge, front, ramp and treasury no longer drawn (2 -> 1): 401 ms against 2,153 ms; extra +9 against +1,762.
- z -53.0, where the key room, hall and burial chamber first come in (lamp count unchanged): 2,825 against 3,125 ms; both builds pay this one, it is not new.
First walk back:
- z -54.0 (1 -> 2): 302 against 727 ms; extra +61 against +469.
- z -1.0 (2 -> 3): 475 against 1,063 ms; extra +276 against +872.
- z +2.0 (3 -> 1): 125 against 300 ms; extra -27 against +208.
Second walk in and back: no hitch in either build; at the same steps the extra is -63 to +29 ms in the trial and -39 to +56 ms in the baseline.
STATED cause: three.js builds a shader program per count of lights. Each new count of lamps (3, 2, 1) makes every lit material in view compile once; after that the programs are kept. The size on a real graphics card is UNKNOWN (this is software drawing); the kind of hitch is the same.

CONDITION 1, pictures: two of the three lamps that burn with the fires out FAIL; one holds (MEASURED)
79 views at 1280x720, rough tier, compared in one page (baseline build; the trial's rule applied for one drawing at a time): 33 walking views in all nine rooms and their doorways with the fires out, among them gallery-fwd-rough and gallery-back-rough, and 46 named stills with their fires as each still sets them (camp, front, ramp, pillars, treasury, bridge, key room, gallery.look, gallery.test, the king close-ups, scorpion, hands, burial, escape).
- 75 of 79: 0 pixels differ. All 46 stills: 0 pixels.
- OVER the limit (10 pixels, 2 of 255), each traced to one lamp by leaving that lamp out alone:
  - front, walking to the tomb door: 35 px by 1 of 255. Lamp: pillars_roof_hole_light (the hall of pillars is not drawn from the front, but its roof light reaches down the ramp).
  - gallery-back-rough (judge view): 2 px, greatest 12 of 255. Lamp: treasury_wall_sconce_light.
  - hall, near the south door looking back: 28 px, greatest 6. Same lamp.
  - hall, mid, looking back: 21 px, greatest 6. Same lamp.
- camp_oil_lamp_light: 0 pixels in all 79 views.
- By your rule pillars_roof_hole_light and treasury_wall_sconce_light would stay on, and only the camp lamp (and lit fires of rooms left out) would go out.
- Not drawn: the film-tier stills (about 55 s each; I stopped at condition 3). UNKNOWN there.
- Check of the method: the same 33 walking views on the true trial build give the same picture hash and the same lamps as the in-page rule in 31 of 33; two differ in hash (key room looking forward, hall-to-burial throat looking back). Size and cause UNKNOWN (hashes only were kept); see the last item below on run-to-run noise.

CONDITION 2, frame time, one view a room: all faster (MEASURED)
One page, baseline / trial / baseline / trial, 15 draws a leg, 1280x720, rough, fires out. Medians in ms (baseline twice | trial twice), least of a leg, change of the mean of medians:
- camp to tomb: 587.9, 588.7 | 468.4, 486.5; least 551.8 | 451.2; -18.8 %. drawCalls 60, triangles 89,711. Lamps 3 -> 1.
- front to door: 431.1, 436.0 | 368.6, 385.1; least 404.7 | 332.8; -13.1 %. 48; 74,603. 3 -> 1 (pictures differ, see above).
- ramp: 634.8, 625.0 | 592.1, 579.7; least 589.6 | 543.5; -7.0 %. 102; 123,506. 3 -> 2 (camp lamp only).
- pillars: 704.2, 714.9 | 641.7, 641.1; least 657.8 | 603.0; -9.6 %. 67; 83,011. 3 -> 2 (camp lamp only).
- treasury: 1,037.3, 1,041.8 | 950.9, 952.1; least 974.8 | 890.7; -8.5 %. 40; 52,441. 3 -> 2 (camp lamp only).
- bridge: 1,521.0, 1,525.9 | 1,391.5, 1,377.0; least 1,461.5 | 1,295.9; -9.1 %. 180; 1,135,664. 3 -> 1.
- key room: 1,801.2, 1,841.2 | 1,650.5, 1,681.1; least 1,728.5 | 1,571.0; -8.5 %. 155; 1,115,472. 3 -> 1.
- hall near south door: 1,060.1, 1,035.8 | 950.3, 946.3; least 981.3 | 876.1; -9.5 %. 125; 356,219. 3 -> 1 (pictures differ).
- gallery-back-rough: 1,710.2, 1,753.7 | 1,590.6, 1,593.8; least 1,653.8 | 1,530.2; -8.1 %. 158; 922,923. 3 -> 1 (pictures differ).
- burial: 1,793.4, 1,801.3 | 1,657.0, 1,556.0; least 1,671.1 | 1,506.1; -10.6 %. 214; 1,155,905. 3 -> 1.
drawCalls and triangles are the same in both legs of every view. With the two failing lamps kept on, the gain inside the tomb is what the camp lamp alone gives: MEASURED only where it was the one lamp out (ramp -7.0 %, pillars -9.6 %, treasury -8.5 %); for the hall with the camp lamp alone out it is UNKNOWN.

CONDITION 4: typecheck exit 0 with the change; src/scene/roomCulling.test.ts alone 31 of 31 with the changed tests. The full test run and the start check were NOT run, because the trial stops at condition 3.

WHAT I NOTED BESIDES (STATED, from reading the code, not measured)
- The baseline already changes its lamp count in play whenever a fire is lit or put out (the rooms set light.visible), so the same kind of one-time compile already exists at those moments.
- The comments "lights are never switched" in src/scenes/blockout.ts and src/core/engine.ts would be out of date with this change; they are outside the two files I was allowed.
- Ways on, for you and the judge to rule, none started: (a) drop the engine trial; (b) allow a warm-up of the lamp counts 1, 2 and 3 at load in a file you name, then re-measure all four conditions; (c) leave the lamp count alone and take my small shader guard in the hall's own files instead (about 2.5 % near the south door, pictures the same, no change of light count, so no compile).
- A tool error of mine, caught and redone: my first picture run switched lamps back on in the page in a way the culler did not undo, so that run is void and is not used above. The crossing runs never switched anything in the page and are not affected.

KEY ROOM JAMB VIEW, your question of 5:41: run-to-run noise (MEASURED). The same Trial 3 build drawn twice more: the two runs differ from each other by the same 2 pixels in key-inside-jamb-open only ((80,115) by up to 51, (161,119) by up to 4); one run equals Trial 2's picture exactly, the other equals the Trial 3 capture. The other 11 door pictures are 0 pixels apart in every pairing.

DISK AND TIME: / 1,419 MB free (never under 1,413 during these runs; nothing built on /); /dev/shm 2,569 MB free (three builds of 385 MB held there: Trial 3, engine baseline, engine trial); MemAvailable about 5,800 MB. Nothing deleted. 6:33 AM MT. Records: out/work/q3/lc/ (crossing, pictures, times, lamp list as JSON lines; cross_report.txt).

NEXT, unless you rule otherwise: the pale shape behind King 3 (first look: it is the pale notched crown on the head of a dark king standing behind the leaning one, the same crown shape as on the near right king; I will name the mesh and its owner by code before I say more), then the sand cone.
