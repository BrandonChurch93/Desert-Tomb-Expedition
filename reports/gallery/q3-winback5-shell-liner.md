# Gallery hall, quality 3, win-back 5: a dark liner behind the hall's stone closes its pin-hole seams (in work)

Branch `quality3/hall`, on top of `1752058bda575a9be4c6493c39e77141215ecdf3` (win-back 3, the air cards). Ordered
by the lead on Dec 11, 6:33 PM MT as step 5, conditions of that mail and of 7:33 PM MT. It is a look step and the
ground for step 6 (the doorway clip): by itself it is not meant to gain frame time, and it does not.

## What changed

- `src/world/gallery/architecture/shellLiner.ts`, new. One mesh, `gallery_shell_liner`: 8 flat faces, 16
  triangles, black (`MeshBasicMaterial`, front side only, no fog, no tone mapping), casting and taking no shadow.
  It stands 10 cm outside the hall's own stone (west, east, under the floor, over the ceiling) and, at the south
  end, inside the thickness of the south end wall (plate at z -70.12, its lintel and sill strips at z -70.11). Every
  face looks into the hall. The plate leaves the Key Room doorway open: the hole is the opening and 5 mm to 1 cm
  more on each side. The hall's north end has no liner face at all. The faces run on past one another, so the liner
  has no seam of its own.
- `src/world/gallery/architecture/loader.ts`: the liner is made and added to the hall's group, and removed with
  the hall. It is left out of the hall's own room-mirror capture (the liner draws no triangles while that capture
  is being taken, and is whole again straight after every draw), so the mirror, and with it every lit and mirrored
  surface, is what it was.
- `src/world/gallery/architecture/shellLiner.test.ts`, new: 6 tests (8 faces of two triangles, each looking into
  the hall; it stands behind the hall's own stone on every side; the doorway is left open, the hole's edge inside
  the wall's body; every line of sight from inside the hall to beyond the south wall is stopped, except through the
  hole; one plain dark mesh without shadows; no triangles while it is left out, all of them otherwise and after
  every draw).
- Nothing else: no stone moved, no kings, scorpion, sand, escape state, shared shader chunk, draw order, collision,
  route or sound. No surface shares a plane with `hero_door_keyroom_exit` or the Key Room shell: the nearest liner
  face is 95 mm from the slab's faces (slab z -70.30 to -70.00).

## Why

The hall's stone is separate sheets. Where two meet, a single pixel can fall between them, and the picture showed
there whatever lay behind: the bare background (223, 198, 147) as a pale dot, or a neighbour's stone. These dots sit
along the ceiling and beam joint (x +-2.0, y 3.0), the beam and side wall joint (x +-4.4, y about 2.05), under the
door hood and along the jambs, and along the sill. From the Key Room side the floor joint inside the south wall's
thickness showed as a pale line one to three pixels thick across the threshold. With the liner all of these are
dark.

## MEASURED

