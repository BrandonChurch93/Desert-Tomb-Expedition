World review of the Desert Tomb Expedition kit draft. Read-only; nothing was edited, no picture opened. Paths are under planning/kit-draft/. "02" = kit/02-SUBJECT.md, "04" = kit/04-LOOK.md, "06" = kit/06-ASSETS.md, "07" = kit/07-QUALITY-BAR.md, "config" = config/showcase.json, "layout" = world/layout.json.

Findings, most serious first

1. HIGH, MEASURED. 02 line 63 (area 4a): "Settled (SP4), from world/layout.json: 5 m long, 6 m wide, 2.6 m high". The layout says the opposite: treasury floor 6.0 x 5.0, bounds x 5.6 to 11.6 and z -42.25 to -37.25, note "Long side runs away from the hall". Fix: write "6 m long (away from the hall), 5 m wide, 2.6 m high".

2. HIGH, MEASURED. The torch's wall holder is not sized or placed anywhere. Config hands.items.torch.ridesAt "an iron wall holder in the room"; 02 lines 229, 243, 329; 07 line 152; kit/03-METHOD.md lines 157, 225. The layout has no holder in any of its ten areas (no solid named holder, bracket or sconce). Both hands are needed at the door seal in the open court (area 2) and at the sarcophagus lid (area 8). Fix: add a holder to the layout in each place both hands are needed, or say in one line that the builder places them and logs each.

3. HIGH, MEASURED. The key has nowhere to ride. Config hands.items.key.ridesAt "none: carried in the hand to the burial chamber". The layout path has the walker take the key, then jam the pry bar in the gears (area 6), then light eight torches and fight the scorpion with pry bar and torch along 55 m of gallery (area 7): three things, two hands. Fix: give the key a place (the satchel is empty once the disc is in the seal) and write it in hands.items.key.ridesAt and 02 line 329.

4. HIGH, MEASURED. Set-back in the key room cannot be acted on. Set-back point is "the key room door, on the far ledge side" (02 line 267, config danger.causes, layout obstacle_start [0, -3.5, -65.0]). That point is outside the entry slab (z -65.85), which drops shut when the key is taken. 02 line 279 says a thing taken stays taken and "a trap that was running runs again from its start". No file says the entry slab lifts again, the ceiling goes back up, or how the trap starts again with the key already in the walker's hand. Fix: one line in How danger works saying what the two doors, the slab and the key do after a ceiling set-back.

5. HIGH, MEASURED. No file says what brings the scorpion out. Config creatures.scorpion.does[0]: "once the torches down the hall are lit"; 02 line 66 says the same. 02 line 168: the planned path lights eight of sixteen, "the other eight may be lit". The layout path (area 7) has it come out "about here" at the sixth planned torch (right pillar 7, z -94.85), with two more planned torches lit after the fight. Fix: state one trigger, for example "when the torch on right pillar 7 is lit or the walker passes z -94.85, whichever comes first".

6. HIGH, MEASURED. 04 line 54: by the escape "the shaft in the hall of pillars is gone or is pale moonlight". That is two answers. The layout's escape changes for area 4 say nothing about the shaft; 07 line 57 fails any light without a part and a group. Fix: pick one (gone, or pale moonlight in the night group) and write it in 04 and 02 Light by area.

7. MEDIUM, MEASURED. Three lights are left open in two different ways. 04 line 56: the ramp shafts (S03), the dusty light over the bridge's far door (S06) and the doorway haze (S12) are "each to get its thing or be left out", and "listed in kit/02-SUBJECT.md ... Points the pictures do not settle". 02 line 421 names only the treasury glints and the S12 haze as having "no ruling"; the S03 shafts and the S06 light are not in that list. Fix: say "left out" (or name the thing) for each of the three in both files.

8. MEDIUM, MEASURED. The treasury glints: 04 line 55 settles them ("The glints in the dark are gold catching the torch, never lights of their own"); 02 line 152 says "what they are is not settled" and 02 line 421 says they "have no ruling". Fix: carry 04's line into 02 lines 152 and 421.

9. MEDIUM, MEASURED. The key room is missing from the escape. 02 line 102 (The collapse) lists areas "8, 7, 5, 4, 3, 2"; SP12 (02 line 473 and config settled) lists gallery, bridge, hall, ramp, front, canyon. The layout's escape path goes "Through the key room", and its changes for area 6 say "CHOSEN: both doors stand open and the ceiling slab stays jammed". 07 line 52 says each room of the escape is one obstacle. Fix: add the key room to SP12 and the collapse row with the layout's words, and say whether the rising sand can catch the walker there.

10. MEDIUM, MEASURED. Columns in the escape. Layout escape changes, area 4: "Which columns, and where they land, is not determined; the aisle must stay passable." 02 line 102 and config units.escape only say "columns come down". No file gives the choice to anyone. Fix: one line saying the builder picks which columns fall, keeps the aisle clear, and logs it.

11. MEDIUM, MEASURED. hands.test and the sun disc. Config views.hands.test and 02 line 447 (and C39): "both hands with the tools held up", in the gallery, beside T-A, T-B, T-C. 07 line 156: "with the torch and the pry bar held up". By the gallery the disc is in the slab (SP15), so T-C cannot be in that view; 07 line 152 also puts "the sun disc taken from its satchel" in the hands clip, which can only happen before the door seal. Fix: use 07's wording in the config and 02, and say T-C is judged by its still on plain grey (07 line 137) and in a clip at the tomb front.

12. MEDIUM, MEASURED. Settled points called pending. 02 line 7 ("SP1 to SP19, are pending his last look in the same way"), 02 line 458, 06 line 79 and 07 line 325. KIT-DESIGN.md line 188: "A point that rests on a pending picture names the picture's id; no other point is marked pending." The config follows the contract. Fix: say only the points that rest on a pending picture wait for his last look.

