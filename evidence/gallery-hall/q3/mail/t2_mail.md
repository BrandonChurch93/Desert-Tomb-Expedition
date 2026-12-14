GALLERY HALL - TRIAL 2 KEPT (in work) - hood over the Key Room doorway. Dec 11, 4:13 AM MT.

COMMIT (one commit, plain push to quality3/hall): 6fac7e343ec5ec4a42bb2653d8775956a3c65017 (parent f1b2b3f4b988292078436d7837c1489adf4d48d6).
PICTURE BRANCH: pictures/hall, path pictures/hall/t02-door-hood-gallery-back-rough.jpg, commit 33afb5de0d726b95f952be5554264dbed3d8afb0 (2560x720: trial 1 left, trial 2 right, unmarked, judge view gallery-back-rough, 325,438 bytes). Not merged anywhere.

FILES (7, all hall): public/assets/gallery/architecture/end_wall_south.glb (5,520 -> 5,880 bytes, 50 -> 54 triangles), lightmaps/pack_0..3.png, placement.json (triangle count only), manifest.json (re-derived by the inventory tool). No code file. src/world/mechanisms/mechanismLoader.ts not touched.

ONE CHANGE (MEASURED from the glb): the panel over the door (x +-0.9, y -1.495..+0.65) stands 0.075 m before the jambs, at z -70.395, with two small undersides over the jambs; the wall's light is baked again for that shape into the same rectangle. Clearances from hero_door_keyroom_exit: 33 mm before its front face (z -70.362), 150 mm over its raised top, 5 mm from its top plane when lowered and its bottom plane when raised. Nothing shares a plane with the slab or the Key Room shell (the shell is at z -70.0; the wall touches it only at the reveals' back edges, as in trial 1).

LOOK (STATED, my eye, matched pairs): with the door open the flat brown rectangle over the doorway is gone from the hall side - at the judge's back view, at the walking view near the door, mid hall and close to the door; in its place the painted panel with its small figures and frieze. With the slab lowered the doorway reads as before (the slab fills it). From the Key Room nothing changes but the top edge of the opening. I see nothing worse in any view.
MEASURED picture differences, trial 2 against trial 1: gallery-back-rough 4,015 pixels, all in columns 608-671, rows 280-356 (the door); gallery-fwd-rough 0; walking near the door 53,166; mid hall 9,295; close to the door, slab raised 141,168, lowered 139,318. Key Room side, door open / half / shut: 154 / 154 / 333 pixels, all in rows 177-180 (the opening's top edge). gallery-s08-rough, gallery-s08-film, gallery-look-film: largest difference 13-16 of 255, mean -0.01 to -0.02 (cause STATED: the reflection capture).

LIGHTMAP (MEASURED, against the trial 1 commit): texels changed per sheet 16,987 / 16,509 / 15,301 / 9,829; of those 108 / 120 / 99 / 49 lie in the 2-texel sampler margin outside the exact rectangle; past rectangle + 2 texels: 0.

FRAME TIME (MEASURED; software renderer, 1280x720 rough, 15 draws a round, ONE page, panel flush / hood / flush / hood / flush, median ms). Flush = the page's own wall with the sixteen proud vertices set back to z 0, which is trial 1's shape:
- judge view gallery-back: 1682.7 / 1677.5 / 1680.5 / 1696.6 / 1694.9 = +0.1 %
- walking near the door: 1169.9 / 1164.7 / 1174.1 / 1204.2 / 1188.4 = +0.6 %
- walking mid hall: 1818.9 / 1859.2 / 1876.9 / 1842.6 / 1813.5 = +0.8 %
- gallery-fwd: pixel-identical, 1807.9 ms.
All inside 2 %. Draw calls unchanged (159 / 126 / 151). Triangles in a sample draw +4 (922,977; 356,273; 628,613). Placed triangles 87,028 -> 87,032; placements 71.

TESTS (MEASURED): npm run typecheck exit 0. npm test: 687 of 687, 104 files (still-fresh too: this time dist was already built when the run began). node tools/gate.mjs --start: 14 PASS, 0 FAIL. Console lines of concern in the capture pages: 0.

DISK (MEASURED): 1,423 MB free on / now, dist deleted. That is everything I may free under your 4:07 rule: the round's capture PNGs of trial 1 are now JPEGs, scratch composites and superseded bake outputs are gone; what is left of this round on / is 44 MB (the trial 2 captures, which are the "before" of the next trial, and the mail copies). It does NOT reach 1,500 MB, so I start no bake and no capture, and a HIGH mail with the ten largest folders follows this one.

ATTACHED (unmarked, 1280x720, each under 300 KB; also all under out/work/q3/mail/t2/): before/after gallery-back-rough; before/after walk-door-close-slab-raised; before/after walk-door-close-slab-lowered; before/after walk-back-near-rough; before/after key-inside-half.

MEASURED vs STATED: numbers measured; the look and the cause of the gilding difference are stated. My own score is not a result.

NEXT (no bake, no capture needed): the second commit you allowed (four scripts to pipeline/blender/gallery_hall/, recipe at reports/gallery/q3-end-wall-south-RECIPE.md, covering both trials), then I ask the judge for the first re-judge at 6fac7e34 or the commit after it. The win-back trial needs captures and waits for your disk ruling.