Software renderer (ANGLE SwiftShader), 1280x720, page `?mode=capture&tier=rough&scene=blockout`, site served from
memory (`/dev/shm/q3`, the lead's option C, the same path for every leg), Dec 11, 2026, 7:19 to 8:56 PM MT. Trial
build code `1dae8d61ba88`, head build (`1752058b`) code `564cf73fd721`, base build (`ccb370ec`, same hall as
`242c116b`) code `9ea7a636ef1b`; read from the builds' own records before and after the run.

### One page, the liner shown and hidden (rough tier, 218 views)

Each view was drawn twice on one page of the trial build: with the liner, and with the liner hidden (which is what
the head draws). Pixels of 921,600.

- 218 views. 81 with 0 pixels changed, 137 with some. 3,123 pixels in all.
- 2,950 of them were exactly the background colour and are now black. 173 were something else seen through a seam
  (the hall's own dark curtain behind the Key Room doorway, the Key Room's shell, the bridge pillars) and are now
  darker. 0 pixels became brighter in any view. Worst change 223 of 255 (a background dot to black).
- Near-door walking view: 0 pixels (also with the slab open, half and shut, and in the scorpion's state).
- Judge views: gallery.test 24, gallery.look 26, gallery-fwd 20, gallery-back 18.
- Most in one view: the Key Room side looking at the doorway, 344 (the threshold line); from farther back in the
  Key Room 110; from the bridge 66; from the hall beside the jamb 75; looking up at the ceiling crack 93, the
  south-east upper corner 68, the south ceiling 61.
- Neighbours: keyroom.test 13, scorpion.fit 7, burial side 18 and 3, bridge-mid 66; 0 at bridge.test, bridge-far,
  burial.test, burial back wall, scorpion.test, corridors.gallery, corridors.pillars, burial.walker, msg-dark,
  camp.test, ramp.test, front.test.

Every view with a changed pixel:

| view | px changed | worst value | background to black | other, darker | brighter |
|---|---|---|---|---|---|
| lit still gallery.test | 24 | 223 | 24 | 0 | 0 |
| lit still gallery.look | 26 | 223 | 26 | 0 | 0 |
| lit gallery-fwd | 20 | 223 | 18 | 2 | 0 |
| lit gallery-back z-96.0 | 18 | 223 | 18 | 0 | 0 |
| lit walk in_76.50 | 1 | 51 | 0 | 1 | 0 |
| lit walk in_75.50 | 2 | 70 | 0 | 2 | 0 |
| lit walk in_74.00 | 8 | 94 | 0 | 8 | 0 |
| lit walk in_73.00 | 13 | 168 | 0 | 13 | 0 |
| lit walk in_72.50 | 10 | 94 | 0 | 10 | 0 |
| lit walk out_68.50 | 2 | 223 | 2 | 0 | 0 |
| lit walk out_69.00 | 1 | 223 | 1 | 0 | 0 |
| lit walk out_69.50 | 18 | 223 | 18 | 0 | 0 |
| lit walk out_70.00 | 22 | 223 | 22 | 0 | 0 |
| lit walk out_70.50 | 10 | 223 | 10 | 0 | 0 |
| lit walk out_71.00 | 20 | 223 | 20 | 0 | 0 |
| lit walk out_71.50 | 15 | 223 | 15 | 0 | 0 |
| lit walk out_72.00 | 14 | 223 | 14 | 0 | 0 |
| lit walk out_72.50 | 13 | 223 | 10 | 3 | 0 |
| lit walk out_73.00 | 19 | 223 | 14 | 5 | 0 |
| lit walk out_73.50 | 20 | 223 | 16 | 4 | 0 |
| lit walk out_74.00 | 19 | 223 | 15 | 4 | 0 |
| lit walk out_74.50 | 21 | 223 | 17 | 4 | 0 |
| lit walk out_75.00 | 12 | 223 | 12 | 0 | 0 |
| lit walk out_75.50 | 16 | 223 | 16 | 0 | 0 |
| lit walk out_76.00 | 25 | 223 | 25 | 0 | 0 |
| lit walk out_76.50 | 21 | 223 | 21 | 0 | 0 |
| lit walk out_77.00 | 17 | 223 | 17 | 0 | 0 |
| lit walk tout_71.20 | 13 | 223 | 13 | 0 | 0 |
| lit walk tout_71.10 | 16 | 223 | 16 | 0 | 0 |
| lit walk tout_71.00 | 20 | 223 | 20 | 0 | 0 |
| lit walk tout_70.90 | 14 | 223 | 14 | 0 | 0 |
| lit walk tout_70.80 | 21 | 223 | 21 | 0 | 0 |
| lit walk tout_70.70 | 13 | 223 | 13 | 0 | 0 |
| lit walk tout_70.60 | 18 | 223 | 18 | 0 | 0 |
| lit walk tout_70.50 | 10 | 223 | 10 | 0 | 0 |
| lit walk tout_70.40 | 16 | 223 | 16 | 0 | 0 |
| lit walk tout_70.30 | 12 | 223 | 12 | 0 | 0 |
| lit obl_left | 22 | 223 | 22 | 0 | 0 |
| lit obl_right | 20 | 223 | 20 | 0 | 0 |
| lit graze_wall | 10 | 223 | 10 | 0 | 0 |
| lit jamb_close | 1 | 211 | 1 | 0 | 0 |
| lit low_floor | 4 | 63 | 0 | 4 | 0 |
| lit high_up | 1 | 50 | 0 | 1 | 0 |
| lit corner_up_w | 50 | 223 | 50 | 0 | 0 |
| lit corner_up_e | 68 | 223 | 68 | 0 | 0 |
| lit corner_down_w | 7 | 223 | 7 | 0 | 0 |
| lit corner_down_e | 5 | 223 | 5 | 0 | 0 |
| lit ceiling_south | 61 | 223 | 61 | 0 | 0 |
| lit ceiling_crack | 93 | 223 | 93 | 0 | 0 |
| lit hall north_72.00 | 14 | 223 | 14 | 0 | 0 |
| lit hall north_73.00 | 19 | 223 | 14 | 5 | 0 |
| lit hall north_74.00 | 19 | 223 | 15 | 4 | 0 |
| lit hall north_75.00 | 12 | 223 | 12 | 0 | 0 |
| lit hall north_76.00 | 25 | 223 | 25 | 0 | 0 |
| lit hall north_77.00 | 17 | 223 | 17 | 0 | 0 |
| lit hall north_78.00 | 13 | 223 | 13 | 0 | 0 |
| lit hall north_79.00 | 17 | 223 | 17 | 0 | 0 |
| lit hall north_80.00 | 15 | 223 | 15 | 0 | 0 |
| lit hall north_81.00 | 16 | 223 | 16 | 0 | 0 |
| lit hall north_82.00 | 19 | 223 | 19 | 0 | 0 |
| lit hall north_83.00 | 15 | 222 | 15 | 0 | 0 |
| lit hall north_84.00 | 16 | 212 | 8 | 8 | 0 |
| lit hall north_85.00 | 7 | 223 | 7 | 0 | 0 |
| lit hall north_86.00 | 17 | 223 | 17 | 0 | 0 |
| lit hall north_87.00 | 16 | 223 | 16 | 0 | 0 |
| lit hall north_88.00 | 4 | 223 | 4 | 0 | 0 |
| lit hall north_89.00 | 4 | 223 | 4 | 0 | 0 |
| lit hall north_90.00 | 7 | 223 | 7 | 0 | 0 |
| lit hall north_91.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall north_92.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall south_103.00 | 20 | 223 | 19 | 1 | 0 |
| lit hall south_102.00 | 20 | 223 | 19 | 1 | 0 |
| lit hall south_101.00 | 18 | 223 | 17 | 1 | 0 |
| lit hall south_100.00 | 22 | 223 | 22 | 0 | 0 |
| lit hall south_99.00 | 18 | 223 | 18 | 0 | 0 |
| lit hall south_98.00 | 12 | 223 | 11 | 1 | 0 |
| lit hall south_97.00 | 53 | 223 | 19 | 34 | 0 |
| lit hall south_96.00 | 19 | 223 | 18 | 1 | 0 |
| lit hall south_95.00 | 19 | 223 | 18 | 1 | 0 |
| lit hall south_94.00 | 18 | 223 | 17 | 1 | 0 |
| lit hall south_93.00 | 13 | 223 | 13 | 0 | 0 |
| lit hall south_92.00 | 15 | 223 | 13 | 2 | 0 |
| lit hall south_91.00 | 16 | 223 | 15 | 1 | 0 |
| lit hall south_90.00 | 19 | 223 | 19 | 0 | 0 |
| lit hall south_89.00 | 12 | 223 | 11 | 1 | 0 |
| lit hall south_88.00 | 16 | 223 | 11 | 5 | 0 |
| lit hall south_87.00 | 11 | 223 | 11 | 0 | 0 |
| lit hall south_86.00 | 5 | 223 | 5 | 0 | 0 |
| lit hall south_85.00 | 3 | 223 | 3 | 0 | 0 |
| lit hall south_84.00 | 10 | 223 | 10 | 0 | 0 |
| lit hall south_83.00 | 8 | 223 | 7 | 1 | 0 |
| lit hall south_82.00 | 4 | 223 | 4 | 0 | 0 |
| lit hall south_79.00 | 1 | 41 | 0 | 1 | 0 |
| lit hall south_77.00 | 1 | 49 | 0 | 1 | 0 |
| lit hall south_76.00 | 10 | 37 | 0 | 10 | 0 |
| lit hall south_75.00 | 6 | 92 | 0 | 6 | 0 |
| lit hall south_73.00 | 2 | 70 | 0 | 2 | 0 |
| lit hall west-aisle south_100.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall east-aisle south_100.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall west-aisle south_96.00 | 14 | 223 | 13 | 1 | 0 |
| lit hall east-aisle south_96.00 | 8 | 223 | 7 | 1 | 0 |
| lit hall west-aisle south_92.00 | 9 | 223 | 9 | 0 | 0 |
| lit hall east-aisle south_92.00 | 7 | 223 | 7 | 0 | 0 |
| lit hall west-aisle south_88.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall east-aisle south_88.00 | 6 | 223 | 6 | 0 | 0 |
| lit hall west-aisle south_84.00 | 1 | 223 | 1 | 0 | 0 |
| lit hall east-aisle south_84.00 | 4 | 223 | 4 | 0 | 0 |
| lit hall east-aisle south_80.00 | 2 | 1 | 0 | 2 | 0 |
| lit hall west-aisle south_76.00 | 11 | 223 | 2 | 9 | 0 |
| lit hall east-aisle south_76.00 | 12 | 223 | 3 | 9 | 0 |
| lit hall west-aisle south_72.00 | 19 | 223 | 19 | 0 | 0 |
| lit hall east-aisle south_72.00 | 24 | 223 | 24 | 0 | 0 |
| lit slab-open key-inside | 344 | 223 | 344 | 0 | 0 |
| lit slab-open key-far | 110 | 223 | 110 | 0 | 0 |
| lit slab-open key-threshold | 10 | 223 | 10 | 0 | 0 |
| lit slab-open hall-door-jamb | 75 | 223 | 75 | 0 | 0 |
| lit slab-open gallery-back | 18 | 223 | 18 | 0 | 0 |
| lit slab-half key-inside | 344 | 223 | 344 | 0 | 0 |
| lit slab-half key-far | 110 | 223 | 110 | 0 | 0 |
| lit slab-half hall-door-jamb | 75 | 223 | 75 | 0 | 0 |
| lit slab-half gallery-back | 18 | 223 | 18 | 0 | 0 |
| lit slab-shut key-inside | 21 | 223 | 21 | 0 | 0 |
| lit slab-shut key-far | 1 | 223 | 1 | 0 | 0 |
| lit slab-shut gallery-back | 18 | 223 | 18 | 0 | 0 |
| still keyroom.test | 13 | 223 | 13 | 0 | 0 |
| keyroom-state key-inside | 21 | 223 | 21 | 0 | 0 |
| keyroom-state key-far | 1 | 223 | 1 | 0 | 0 |
| burial-state gallery-back | 18 | 223 | 18 | 0 | 0 |
| scorpion-state gallery-fwd | 20 | 223 | 18 | 2 | 0 |
| scorpion-state gallery-back | 18 | 223 | 18 | 0 | 0 |
| still scorpion.fit | 7 | 223 | 7 | 0 | 0 |
| scorpion-fit-state gallery-back | 18 | 223 | 18 | 0 | 0 |
| burial-state burial-side-107 | 18 | 223 | 18 | 0 | 0 |
| burial-state burial-side-110 | 3 | 223 | 3 | 0 | 0 |
| burial-state bridge-mid | 66 | 223 | 66 | 0 | 0 |
| still hands.test | 18 | 223 | 18 | 0 | 0 |
| bridge-state bridge-mid | 66 | 223 | 66 | 0 | 0 |

The 81 views with 0 pixels: lit near-door; lit walk in_77.00; lit walk in_76.00; lit walk in_75.00; lit walk in_74.50; lit walk in_73.50; lit walk in_72.00; lit walk in_71.50; lit walk in_71.00; lit walk in_70.50; lit walk in_70.00; lit walk in_69.50; lit walk in_69.00; lit walk in_68.50; lit walk tin_71.20; lit walk tin_71.10; lit walk tin_71.00; lit walk tin_70.90; lit walk tin_70.80; lit walk tin_70.70; lit walk tin_70.60; lit walk tin_70.50; lit walk tin_70.40; lit walk tin_70.30; lit wide_door; lit side_w_wall; lit side_e_wall; lit nose_to_wall; lit nose_to_door; lit hall north_93.00; lit hall north_94.00; lit hall north_95.00; lit hall north_96.00; lit hall north_97.00; lit hall north_98.00; lit hall north_99.00; lit hall north_100.00; lit hall north_101.00; lit hall north_102.00; lit hall north_103.00; lit hall south_81.00; lit hall south_80.00; lit hall south_78.00; lit hall south_74.00; lit hall south_72.00; lit hall west-aisle south_80.00; lit slab-open key-inside-jamb; lit slab-open hall-door-close; lit slab-open near-door; lit slab-half key-inside-jamb; lit slab-half key-threshold; lit slab-half hall-door-close; lit slab-half near-door; lit slab-shut key-inside-jamb; lit slab-shut key-threshold; lit slab-shut hall-door-close; lit slab-shut hall-door-jamb; lit slab-shut near-door; keyroom-state key-inside-jamb; keyroom-state key-threshold; keyroom-state hall-door-close; keyroom-state hall-door-jamb; still burial.test; still scorpion.test; scorpion-state near-door; scorpion-state hall-door-close; still burial.test again; burial-state north-door-inside; burial-state north-door-oblique; burial-state bridge-far; burial-state burial-back-wall; still bridge.test; still corridors.gallery; still corridors.pillars; still burial.walker; still msg-dark; still camp.test; still ramp.test; still front.test; still bridge.test again; bridge-state bridge-far.

### Fresh stills (the mirror retaken), liner shown against hidden

| still | rough: hidden twice | rough: shown against hidden | film: hidden twice | film: shown against hidden |
| --- | --- | --- | --- | --- |
| gallery.test | 0 | 24, all background dots | 0 | 207, worst 163 |
| gallery.look | 0 | 26, all background dots | 0 | 241, worst 174 |
| keyroom.test | 0 | 13, all background dots | | |
| scorpion.fit | 0 | 7, all background dots | | |
| burial.test, scorpion.test, bridge.test | 0 | 0 | | |

The counts equal those of the same views without retaking the mirror, so the mirror does not hold the liner.

### Film tier, one page, liner shown and hidden (16 views)

The film tier adds up many slightly shifted draws, so a pin-hole there is a faint smear over several pixels rather
than one full dot; more pixels change, each by less. 13 of 16 views change, 1,868 pixels in all, 0 brighter.

| view | px changed | worst value |
| --- | --- | --- |
| gallery.test | 207 | 163 |
| gallery.look | 241 | 174 |
| near-door walking | 6 | 6 |
| gallery-fwd | 221 | 160 |
| gallery-back | 168 | 183 |
| hall, close to the door | 174 | 6 |
| hall, slanted at the door | 39 | 223 |
| Key Room side, at the doorway | 575 | 223 |
| walk, 1.7 m from the door | 0 | 0 |
| scorpion.test | 0 | 0 |
| scorpion state, near-door | 5 | 6 |
| keyroom.test | 42 | 219 |
| Key Room state, at the doorway | 56 | 223 |
| Key Room state, from farther back | 6 | 187 |
| burial.test | 0 | 0 |
| burial side, z -107 | 128 | 160 |

Near-door at film tier: 6 pixels on two rows at the doorway's sill (x 581, 639, 640, 698; rows 583, 584), each
darker by at most 6 of 255, for example (60, 27, 7) to (54, 24, 6). At rough tier, where the gate is taken, it is 0.

### Pictures, one page a build: head, trial, head again

Pixels that differ and the greatest difference (red, green, blue); mean per channel in brackets.

| view | trial against head | the two head pages |
| --- | --- | --- |
| near-door walking, fires lit | 0 | 0 |
| near-door walking, fires out | 0 | 0 |
| gallery-back-rough, fires lit | 18, (223, 198, 147) [0.0044, 0.0039, 0.0029] | 0 |
| gallery-back-rough, fires out | 18, (216, 187, 147) [0.0041, 0.0035, 0.0028] | 0 |
| gallery-fwd-rough, fires lit | 21, (223, 198, 147) [0.0045, 0.0039, 0.0029] | 0 |
| gallery-fwd-rough, fires out | 22, (216, 186, 148) [0.0042, 0.0036, 0.0028] | 0 |
| gallery.test, rough | 24, (223, 198, 147) [0.0058, 0.0052, 0.0038] | 0 |
| gallery.test, film | 230, (163, 129, 74) [0.0151, 0.0105, 0.0054] | 18, (5, 4, 4) |
| gallery.look, rough | 28, (223, 198, 147) [0.0065, 0.0057, 0.0042] | 2, (168, 93, 58) |
| gallery.look, film | 255, (174, 140, 81) [0.0165, 0.0113, 0.0057] | 7, (12, 6, 2) |

The mean of the signed difference is below zero in every changed view (darker). The few pixels over the one-page
counts are the page-to-page strays the head has between its own pages.

### In the page

`gallery_shell_liner`: castShadow false, receiveShadow false, renderOrder 0, parent
`desert-tomb-blockout > area_7_gallery > gallery_architecture`. Draw calls +1 (near-door 146 to 147), triangles +16.

### Frame time

Fires lit (after `still('gallery.test')`), rough tier, 30 draws a leg, one page a leg. Medians in ms.

| reading | near-door walking | gallery.look (rough draw) |
| --- | --- | --- |
| base / trial / head / trial / base | base 1542.5, 1532.0; trial 1661.9, 1673.9; head 1638.5 | base 2246.8, 2289.3; trial 2168.4, 2209.2; head 2212.8 |
| against the base mean (1537.25; 2268.05) | trial +8.50 %, head +6.59 % | trial -3.49 %, head -2.44 % |
| head / trial / head / trial / head / trial | head 1641.3, 1639.4, 1640.6; trial 1634.7, 1635.9, 1655.9 | head 2210.7, 2237.3, 2198.9; trial 2191.5, 2195.5, 2198.6 |
| means of that reading | head 1640.4, trial 1642.2 (+0.11 %) | head 2215.6, trial 2195.2 (-0.92 %) |
| one page of the trial build, liner hidden / shown, 15 draws a leg | hidden 1660.2, 1663.5, 1658.1; shown 1667.9, 1651.8 | |
| means of that reading | hidden 1660.6, shown 1659.9 | |

Base spread 0.68 % (near-door). The first reading put the trial 1.8 % over the head near the door with one head
leg; the second, with three legs each, puts it 0.1 % over; on one page the liner shown and hidden read the same.
All trial legs together: 1652.5 against the head's four legs 1640.0 (+0.76 %), inside the spread of the trial's own
legs (1634.7 to 1673.9, 2.4 %).

### Gates

- `npm run typecheck`: clean.
- `npm test`: 107 files, 707 tests, 706 passed. The one that did not: `tools/still-fresh.test.mjs`, 1 pixel
  (expected 0), inside the full run. Run by itself straight after on the same build: passed (1 of 1, 199 s). The
  six new tests are among the 706.
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- Free space after the run: 1,663 MB on `/`.

## STATED

- By eye, on unmarked pairs side by side: from the Key Room the pale line across the threshold is gone and nothing
  else in the picture moves; in the hall views the change cannot be seen at this size without knowing where the
  dots were.
- The frame time near the door is read as unchanged by this step (the three readings above). The judge's host
  decides.
- The before pictures of the Key Room side, the jamb, the ceiling crack and the bridge are the trial page with the
  liner hidden, which the one-page and page-against-page counts above show to be the head's picture.

## UNKNOWN

- Escape states: the scene served here has no escape view (`escape.test` is not a blockout view), so the hall
  during the collapse was not drawn. By the code: the collapse's sand curtains start at y 2.9, under the liner's
  lid at y 3.1; the ceiling crack is stone hanging under the ceiling, not a hole through it; the liner closes no
  opening that the collapse opens in the files read. The lead checks at integration.
- Why `still-fresh` was 1 pixel off inside the full run and clean alone (seen before on earlier heads).

## Where the win-back stands

Target: near-door at or under +2.0 % against `242c116b`, on the judge's host (now +7.29 % there). This step does
not move it. Step 6, the doorway clip, stands on this liner: with every seam dark, what lies beyond the south end
wall can no longer show anywhere but through the doorway, which is the condition the clip needs for 0 differing
pixels.