13. MEDIUM, MEASURED. Dropped and lost things. 02 line 296 and 07 line 54: a thing that cannot be reached is "back where it rides on the walker". Config: the torch returns to "the walker's other hand" and has "no place on the walker"; the key and the mask come back "on the ground in front of the walker" (messages.neededLaterNote). 02 lines 292 to 297 also leave out "Pick up the key." and "Pick up the mask." (messages.neededLater). Fix: reword both lines to the config and add the two messages to 02.

14. MEDIUM, MEASURED. What the hands unit covers. 02 line 360: "... every grip, the key and the mask in the hand, and the pick-up messages". Config units.hands.what has no key, no mask and no messages. Fix: make the config line match 02, or name the unit that owns the messages.

15. MEDIUM, MEASURED. 02 line 105 (Pick-up messages row): "Their look is not designed yet" and "the way out of the camp, shut until all three are taken". 02 lines 294 and 423 and config messages.wayForward say the door seal is what stays shut, and messages.look is "floating words". The row has no "Settled" note, unlike its neighbours. Fix: add the Settled note to the row.

16. MEDIUM, MEASURED. Where SP15 and SP16 come from. 02 lines 476 and 477: "ruling of Dec 1, 2026, 11:14 PM MT, on the World Layout"; 02 line 427: "The rulings named here are the manager's, Dec 1, 2026, 11:14 PM MT". Config settled SP15 and SP16: "made while the kit was written, about 11:16 PM MT". Also 02 line 474 (SP13) drops "STATED in the Scene Round 1 brief". Fix: copy the config's "from" into the three rows.

17. LOW, MEASURED. Which hand holds the mask. 02 lines 241, 329, 420: "in the main hand". Config hands.items.mask.hand: "either". Fix: set the config to "main".

18. LOW, MEASURED. 07 line 325: "the nineteen lines of settled in the config ... Nothing else". The config's settled list has 20 entries; the 20th has id "layout" and points to "(section 7)", a section of the contract, which is not in the kit. Fix: say "SP1 to SP19 and the layout entry" and drop "(section 7)".

19. LOW, MEASURED. Where LOOK sits. 07 lines 23 and 37 say LOOK is "in references/approved/ with MANIFEST.sha256" and is checked every task. 06 line 7 and config keys.LOOK.now say it is copied there only when the kit is made final; the repo has only references/drafts/ today. Fix: 07 line 23 to say "from the day the kit is made final".

20. LOW, MEASURED. Old words left in cells with no Settled note beside them: 02 line 65 "How the walker gets the pry bar back is not settled" (SP16 settles it, 02 lines 100 and 419); 02 line 62 "the far door opens (how is not settled)" (the layout entry: two leaves slide apart); 02 line 148 "The walker does not change the light here" (the torch is lit in the camp, SP14 and layout area 1 fires). Fix: add the Settled note to each cell.

21. LOW, MEASURED. The last view. 02 line 82 says S13b is seen "from the canyon mouth"; 04 line 54 says "from just inside the canyon mouth". Layout: the walk ends at the mouth [4.589, -1.2, 28.553], camera 13b stands 6.0 m inside it at [1.147, 0.45, 23.638]. For 13a the path point and the camera agree. Fix: say "6 m inside the mouth" in 02, or note that the compare still is not taken from the walk's last point.

Checked and found clean

- Room sizes in 02 against the layout bounds, all but the treasury: camp 15 x 12, canyon 8 + 12 m with one bend, court 10 m, ramp 28 x 4.5 falling 3.5, hall 25 x 10 x 9, bridge 11 x 5.5, key room 4 x 4 x 3, gallery 34.3 x 8.8 x 6.5, burial 6.25 x 7.5 with ceiling 4.2.
- Walk lengths added up from the layout path points: 218.7 m without the treasury, 20.9 m side trip, 239.6 m with it, escape 142.5 m; stops 210 s and 10 s. They match 240, 219, 143 and 20.9 in 02 and the config.
- Sixteen gallery torches, eight on the planned path, in the layout as 02 says. "Dark end bay" and "behind the last king" are the same place in the layout.
- Set-back points for darts, bridge, ceiling and scorpion: same words in 02 lines 265 to 269, config danger.causes, 07 line 52 and the layout's obstacle_start. Fight point [0, -3.5, -96.0] matches.
- Set-back cues: 02 line 275, config and sound/cues.json agree (U03 struck, U04 crushed, U05 fall, U06 return).
- Cameras: S13 is the S02 view at night (P02 and 13a stand within 0.1 m); 13a is 7 m back from the court; burial camera 3.08 m over the floor, 1.43 m over the eye.
- Third round: no "match still" left; no low view and no walker's still in this project, said the same in 02, 04, 07 and the config; scorpion.test (C29) and the place of hands.test (C39) the same in 02, 07 and the config.
- Picture ids, unit lists (S09 in gallery and scorpion), S13 and S13b files and hashes in 06 against the config; SP1 to SP19 ids; the 14 "differences" lines in 06 against the layout; 37 missing views against world/inventory.json; "For Brandon to decide" exists in kit/PROGRESS.md.
- Every quote of the owner in 02, 04, 06 and the named parts of 07 is word for word in section 4.
- No scene or thing picture is called approved in these files; only LOOK is.

Not reached, or to know

- The layout has no "totals" or "rulings" key. I used totals_note, choices, differences, could_not_determine and the path points instead.
- 07 after line 166 (the critics) was only searched, not read.
- The hashes of the 22 pending picture files were not re-computed, and I did not check that each file exists on disk.
- sound/cues.json beyond U01 to U06, and AGENTS.md, were not read.

World review of Desert Tomb Expedition delivered to the manager.
