GALLERY HALL - TRIAL 1 KEPT (in work) - near end wall round the Key Room doorway. Dec 11, 3:40 AM MT. Mail 1 of 2 (10 pictures a mail; the second holds the other judge-view pairs).

COMMIT (one commit, pushed plain to quality3/hall): f1b2b3f4b988292078436d7837c1489adf4d48d6 (parent 1e77156519f58935c8a886fdf7c6b0f8b4da2170). Message carries "lead ruling C" and the three numbers; trailer once.

FILES (8, all under my unit):
- public/assets/gallery/architecture/end_wall_south.glb (new, 5,520 bytes, 50 triangles, a real asset file)
- public/assets/gallery/architecture/lightmaps/pack_0..3.png
- public/assets/gallery/architecture/placement.json, manifest.json (manifest re-derived by tools/gallery-architecture-inventory.mjs --write)
- src/world/gallery/architecture/loader.ts (the new part's name added to three lists; 11 lines)

WHAT IT IS (MEASURED from the glb): painted wall at z -70.25 wearing the side walls' maps (wall_side, no new texture); door pier with jambs 0.4 m wide, fronts at z -70.32; flush panel over the door (no hood: that is Trial 2); reveals 0.32 m deep back to the Key Room shell at z -70.0; opening 1.0 x 2.005 m.
CHANGE SINCE MY 2:42 MAIL: the sill is gone (52 -> 50 triangles). MEASURED by reading the scene: the doorway already has a drawn threshold (corridors_portals_minor, y -3.503/-3.516, z -70.18..-70.0, not mine). My sill lay over it and showed as a dark strip from inside the Key Room. Without it the threshold looks as before. The baked light is the same bake; the 340 texels of the sill's chart are left empty.

PROOFS
a) Lightmap, MEASURED: texels changed per sheet 57,121 / 57,121 / 57,118 / 54,830. CORRECTION to my earlier wording: 948 of them per sheet lie up to 2 texels OUTSIDE the exact rectangle [0.55, 0.25, 0.30, 0.19168] - the sampler's margin, which repeats the wall's edge. All 948 were empty (0,0,0,1) at 1e771565; the nearest texel that held anything is 78.7 texels from the rectangle. Past rectangle + 2 texels: 0 changed, all four sheets. PNG side chunks kept.
b) Pictures attached: gallery-back-rough (judge view), walking view near the door, walking view mid hall, before and after, unmarked, 1280x720.
c) Key Room side, door open / half / shut (after x3 attached, before-half attached, the other befores in mail 2). MEASURED: pixels differing from baseline 8,386 / 5,423 / 3,184 of 921,600, all inside the door opening (columns 533-760, rows 177-605). STATED from the pictures: what shows of the new wall is its thickness only - the reveals, as dark strips at the door's sides where baseline showed slivers of background - plus the hall's wall through the open door. Nothing covers the opening; no flicker seen in three states (stills only, no motion capture). Console lines of concern: 0. Walker: no collision, layout, route or mechanism file is in the diff (MEASURED from the commit); the wall is not a collider (the colliders are the lead's col_6:20 / col_6:22, unchanged). A walk-through in the emulator was NOT run - UNKNOWN by test, offered if wanted.
d) Frame time, software renderer, 1280x720 rough, 15 draws a round, one page, wall hidden / shown / hidden / shown / hidden, median ms (MEASURED):
- judge view gallery-back: 1662.2 / 1683.0 / 1656.6 / 1695.6 / 1680.6 = +1.4 % (min 1596.3-1644.3). Gated at 2 %: within.
- walking near the door: 1014.9 / 1182.1 / 1013.7 / 1172.4 / 987.1 = +17.1 % (reported, not gated: lead ruling C)
- walking mid hall: 1753.8 / 1837.6 / 1757.9 / 1802.1 / 1773.1 = +3.3 % (reported, not gated: lead ruling C)
- judge view gallery-fwd (wall behind the camera): pixel-identical to baseline, 1827.3 against 1838.0 ms.
- draw calls 158 -> 159 (back), 125 -> 126 (near), 150 -> 151 (mid). Triangles in a sample draw 922,923 -> 922,973; 356,219 -> 356,269; 628,559 -> 628,609. Placed triangles 86,978 -> 87,028; placements 70 -> 71.
- Lead ruling C numbers from the first cut, as ordered: judge view +0.8 %; near the door +17 % (1013.6 to 1178.0 ms); mid hall +3.3 % (1768.8 to 1833.1 ms).
Hidden in the page equals the baseline build (same calls, triangles and times, measured in a separate baseline build at 02:50).

