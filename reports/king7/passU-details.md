# KING 7, pass U: details (in work; rows stay stand-in)

Written 21:08:07 Mountain Time. Asset branch agent/king7-rule16-to-bar: 388df58a king 7 pass U (in work, stand-in): face's turn and orbits of ;712a285b Merge origin/main into agent/king7-rule16-to-bar (king7 pass ;417cabcd king 7 pass T: head's planes (orbits, lids, thin closed mouth;. Scripts: 4da8b6ea on agent/king7-mpfb.

## sha256 of every attached file (the copies under out/work/king7_U/attach/final/)

- b89803d92ccbc5b0dc08eaff77ecc9406d372dae4a4aca336a24f6ebd0284eef  king7_U_clay_head_TE_front_threequarter_profile_2720x1530.png  (2720x1530)
- f1f925616973f53859273bac2f5e592fffa23014462dd7e11eee7721e9b0c84b  king7_U_clay_only_not_in_films_head_U18_TE_front_threequarter_profile_2720x1530.png  (2720x1530)
- d7332dd7eea6264dc9656038cdc5207bb0a9d195558bc9e9b537f265fdd7d82a  king7_U_close_film_2720x1530.png  (2720x1530)
- 93849b6fd3a22668622285aa92aaac7b1496b267ada417a2aaaabf224c14ebbb  king7_U_front_film_2720x1530.png  (2720x1530)
- 3a6a134a6b746cb3e6d7de9d0ef8c0e76f787a41d15bf6631da2d373c9e80c2c  king7_U_look_film_2720x1530.png  (2720x1530)
- 7b920572ddc5f5fd47ea5461a08548b1096580ba3590e1920b27095991e524d5  king7_U_pair_TE_front_2720x1530.png  (2720x1530)

## sha256 of the stills in place

- 93849b6fd3a22668622285aa92aaac7b1496b267ada417a2aaaabf224c14ebbb  out/work/king7_L/gallery.king7.front.U22.png (the kept copy of out/work/stills/gallery.king7.front.film.2720x1530.png as it stood when taken)
- d7332dd7eea6264dc9656038cdc5207bb0a9d195558bc9e9b537f265fdd7d82a  out/work/king7_L/gallery.king7.close.U22.png (the kept copy of out/work/stills/gallery.king7.close.film.2720x1530.png as it stood when taken)
- 3a6a134a6b746cb3e6d7de9d0ef8c0e76f787a41d15bf6631da2d373c9e80c2c  out/work/king7_L/gallery.look.U22.png (the kept copy of out/work/stills/gallery.look.film.2720x1530.png as it stood when taken)
- b89803d92ccbc5b0dc08eaff77ecc9406d372dae4a4aca336a24f6ebd0284eef  out/work/king7_U/clay_head_U16_TE_front_threequarter_profile.png
- 7b920572ddc5f5fd47ea5461a08548b1096580ba3590e1920b27095991e524d5  out/work/king7_S/pair_TE_front_U22.png

## sha256 of King 7's nine asset files

- fd24f76043924bd44474043bdef4ef5cadc4cd19911b408ce1de3f8fc8c0bc9f  king7.glb
- cffd6a05a21e61d795a4c5413b16d16de73271d7c43cb42562693d0c7e67d1c2  king7_albedo.png
- b9ea713b4ed2844211173d2f73122327896f24febf18a81dabf0920d56f12aae  king7_fires_left2.json
- f167c7e36c1c2ab9156798c19623f527ac0dac02d667ca9f7e805f078e2a41f1  king7_fires_left2.png
- 999f877a9bf60315edc68400a27f6c24156c868a6445a188a9f9c699b467fc9d  king7_fires_right2.json
- d36e2fcaaa31f180f2b7667b42bb12005e0fb2053bbda8cc2b945e47121be219  king7_fires_right2.png
- 85147ce81791146f09208f434b152e8cf2f3b56de03d6357147bd6e5a0d0dcc7  king7_normal.png
- c38252f178a68be538973216d70e4c79235cfcfcf97f27a25a376d4896bd82a2  king7_orm.png
- a655b5eecf1bff71602632ac64fe620aedf32177c2bfd522bca1f04ec2de7f79  manifest.json

## Point 1: what darkened the face between pass S and pass T (MEASURED by code, `out/work/king7_U/facedark.py`; no picture)

It was the turn of the face, with the head's new depth second; it was not the albedo.
- Albedo of the face (median L*): pass S 64.6 | pass T 63.7 | pass U 65.7: the same gold.
- Turn of the face: share of the face's vertices whose normal turns less than half toward the front: face 46.0 % | 58.7 % | 56.6 %; cheeks 36.4 % | 61.4 % | 44.8 %; orbits 26.3 % | 62.9 % | 40.2 %. Pass T's rounding (K7_T_ROUND 0.024) and its orbits (0.0075) turned the cheeks and the eyes' surrounds away from the front lights; in clay the cheeks also leaned downward (70.1 % of their surface faced down in pass T, 60.0 % now).
- Depth (baked occlusion, median, 255 = open): face 135 | 118 | 135; cheeks 158 | 151 | 160; orbits 172 | 152 | 170; forehead 167 | 140 | 165 (pass T's forehead lay under the prouder band).
- The fires' baked light on the face is equal in all three (median red 250).
In pass U: rounding 0.024 to 0.006 (and none within 0.022 H of the mid line), orbit 0.0075 to 0.001, cheek's fold 0.0075 to 0.001, hollow 0.032 to 0.002, and the face stood upright (new field K7_U_UPRIGHT 0.006 H: the lower face brought forward under a fixed brow).

## What was changed in pass U (scripts on agent/king7-mpfb; all new fields off at default)

Changes were batched: several levers per clay take. Clay takes U0 to U17; chains U20, U21, U22; films of U20 (front, look) and U21 (front) were looked at and are not sent.

Head (bake_king7.py, shape step), pass T to pass U:
- the face's turn taken back (above); temples as before;
- jaw: a new soft line under the jaw that rises from the chin toward the ear (K7_U_UNDERJAW 0.006 H with K7_U_JAW_Z0 0.803, rise 0.030): the neck's front is set back under it. A first, deeper cut (clay U3, U4) made a step and was taken back;
- lower face: jaw and chin narrower (K7_FJ_NARROW_J -0.04 to 0.03, K7_FJ_NARROW_C -0.02 to 0.05; tried 0.09 and 0.12: too narrow in the lit film, row 0.830 H 0.075 against T-E's 0.088); the chin's side taper of pass T off (0.006 to 0); the chin drawn down 0.012 to 0.004;
- from the side: the skull's back fuller by 0.010 H about 0.888 H and the nape by 0.006 about 0.822 H (new fields K7_U_OCCIPUT, K7_U_NAPE); brow in profile 0.002 to 0.003, lips in profile -0.008 to -0.006, K7_FJ_PROF_NOSE 0 to 0.002; the nose's foot drawn in by 30 % (pass T 18 %);
- eyes: the fold over the eye 0.0040 to 0.0008, the lid's mound 0.0040 as before, the bag under it 0.0035 to 0.001, the slit 0.0030 to 0.0014, its lower rim 0.0012 to 0, the drawn lid line 0.0015 to 0, the ball 0.0060 to 0.0045, the brow's arch 0.0045 to 0.002;
- mouth: half width 0.0138 to 0.017 H, depth 0.0013 to 0.0016, corners drawn down 0 to 0.0012, upper lip 1.4 to 1.2, lower 1.2 to 0.8;
- cheeks: hollow 0.032 to 0.002, the fold from the cheekbone 0.0075 to 0.001;
- ears: stand out 1.5 to 1.15.

Cap (build_king7.py): band 0.907 to 0.922 H becomes 0.912 to 0.934 H at the front (0.022 H high); the band, its studs and the dome's foot drop 0.008 H at the sides and 0.016 at the back (new field K7_U_CAP_DROP, K7_U_CAP_BACK), so the band rises to the front; dome's exponent 0.5 to 0.6 (new field).
Arms (bake_king7.py, K7_U_ARM_REFIT=1): after the easing of pass T the shoulders are laid on T-E's rows again.
Collar: K7_COLLAR_LIFT 0.6 (the plate's rim lifted); its rim and rows were not rebuilt.
Chroma (finish_maps.py): upper arms' desaturation 0.50 to 0.40; block 0.35 as before. `surface.ts` is not touched in pass U.

Disclosed: at 20:22:39 to 20:22:47 three render processes ran for about 8 seconds (a look still and two clays); one clay was killed at once. The rule is two. At about 20:51 the disk ran full (0 bytes free); one clay take (U17) was lost and a second try of it ran on a cut-off field list, so U17 is not used and its files are removed. I freed space by deleting my own old work files under `out/work/king7_J` and `out/work/king7_L` (blends of passes B to R, stills of tags that were never sent; all git-ignored, all to be made again from the scripts branch). The look film of U22 was being taken while the disk was full; it reads whole (2720x1530) and equals the still in place.

## Numbers, T-E | pass S | pass T | pass U (MEASURED unless marked; boxes set by eye are STATED)

### Front film

| reading | T-E | pass S | pass T | pass U |
|---|---|---|---|---|
| face L* 10/50/90 | 30.5 / 53.3 / 85.0 | 19.5 / 47.1 / 78.7 | 9.1 / 35.6 / 71.3 | 17.8 / 44.7 / 76.8 |
| face chroma median; hue median | 35.2; 68.0 | 44.9; 56.1 | 41.6; 51.8 | 44.5; 54.9 |
| face, dark share | 25.4 % | 28.6 % | 30.1 % | 28.7 % |
| arms L* 10/50/90 | 53.6 / 72.6 / 94.5 | 23.5 / 56.0 / 84.0 | 20.7 / 51.9 / 83.3 | 24.3 / 54.0 / 83.9 |
| arms chroma median; hue median | 33.5; 75.8 | 40.7; 61.5 | 26.9; 55.8 | 29.8; 58.5 |
| arms, dark share | 11.2 % | 38.6 % | 35.7 % | 33.3 % |
| chest L* 10/50/90 | 54.7 / 71.9 / 85.8 | 23.2 / 50.3 / 70.1 | 24.5 / 48.9 / 67.7 | 22.4 / 49.1 / 66.4 |
| chest chroma median; hue median | 33.5; 74.0 | 46.8; 59.2 | 47.5; 57.7 | 46.7; 58.2 |
| chest, dark share | 8.6 % | 25.4 % | 25.4 % | 26.9 % |
| means L*/C*/hue: face | 60.8 / 35.5 / 69.1 | 52.7 / 46.9 / 61.5 | 33.1 / 38.5 / 53.1 | 44.5 / 44.8 / 57.6 |
| means: arms | 72.5 / 31.5 / 75.4 | 54.3 / 40.9 / 63.9 | 53.4 / 27.4 / 57.5 | 54.7 / 30.7 / 61.2 |
| means: block | 61.4 / 32.5 / 71.5 | 41.2 / 44.4 / 56.5 | 38.2 / 35.1 / 55.7 | 36.8 / 33.8 / 55.5 |
| means: band | 44.4 / 31.8 / 71.6 | 54.9 / 52.4 / 64.1 | 50.0 / 52.5 / 61.5 | 47.0 / 52.0 / 59.7 |
| band over face (mean L*) | 0.73 | 1.04 | 1.51 | 1.06 |
| face, brightest 1 % over the median | 33.6 | 37.1 | 44.3 | 37.2 |
| band's rows, hem up (median L*) | 36.8, 38.5, 32.3, 45.6 | 42.3, 32.4, 46.3, 53.7 | 39.3, 28.6, 40.6, 49.2 | 37.8, 27.2, 38.5, 45.4 |
| robe: chroma over 30 | 6.8 % | 18.1 % (close 18.3 %) | 19.4 % (close 19.0 %) | 19.5 % (close 19.1 %) |
| robe: field median L* | 6.5 | 6.0 (close 6.4) | 6.0 (close 6.4) | 6.0 (close 6.4) |
| robe: rim minus field | 34.6 | 34.0 | 34.7 | 35.6 |
| robe: red | 7.76 % | 4.44 % | 4.33 % | 4.50 % |
| robe: light, not red (share / chroma) | 13.4 % / 20.2 | 16.5 % / 34.9 | 17.3 % / 35.5 | 17.0 % / 36.4 |
| robe: middle (share / chroma) | 10.9 % / 18.7 | 12.6 % / 24.9 | 12.1 % / 25.4 | 11.5 % / 25.8 |
| robe: dark | 68.0 % | 66.6 % | 66.3 % | 67.2 % |
| eyes, darkest row minus cheek: left; right | -15.2; -33.2 | -29.2; -31.3 | -42.9; -21.2 | -28.0; -16.8 |

The face came back to pass S's range (median 44.7 against 47.1), not to T-E's (53.3): 8.6 L* short at the median, 12.7 at the tenth, 8.2 at the ninth tenth. The band stands at 1.06 of the face (T-E 0.73): the band did not darken, the face came up. Along the earlier chains of this pass: U20 16.8 / 43.4 / 76.3 and 1.10; U21 17.4 / 44.1 / 76.1 and 1.08.

Look film against QB0 outside his box: 1.33 % changed, largest 54 (pass S) | 1.51 %, largest 58 (pass T) | 1.54 %, largest 58 (pass U).
Triangles: 209,818 (pass S) | 210,202 (pass T) | 210,264 (pass U), glb = manifest.

### The gold in the hall's views (median L* / chroma / hue)

| part | pass S | pass T | pass U | S09's king |
|---|---|---|---|---|
| look film, upper arm | 32.2 / 40.6 / 50.4 | 30.6 / 33.0 / 50.3 | 31.5 / 34.5 / 50.4 | 28.6 / 26.0 / 49.8 |
| look film, forearm | 52.0 / 46.5 / 58.6 | 52.9 / 45.7 / 59.0 | 52.5 / 45.3 / 58.7 | 49.1 / 35.8 / 53.1 |
| look film, face | 38.4 / 45.8 / 52.1 | 31.6 / 42.4 / 50.3 | 33.3 / 44.0 / 50.4 | 48.8 / 40.7 / 57.2 |
| look film, block | 30.5 / 38.2 / 52.1 | 27.1 / 29.3 / 52.1 | 26.7 / 29.7 / 52.1 | 23.5 / 22.2 / 48.9 |
| close film, face | 46.8 / 44.4 / 56.0 | 38.4 / 41.5 / 52.5 | 40.3 / 41.9 / 52.9 | 48.8 / 40.7 / 57.2 |
| close film, upper arm | 34.9 / 43.7 / 51.5 | 31.4 / 31.1 / 51.1 | 32.0 / 32.7 / 51.8 | 28.6 / 26.0 / 49.8 |
| close film, forearm | 48.6 / 39.8 / 57.3 | 47.4 / 39.6 / 56.8 | 48.5 / 39.4 / 57.2 | 49.1 / 35.8 / 53.1 |
| close film, block | 36.2 / 42.4 / 53.8 | 33.1 / 31.6 / 53.0 | 31.6 / 31.3 / 52.6 | 23.5 / 22.2 / 48.9 |

Point 6, plainly: the two views pull opposite ways and one albedo serves both. Front film against T-E (mean chroma): arms 30.7 against 31.5 (pass T 27.4); block 33.8 against 32.5 (pass T 35.1): both within 1.3 of T-E now. In the hall, chroma over S09's king, pass T to pass U: upper arm 7.0 to 8.5 (look), 5.1 to 6.7 (close); block 7.1 to 7.5 (look), 9.4 to 9.1 (close). So S09's chroma in the hall was held about where pass T left it (1.5 worse on the upper arm), not brought nearer. Taking 10 points of the upper arms' desaturation back (0.50 to 0.40) moved the hall's chroma by 1.5 and the front film's by 2.9. The face in the hall's views rose by 1.7 to 1.9 L* only (look 31.6 to 33.3, close 38.4 to 40.3; pass S 38.4 and 46.8; S09's 48.8): at the look view the head is seen from its side and the front's turn helps little there.

### Clay, by code (T-E | pass S | pass T | pass U; the clay take of the films' head is U16)

- Turn of the face in clay (share of the surface, by area, turned less than half toward the front; pass T | pass U): face 65.2 % | 57.9 %; cheeks 71.1 % | 62.4 %; orbits 80.0 % | 39.4 %; cheeks' surface that faces down 70.1 % | 60.0 %.
- Jaw's lower edge (height where the face's front ends over the neck, at 0.000 / 0.016 / 0.024 / 0.030 / 0.036 / 0.042 H beside the mid line): pass T 0.794 / 0.796 / 0.800 / 0.840 / 0.842 / 0.850 (level, then a jump to the ear's side) | pass U 0.802 / 0.804 / 0.808 / 0.812 / 0.820 / 0.824 (rises 0.022 H from the chin). T-E gives no number here (a picture); its edge reads steeper toward the lobe (STATED by eye).
- Head's depth front to back on the mid line, 1/1000 H (pass T | pass U): at 0.905 H 122.7 | 131.3; 0.887: 118.2 | 126.8; 0.868: 117.2 | 127.0; 0.855: 109.5 | 116.0: the skull is 7 to 10 fuller behind. Mouth's row (0.834 H) at 0.032 beside the mid line, behind the nose's tip: 58.0 | 35.6 (pass S 33.0).
- Head's outline by row (full width, T-E | pass T | pass U): 0.870: 0.133 | 0.135 | 0.135; 0.860: 0.131 | 0.132 | 0.132; 0.850: 0.108 | 0.122 | 0.122; 0.845: 0.102 | 0.118 | 0.112; 0.835: 0.091 | 0.092 | 0.084; 0.830: 0.088 | n/a | 0.080; 0.820: 0.083 | 0.078 | 0.075; 0.810: 0.069 | 0.073 | 0.068; neck 0.800: 0.068 | 0.065 | 0.065; 0.790: 0.068 | 0.069 | 0.069. The lower face is now 0.007 to 0.008 H narrower than T-E's at 0.820 to 0.835 H; rows 0.845 to 0.850 stay 0.010 to 0.014 wider (the ears' lower ends).
- Cap, full width by row (T-E | pass S | pass T | pass U): 0.950: 0.061 | 0.085 | 0.081 | 0.080; 0.940: 0.088 | 0.103 | 0.098 | 0.097; 0.930: 0.102 | 0.111 | 0.106 | 0.115; 0.920: 0.119 | 0.119 | 0.122 | 0.119; 0.910: 0.123 | 0.108 | 0.121 | 0.118; 0.900: 0.121 | 0.109 | 0.110 | 0.109. Dome's top edge at 0.040 / 0.050 H beside the mid line: T-E 0.9438 / 0.9306 | 0.9520 / 0.9416 | 0.9505 / 0.9379 | 0.9500 / 0.9375. Band (STATED from the levers): 0.912 to 0.934 H at the front (0.022 H high; pass T 0.907 to 0.922), 0.008 H lower at the sides, 0.016 lower at the back.
- Figure across in T-E's frame (`across.py`, new in pass U; T-E | pass S | pass T | pass U): 0.76 H: 0.231 | 0.225 | 0.227 | 0.227; 0.74: 0.242 | 0.239 | 0.221 | 0.233; 0.72: 0.267 | 0.260 | 0.240 | 0.268; 0.70: 0.277 | 0.274 | 0.259 | 0.280; 0.68: 0.279 | 0.281 | 0.270 | 0.279; 0.66: 0.276 | 0.283 | 0.273 | 0.277; 0.62: 0.283 | 0.288 | 0.277 | 0.283. (Pass T's report gave 0.257 and 0.237 at 0.72 H for passes S and T from an older reading; this script gives 0.260 and 0.240.)
- Blades: 0.031 H broad, 0.1472 and 0.1275 H long from the guard, as in pass T; clear of the figure 132.0 and 232.2 mm beside shoulder and collar, 257.2 and 340.3 mm beside neck and head.
- Block against the plinth: plinth's top -2.8000 (`world/layout.json`, "Plinth, right 1"); glb's lowest y -2.8000: gap 0.0 mm; the wall's lowest 12 mm: median normal y 0.00, as in pass T.

## One clay take after the films (U18; clay only, NOT in the films and not in the nine files)

Taken 21:07 while the report was written, with two changes on top of the films' values, to see whether the cap's dome and the jaw's breadth can be met: dome's foot K7_DOME_K 0.88 to 0.78 with exponent 0.6 to 0.75; jaw and chin K7_FJ_NARROW_J 0.03 to -0.03, K7_FJ_NARROW_C 0.05 to -0.01. MEASURED in clay (T-E | films' head U16 | U18):
- cap's full width at 0.950 H: 0.061 | 0.080 | 0.066; 0.945: 0.078 | 0.091 | 0.078; 0.940: 0.088 | 0.097 | 0.085; 0.935: 0.095 | 0.102 | 0.102;
- dome's top edge at 0.030 / 0.040 / 0.045 / 0.050 H beside the mid line: 0.9533 / 0.9438 / 0.9388 / 0.9306 | 0.9568 / 0.9500 / 0.9448 / 0.9375 | 0.9526 / 0.9430 / 0.9374 / 0.9349;
- lower face across at 0.830 H: 0.088 | 0.080 | 0.086.
No chain and no film were made of it: a chain, three films and the gates would not have fitted before the limit. The values are in `xb_U18.txt` and `xs_U18.txt` on the scripts branch.

## Where my reading differs from the lead's words (mine hold, as the lead said)

- Point 1 named three causes to choose from; by code it is the turn of the face first and the depth second, the albedo not at all (above).
- Point 3, "the dome lower at the sides": in T-E's outline the dome is not only lower at the sides but narrower (0.940 H: 0.088 across against our 0.097). I dropped the dome's foot with the band and raised its exponent; the outline at the sides did not come down (below).
- Point 6: T-E's front film and S09's hall ask opposite things of the same albedo on block and upper arms (above); I held the middle.
- The lead's note of 20:21 on clay U13 (lids as two stacked ridges, ears as thick cuffs, a straight mouth without corners): I read the same in the lit film and worked on lids and mouth after it (clays U14, U16; chains U21, U22). The ears were not worked on after the note.

## Not reached, plainly

- The head is still not T-E's lean old man. In the front film the face is lit again, but it reads as a smooth mask: the planes are soft, there is no drawn fold from nose to mouth, no cheekbone line.
- Face's light: median L* 44.7 against T-E's 53.3; tenth 17.8 against 30.5; the band still stands above the face (1.06 against 0.73).
- Eyes: in the lit front film the lids still read as stacked bands (a bright ridge over a dark line over a second ridge), not as one clear almond with an eye plane. The slit and the fold over the eye are thinner than in U13, not gone.
- Mouth: corners drawn down again, but it still reads as a bar with a heavy lower lip, without T-E's sculpted corners.
- Ears: still thick wedges, not thin and clean; at the look view the ear is a knob. Not worked on after the note of 20:21.
- Lower face: now 0.007 to 0.008 H narrower than T-E's at 0.820 to 0.835 H: overdone by that much. Under the jaw a hard dark line stays in the front film; the jaw's edge rises (0.022 H by code), less than T-E's reads.
- From the side: the skull is fuller and the head no longer reads as a plate before a column at the look view, but the nose is still large and stepped, the lips and chin stand as steps. No key for the profile exists in T-E (STATED).
- Cap: the band is 0.022 H high and drops to the sides and back; the dome is NOT lower at the sides in outline (0.9375 against T-E's 0.9306 at 0.050 H beside the mid line; 0.9500 against 0.9438 at 0.040) and is 0.009 to 0.019 H wider than T-E's at 0.940 to 0.950 H.
- Arms: breadth is back (0.268 against T-E's 0.267 at 0.72 H). The corner where the shoulder meets the collar is still there in the front film: the shoulders run level out from the neck; T-E's slope down.
- Collar: T-E's rim and rows are not built. Ours reads as a dark square plate with a thick ring at the neck; T-E's is a bright plain crescent with thin rim lines and the neck flaring into it. Only the plate's lift was changed.
- Gold: the hall's chroma stays 7 to 9 over S09's on block and upper arms (not nearer than pass T); forearms 4 to 10 over, not touched. The front film's arms and block are within 1.3 chroma of T-E's, but far darker (arms' median L* 54.0 against 72.6; block's mean 36.8 against 61.4).
- UNKNOWN: how the head reads at the hall's other views; only front, close and look were taken.

## Gates (each alone, no render running), on the tree of asset commit 388df58a

- typecheck (`npx tsc --noEmit`): exit 0 (21:00:18).
- `npm test`: exit 1 (ended 21:04:55): 550 of 551 tests, 76 of 77 files. RED: `tools/still-fresh.test.mjs` ("gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel"). Pushed as it is, nothing mended there, as the brief says. Run once in pass U.
- proof of the tune (`out/work/king7_Q/proof_tune.sh origin/main`): exit 0 (21:04:57): 16 slots equal (key, tune, shader text, uniforms), 0 differ; right_1 left out. `surface.ts` was not touched in pass U.
- Fresh `rm -rf dist && npm run build` and dist check before every still (stills4.sh): each exit 0. The still tool warned "free disk SHORT" at every still of this pass (0.0 to 0.1 GB free against 10 GB asked) and went on.
- glb's triangles 210,264 = manifest 210,264.
- The gates ran on the working tree before the commit; the commit holds the same nine files (compared byte for byte with the kept copy).

Sheets 0, takes 0, paid calls 0, no sign-up, nothing published. Nothing on `main`.

## All readings, as printed by out/work/king7_S/measS.sh U22 U16

```
#### hall's keys: S09's king
Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png
  upper_arm              L* 10.9/28.6/79.2 | C* 13.8/26.0/39.4 | hue 27.9/49.8/67.6 | mean rgb 117  76  53 = L* 36.6 C* 25.3 hue 55.2
  forearm                L* 27.6/49.1/76.0 | C* 25.7/35.8/50.9 | hue 47.4/53.1/63.4 | mean rgb 167 105  68 = L* 50.6 C* 37.4 hue 55.6
  chest                  L* 21.0/49.7/66.2 | C* 20.6/29.0/42.5 | hue 25.7/49.2/60.8 | mean rgb 154  99  76 = L* 47.7 C* 29.4 hue 49.2
  face                   L* 29.0/48.8/74.4 | C* 30.7/40.7/51.6 | hue 45.9/57.2/69.8 | mean rgb 168 105  63 = L* 50.6 C* 40.1 hue 57.6
  block                  L*  9.4/23.5/65.9 | C* 15.6/22.2/41.1 | hue 29.6/48.9/60.7 | mean rgb 105  63  41 = L* 31.3 C* 26.3 hue 51.9
#### hall's keys: LOOK's statues
Desert Tomb Expedition - R2 1B - 2720x1530.png
  L_face                 L* 16.5/39.8/78.8 | C* 24.0/51.4/71.4 | hue 52.0/61.6/79.0 | mean rgb 148  89  24 = L* 43.6 C* 48.7 hue 66.2
  R_face                 L*  3.0/ 9.9/29.2 | C*  4.4/15.0/35.9 | hue 34.1/53.8/66.1 | mean rgb  52  28   9 = L* 13.3 C* 18.8 hue 58.6
  R_arm                  L*  4.9/14.8/75.0 | C*  7.8/20.6/52.1 | hue 34.3/63.8/79.7 | mean rgb  89  61  26 = L* 28.4 C* 27.1 hue 72.1
  R_body                 L*  3.4/16.5/38.8 | C*  6.3/21.7/46.2 | hue 30.0/58.7/65.1 | mean rgb  75  40  13 = L* 20.4 C* 27.8 hue 59.7
#### ours, look film, pass R
gallery.look.RG.png
  upper_arm              L* 26.7/48.7/80.0 | C* 23.8/37.9/45.2 | hue 52.5/62.0/83.1 | mean rgb 159 111  67 = L* 51.1 C* 34.7 hue 66.7
  forearm                L* 42.7/69.7/86.5 | C* 27.3/37.1/44.2 | hue 58.5/74.7/87.4 | mean rgb 193 150  98 = L* 65.0 C* 34.9 hue 74.1
  face                   L* 20.7/52.5/80.1 | C* 24.9/38.2/45.1 | hue 53.5/63.3/83.8 | mean rgb 162 114  68 = L* 52.2 C* 35.5 hue 68.0
  block                  L* 29.4/51.6/82.0 | C* 28.8/38.5/41.8 | hue 56.6/65.5/83.0 | mean rgb 164 116  70 = L* 53.1 C* 35.5 hue 67.8
#### ours, look film, U22
gallery.look.U22.png
  upper_arm              L* 11.1/31.5/64.3 | C* 15.1/34.5/50.3 | hue 35.1/50.4/68.2 | mean rgb 121  70  41 = L* 35.4 C* 32.7 hue 54.9
  forearm                L* 27.2/52.5/80.4 | C* 30.0/45.3/53.6 | hue 46.2/58.7/81.0 | mean rgb 171 110  60 = L* 52.3 C* 42.0 hue 63.0
  face                   L* 13.1/33.3/66.6 | C* 24.4/44.0/53.6 | hue 43.4/50.4/69.7 | mean rgb 133  72  33 = L* 37.5 C* 40.7 hue 56.1
  block                  L* 13.2/26.7/68.1 | C* 22.1/29.7/42.9 | hue 44.8/52.1/69.1 | mean rgb 115  69  40 = L* 34.4 C* 30.5 hue 56.8
#### ours, close film, pass R
gallery.king7.close.RG.png
  face                   L* 35.2/61.5/83.8 | C* 28.1/37.7/44.4 | hue 57.0/69.1/85.9 | mean rgb 184 137  87 = L* 60.9 C* 35.6 hue 70.7
  upper_arm              L* 35.3/50.3/76.3 | C* 31.3/39.3/45.6 | hue 56.8/62.8/79.7 | mean rgb 169 117  68 = L* 53.7 C* 37.9 hue 66.0
  forearm                L*  4.8/61.5/87.6 | C* 10.0/29.1/41.1 | hue 36.1/69.8/88.6 | mean rgb 159 125  87 = L* 54.9 C* 26.9 hue 72.9
  block                  L* 35.7/57.1/70.4 | C* 34.3/39.5/41.3 | hue 59.0/69.4/78.5 | mean rgb 170 121  69 = L* 54.8 C* 37.9 hue 69.1
#### ours, close film, U22
gallery.king7.close.U22.png
  face                   L* 12.5/40.3/73.7 | C* 19.1/41.9/52.1 | hue 39.1/52.9/75.2 | mean rgb 145  88  48 = L* 43.2 C* 37.9 hue 59.3
  upper_arm              L* 20.8/32.0/57.6 | C* 22.7/32.7/46.0 | hue 40.8/51.8/64.5 | mean rgb 125  74  45 = L* 36.9 C* 32.3 hue 54.4
  forearm                L*  5.2/48.5/81.7 | C* 12.1/39.4/48.9 | hue 34.4/57.2/82.3 | mean rgb 150 102  59 = L* 47.4 C* 34.7 hue 65.3
  block                  L* 16.5/31.6/43.2 | C* 23.0/31.3/36.1 | hue 48.0/52.6/58.8 | mean rgb 107  60  34 = L* 30.9 C* 30.5 hue 53.9
#### front film U22: pass R's readings
== goldlabP (face, arms, block, band: L* chroma hue; face's 1 % over the median)
face  mean rgb 156  89  43 | L*  44.5  C*  44.8  hue  57.6 deg | darkest tenth L*  13.7, lightest tenth L*  73.9, spread  60.2 | brightest 1% L*  81.3, median L*  44.2, difference  37.2
brow  mean rgb 118  70  33 | L*  33.8  C*  33.1  hue  59.5 deg | darkest tenth L*   0.6, lightest tenth L*  74.0, spread  73.4 | brightest 1% L*  79.3, median L*  35.2, difference  44.1
arms  mean rgb 169 123  89 | L*  54.7  C*  30.7  hue  61.2 deg | darkest tenth L*  20.9, lightest tenth L*  88.9, spread  68.0 | brightest 1% L*  95.2, median L*  54.0, difference  41.2
block mean rgb 126  74  43 | L*  36.8  C*  33.8  hue  55.5 deg | darkest tenth L*  19.6, lightest tenth L*  58.8, spread  39.2 | brightest 1% L*  68.6, median L*  35.0, difference  33.7
band  mean rgb 167  92  34 | L*  47.0  C*  52.0  hue  59.7 deg | darkest tenth L*  34.5, lightest tenth L*  65.9, spread  31.4 | brightest 1% L*  76.2, median L*  44.9, difference  31.3
whole mean rgb 157  97  51 | L*  46.2  C*  41.5  hue  60.3 deg | darkest tenth L*   6.4, lightest tenth L*  82.5, spread  76.0 | brightest 1% L*  89.8, median L*  44.7, difference  45.2
== goldlabR (percentiles, dark share, thirds)
out/work/king7_L/gallery.king7.front.U22.png
  face     L* 10/50/90:  17.8  44.7  76.8 | C*  28.8  44.5  52.6 | hue  46.5  54.9  78.1 | darker than half the median: by L* 13.1 %, by luminance 28.7 %
           dark third L* 21.4 C* 30.7 hue 48.3 | mid third L* 45.3 C* 48.5 hue 55.6 | light third L* 72.0 C* 45.4 hue 73.4
  arms     L* 10/50/90:  24.3  54.0  83.9 | C*  21.4  29.8  41.9 | hue  49.4  58.5  80.8 | darker than half the median: by L* 14.7 %, by luminance 33.3 %
           dark third L* 28.2 C* 31.5 hue 50.8 | mid third L* 55.0 C* 35.7 hue 59.6 | light third L* 81.0 C* 24.9 hue 76.9
  chest    L* 10/50/90:  22.4  49.1  66.4 | C*  35.5  46.7  52.0 | hue  48.8  58.2  72.6 | darker than half the median: by L* 13.8 %, by luminance 26.9 %
           dark third L* 27.2 C* 39.6 hue 50.1 | mid third L* 48.1 C* 49.6 hue 57.7 | light third L* 63.4 C* 47.3 hue 68.9
  forearms L* 10/50/90:   1.5  41.7  73.7 | C*   2.9  38.5  45.1 | hue  35.7  53.9  76.1 | darker than half the median: by L* 26.7 %, by luminance 40.4 %
           dark third L*  8.5 C* 13.5 hue 45.2 | mid third L* 44.6 C* 40.9 hue 56.9 | light third L* 72.4 C* 40.7 hue 74.7
  block    L* 10/50/90:  24.0  35.0  50.9 | C*  29.8  32.9  39.8 | hue  51.5  53.7  60.6 | darker than half the median: by L*  2.4 %, by luminance 10.4 %
           dark third L* 27.2 C* 29.9 hue 52.1 | mid third L* 35.1 C* 33.4 hue 53.7 | light third L* 48.1 C* 38.3 hue 59.7
== robe in T-E's frame
gallery.king7.front.U22.png: robe pixels 31900 | chroma over 30: 19.5 % | field median L* 6.0, rim mean L* 43.5, rim minus field (means) 35.6 | red 4.50 %, blue 0.00 % | robe mean L* 16.2 chroma 20.7
== robe classes
out/work/king7_L/gallery.king7.front.U22.png
  L* 10/25/50/75/90/97: 5.1 5.4 6.6 23.8 42.1 58.5
  share with L* over 20 / 30 / 45 / 60: 28.4 % / 19.3 % / 8.3 % / 2.6 %
  share with chroma over 15 / 20 / 30 / 40: 46.2 % / 34.2 % / 19.5 % / 9.7 %
  light, not red (L* over 30)    share  17.0 %, L*  46.6, chroma  36.4 (over 30:  75.8 % of them), hue  58.5
  middle, not red (L* 15 to 30)  share  11.5 %, L*  22.5, chroma  25.8 (over 30:  18.8 % of them), hue  50.3
  dark (L* to 15)                share  67.2 %, L*   6.4, chroma  13.8 (over 30:   0.2 % of them), hue  35.6
  red                            share   4.5 %, L*  30.7, chroma  51.3 (over 30:  98.5 % of them), hue  36.9
== robe, close film
gallery.king7.close.U22.png: robe pixels 57350 | chroma over 30: 19.1 % | field median L* 6.4, rim mean L* 44.5, rim minus field (means) 36.4 | red 5.08 %, blue 0.00 % | robe mean L* 17.1 chroma 20.8
== eyes
out/work/king7_L/gallery.king7.front.U22.png
  eye on the picture's left: darkest row L* 44.9, 0.0083 H over the eye's middle; cheek median L* 73.0; darkest row minus cheek -28.0; the eye's own middle rows L* 59.8 | rows from the top down: 53 57 59 56 67 79 82 78 75 72 55 45 49 66 64 65 58
  eye on the picture's right: darkest row L* 29.5, 0.0264 H over the eye's middle; cheek median L* 46.4; darkest row minus cheek -16.8; the eye's own middle rows L* 44.4 | rows from the top down: 30 35 39 38 51 63 59 56 52 57 37 36 37 57 54 56 40
#### band along its length
U22 0.10 to 0.22 H: L* 30.7/37.8/50.3 C* 44.3 hue 56.1 | 0.22 to 0.34 H: L* 17.1/27.2/39.1 C* 37.7 hue 53.2 | 0.34 to 0.46 H: L* 21.8/38.5/53.9 C* 46.2 hue 56.6 | 0.46 to 0.52 H: L* 39.2/45.4/59.6 C* 52.1 hue 60.0 | 0.10 to 0.52 H: L* 21.2/36.6/51.8 C* 44.0 hue 56.2
#### look film against QB0 outside his box
King 7 box on the look picture: columns 2121 to 2720, rows 0 to 1231 (pad 0)
outside the box: 3424231 pixels; changed: 52864 = 1.5438 %; by more than 2/255: 6836 = 0.1996 %; by more than 8/255: 443; largest change 58/255; mean change 0.0250/255
inside the box: changed 38.99 % of its pixels; mean change 22.39/255
changed by more than 2/255 outside: columns 144 to 2103, rows 110 to 1091; by thirds of the breadth: [5075, 1196, 565]
their distance from the box: median 1769 px, 95 % within 1958 px, farthest 1977 px
changed by more than 2/255 outside the box: 6836 pixels in 133 patches; on gold-coloured pixels (r>g>b, r-b>50): 5189; on blue-dominant: 1; other: 1646
by signed change of the mean of the three channels: lighter 1007, darker 5829
  patch of  2281 px: columns 0.115 to 0.136, rows 0.072 to 0.182 of the frame; picture there rgb 158  83  36; mean change -1.6/255, largest 4
  patch of   364 px: columns 0.583 to 0.591, rows 0.497 to 0.544 of the frame; picture there rgb  13   5   2; mean change +6.5/255, largest 58
  patch of   339 px: columns 0.071 to 0.085, rows 0.426 to 0.470 of the frame; picture there rgb 114  60  31; mean change -1.6/255, largest 4
  patch of   338 px: columns 0.197 to 0.203, rows 0.418 to 0.471 of the frame; picture there rgb 203 129  45; mean change +2.6/255, largest 6
  patch of   273 px: columns 0.704 to 0.706, rows 0.516 to 0.570 of the frame; picture there rgb  95  38   9; mean change -1.7/255, largest 9
  patch of   256 px: columns 0.055 to 0.068, rows 0.682 to 0.696 of the frame; picture there rgb 168  92  38; mean change -2.1/255, largest 4
  patch of   247 px: columns 0.592 to 0.598, rows 0.467 to 0.508 of the frame; picture there rgb   9   3   1; mean change +1.0/255, largest 36
  patch of   228 px: columns 0.072 to 0.082, rows 0.524 to 0.542 of the frame; picture there rgb  66  31  24; mean change -1.5/255, largest 4
  patch of   208 px: columns 0.702 to 0.705, rows 0.465 to 0.505 of the frame; picture there rgb 117  50  12; mean change +0.8/255, largest 8
  patch of   203 px: columns 0.069 to 0.081, rows 0.544 to 0.562 of the frame; picture there rgb 172  93  38; mean change -1.9/255, largest 4
  patch of   179 px: columns 0.594 to 0.599, rows 0.515 to 0.540 of the frame; picture there rgb  11   3   1; mean change +0.1/255, largest 26
  patch of   170 px: columns 0.057 to 0.064, rows 0.634 to 0.650 of the frame; picture there rgb 168  90  36; mean change -2.1/255, largest 4
#### glb
triangles 210264 meshes 1 primitives 1 materials 0 nodes 1 bytes 9293616
25:      "triangles": 210264,
#### head's outline by row (clay U16)
row H   T-E width (left right of mid) | U16
0.900  0.112 (0.062 0.050) | 0.109 (0.056 0.053)
0.890  0.107 (0.057 0.050) | 0.111 (0.057 0.054)
0.880  0.121 (0.058 0.063) | 0.130 (0.067 0.063)
0.870  0.133 (0.069 0.064) | 0.135 (0.069 0.066)
0.860  0.131 (0.067 0.064) | 0.132 (0.068 0.064)
0.850  0.108 (0.062 0.046) | 0.122 (0.063 0.059)
0.845  0.102 (0.059 0.044) | 0.112 (0.058 0.054)
0.840  0.100 (0.057 0.043) | 0.101 (0.052 0.049)
0.835  0.091 (0.045 0.045) | 0.084 (0.044 0.040)
0.830  0.088 (0.044 0.044) | 0.080 (0.042 0.038)
0.825  0.085 (0.042 0.043) | 0.078 (0.041 0.037)
0.820  0.083 (0.041 0.041) | 0.075 (0.039 0.036)
0.815  0.075 (0.038 0.037) | 0.073 (0.038 0.035)
0.810  0.069 (0.036 0.034) | 0.068 (0.036 0.032)
0.805  0.069 (0.035 0.034) | 0.065 (0.035 0.031)
0.800  0.068 (0.034 0.034) | 0.065 (0.034 0.031)
0.790  0.068 (0.035 0.033) | 0.069 (0.036 0.033)
0.780  0.073 (0.038 0.035) | 0.074 (0.039 0.035)
#### blades
up axis 2, H 3.500 m, pieces 118, body piece 69825 vertices
blade pieces 24 in 2 blades; the rest over 0.70 H: 40994 vertices
  blade with its tip at 0.777 H (low side of the across axis): beside the shoulder and the collar (0.70 to 0.76 H): nearest to the figure 132.0 mm (at 0.703 H on the blade, 0.702 H on the figure)
  blade with its tip at 0.777 H (low side of the across axis): beside the neck and the head (over 0.76 H): nearest to the figure 257.2 mm (at 0.760 H on the blade, 0.723 H on the figure)
  blade with its tip at 0.792 H (low side of the across axis): beside the shoulder and the collar (0.70 to 0.76 H): nearest to the figure 232.2 mm (at 0.700 H on the blade, 0.702 H on the figure)
  blade with its tip at 0.792 H (low side of the across axis): beside the neck and the head (over 0.76 H): nearest to the figure 340.3 mm (at 0.760 H on the blade, 0.710 H on the figure)
[king7] arm l: made heavier by 1.16 (upper) and 1.11 (fore); now 0.080 and 0.054 H
[king7] arm r: made heavier by 1.14 (upper) and 1.08 (fore); now 0.080 and 0.054 H
[king7] upper arm l: thickness at 0.65 H = 0.070 H (sheet 0.060), outer edge 0.151 H
[king7] upper arm r: thickness at 0.65 H = 0.070 H (sheet 0.060), outer edge 0.150 H
[king7] pass M: MEASURE blade r: from the guard's upper face to the tip 0.1472 H; greatest width 0.0310 H at 0.30 of its length; guard across 0.0335 H
[king7] pass M: MEASURE blade l: from the guard's upper face to the tip 0.1275 H; greatest width 0.0310 H at 0.30 of its length; guard across 0.0335 H
FACES_TURNED the neck band looked up by 0.533 (area mean of the normal's up-part): left; blade facets turned 543 of 1440
```

## The block's underside against the plinth (out/work/king7_T/blockcheck.py)

```
layout: {'name': 'Plinth, right 1', 'centre': [3.45, -3.15, -75.4], 'size': [1.6, 0.7, 1.2]}
plinth's top y = -2.8000
glb lowest y = -2.8000; vertices within 1 mm of it: 152
gap (glb lowest y - plinth's top) = 0.0 mm
lowest 12 mm: vertices 285; of them not facing straight down 182; their normal y: min -0.90 median 0.00 max 0.97
  share of those wall normals turned down more than 10 degrees (normal y < -0.17): 20.9 %
  the wall alone (normal y between -0.6 and 0.6) in the lowest 12 mm: 165 vertices; normal y median 0.00; turned down more than 10 degrees: 13.9 %; more than 20 degrees: 9.1 %
```