OTHER JUDGE VIEWS (MEASURED): gallery-s08-rough, gallery-s08-film, gallery-look-film do not show the wall. They differ from baseline on the gilded pillars and statues only: mean -0.4 to -0.8 of 255, largest 94-98. STATED cause: the hall's reflection capture now sees a wall where it saw bright background. I see no worse look in them; pairs in mail 2.

TESTS (MEASURED): npm run typecheck exit 0. node tools/gate.mjs --start: 14 PASS, 0 FAIL. npm test: 686 of 687; the one that failed is tools/still-fresh.test.mjs, a TIMEOUT at 300 s, not a pixel difference (it had to build dist inside its own timer while 103 other files ran). Run alone on the same tree with dist built: pass, 224.5 s. Earlier heads took 207-226 s alone, so its margin is thin on this machine.

DISK: 1,405 MB free on / now. NOTE: it read 996 MB for about a minute at 3:33 because npm test built dist by itself; I deleted dist at once (1,380). Below your 1,000 line, so I am telling you. Superseded takes of mine deleted (regenerable).

MEASURED vs STATED: all numbers above are measured. STATED only: that the look is better (my eye: the cream holes are closed in every view that looks back; the wall reads as worn painted wall; nothing else looks worse), the cause of the gilding difference, and the bake's stand-in boxes for the kings. My own score is not offered as a result.

NOT IN THIS TRIAL: the raised slab still shows as a flat brown panel over the door from the hall (Trial 2, the hood, is baking now). The slab's hall face is flat brown with no relief - the slab is not mine.

ASSETS.md ROW (proposed, for integration; I have not edited ASSETS.md):
| `public/assets/gallery/architecture/end_wall_south.glb`, worn with `maps/wall_side_{albedo,normal,orm}.png` in the same architecture directory (no new texture); its baked torch light is the rectangle [0.55, 0.25, 0.30, 0.19168] of `lightmaps/pack_{0,1,2,3}.png` | Near end wall of the Gallery of Kings round the doorway from the Key Room: painted wall, door pier with inscribed jambs, panel over the door, reveals. New part; closes the open end of the hall and supersedes nothing. | stand-in | `quality3/hall` at `f1b2b3f4b988292078436d7837c1489adf4d48d6` | Script-made glTF (50 triangles, two UV sets) and a Blender Cycles bake of the sixteen wall torches, 512 samples, 30 texels a metre; placement and manifest rebuilt with `tools/gallery-architecture-inventory.mjs --write`; no camera, route or collision change. Recipe: see question below. |

QUESTION (not a blocker): the four scripts that make the wall and its light (make_south_wall_v3.py, south_bake.py, apply_south_v2.py, apply_trial1_v3.py) lie in my ignored out/work/q3/bake/. kit/06 wants the script under pipeline/. pipeline/blender/gallery/ is the untracked folder I must not add. Tell me where they go (my proposal: pipeline/blender/gallery_hall/ plus reports/gallery/q3-end-wall-south-RECIPE.md, as a second commit) and I will add them; until then the row's last cell is open.

NEXT: Trial 2 (hood) bake is running; then pictures with the slab raised and lowered, the Key Room side, and the frame times; then I ask the judge for the first re-judge.
