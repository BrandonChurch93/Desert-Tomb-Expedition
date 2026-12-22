# Candidate: the mirror beams of the Hall of Pillars as a made part (Ruling 538mv)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/pillars-mirror-beams-made-538mv`.

## What it stands on, and why

`join/candidate-494kx @ 4e18b9b9` (the newest join head at 5:22 PM) merged into my trough flames head `b039f5ac` (494mk, gated in at 4:05 PM). It stands on that stack, not on the join head alone, because 494la to 494lo and 494mk are not yet in a join head, and one of them (494lj, the beam drawn leg by leg) changed the same lines of `src/world/pillars/index.ts` that this part hooks into. The bridge dust motes (494mn) are not under it. Merges only: join 494kt, then 494kv, then 494kx, none with a conflict. A trial merge of this head onto 494kx is clean.

What was read on which head: the full page reading (three details, before and after, the stills, the frame times) on `e4dab8f4`, which holds join 494kv. After 494kx was merged in (it brings Escape's fallen pillars and my small scorpions; the hook lines did not move) the tests by folder, the type check, the gate and the three sessions of the page reading were run again, and the numbers below marked "494kx" are from that head.

## What was there

`pillars_mirror_beams` (`src/world/pillars/geometry.ts:987`): four legs of light made in code (`makeBeamPart`), with no part row. Its shader worked out three profiles along a leg: the dip in mid span, the feather at the two ends, and where the glow at a mirror sits. The judge classed it a stand-in at 4:15 PM.

## What changed

- `pipeline/pillars/build_hall_mirror_beams.mjs` (new, kept script, plain Node, no Blender): writes the two files below from the hall's own numbers. Two runs give the same bytes.
- `public/assets/pillars_treasury/hall_mirror_beams.glb` (10,112 B): one mesh, node `hall_mirror_beams`, 288 corners (4 legs of 72), 96 triangles, in the hall's own places.
- `public/assets/pillars_treasury/hall_mirror_beam_profile.png` (770 B, 4 by 256, plain numbers): the three profiles, one to a channel.
- `src/world/pillars/mirrorBeamsLoader.ts` (new): once both files have loaded, the beam mesh takes the made legs and the shader reads the three profiles from the map. The stand-in flag goes off. If either file fails nothing is changed.
- `src/world/pillars/softFx.ts`: two uniforms and one branch in the shaft shader. The worked-out profiles stay as the fallback. What depends on the eye or on time (soft rim, drifting dust, sparkle) stays in the shader.
- `src/world/pillars/index.ts`, hook lines: line 34 the import; line 213 `built.mirrorBeamMesh.userData.partId = HALL_MIRROR_BEAMS_PART_ID;`; lines 1204 to 1210 the `loadHallMirrorBeams` closure and its comment; line 1230 `loadHallMirrorBeams(blenderIo),` in the hall's `blenderReady` list.
- `src/world/pillars/assetManifest.ts`: one entry, `'pillars.mirror-beams'`, with both files.
- `src/world/pillars/mirrorBeams.test.ts` (new, 16 tests).

Shared files, every line:

- `parts/PARTS.json`: one row appended to `units.pillars.parts`, `pillars.mirror-beams` (state `built`, method `mesh`, both files with bytes and sha256, the script, `sourceCommit dc625fd9`). No other row is touched.
- `ASSETS.md`: one table line, after the `hall_sun_shaft.glb` line.
- `tools/pillars-mirror-beams-made.mjs` (new): the page reading below.

Nothing in `src/walk`, `src/scenes`, `src/parts`, `src/core`. No light added, no `.visible` write on a light.

## The mechanic, not changed

Which legs are drawn, when the beam shows and when the seal lights are the lines they were (`index.ts:254-262`, `blockoutCore.ts:2792-2793`, `pillarsBeamLegs`). The made mesh has the same corners in the same order, so the hall's draw range of 72 corners a leg holds as it is.

## MEASURED

Unit tests (`mirrorBeams.test.ts`, 16 of 16):

- The made mesh equals the legs the code makes, number for number: every place, normal and UV of 288 corners.
- Every texel of the map equals the number the shader worked out at that place, rounded to 8 bits (worst 0.5 of 255).
- Made in code the beam is 1 flagged mesh in its own row. After both files load: 0 flagged.
- Either file refused, or a mesh with another corner count: nothing changed, still flagged.
- With the made mesh on, by `desktop key`, `headset grip` and `headset trigger`, through the live step and interact paths only: legs drawn 1, 2, 3, 4 turn by turn; the seal's glow above 0 only after the fourth; the same as the hall made in code; far door after 3.05 s. Out of order: 0, 0, 2, 4. Troughs unlit: no turn, no leg. Night escape: 0 legs, seal dark; by day the legs come back.

Built page, seed 7, capture mode, view `vfx.pillars` (troughs lit, four mirrors turned, beam on the seal), rough, preview and film, each the same: row `pillars.mirror-beams` 1 mesh, drawn 1, flagged 0, flagged and drawn 0. `standinsInView()` names no mesh of the hall from the view's own eye or from three eyes at eye height (y -1.85).

Before and after, rough, 960 by 540, one sample a frame. "Before" is this same build with the beam's two files refused (4 asks, each refused), which is the legs made in code; "after" is the files served. What the graphics card is asked to draw was read by a hook in the page; the hook changes nothing drawn.

| Eye (y -1.85) | Before: beam | After: beam | Frame median before | after | Draw calls | Triangles | Points that differ |
|---|---|---|---|---|---|---|---|
| Eye 1, entrance down the aisle [0, -29.0] | 1 call, 288 corners (4 legs), map off | 1 call, 288 corners, map on | 1,411.00 ms | 1,424.60 ms | 104 and 104 | 152,227 and 152,227 | 1,327; greatest 2 of 255 |
| Eye 2, mid hall across the second leg [0.4, -34.6] | same, map off | same, map on | 938.20 ms | 936.50 ms | 86 and 86 | 116,357 and 116,357 | 2,372; greatest 8 of 255 at 1 point, all others 2 or less |
| Eye 3, before the far door onto the seal [0, -47.2] | same, map off | same, map on | 807.05 ms | 810.05 ms | 74 and 74 | 101,815 and 101,815 | 2,602; greatest 1 of 255 |

- Frame time: median of 24 frames after 3 to settle, each frame read back, by software drawing in a browser with no window on this machine. Not a headset's number. The spread within one arm is larger than the difference between the arms (Eye 1: least 1,362.40 and most 1,541.80 ms before; 1,365.40 and 1,562.20 ms after), so no cost or saving is shown either way.
- The baked map as it sits on the graphics card was read back: 4 by 256, 0 of 3,072 numbers differ from the file.
- "Points that differ": of 518,400 points of the still, how many differ at all between before and after, and the greatest difference. In an earlier run of the same tool (before join 494kv was merged in) Eye 2 gave 2,371 points and a greatest difference of 2: one point of the "before" still differs from run to run (why: UNKNOWN).

Quest 3 software session (the emulated headset, two eyes, rough). The test puts the walker at each mirror and sets the troughs lit; the turn itself is the session's own press:

| Session | Legs drawn after turns 1 to 4 | Beam on the seal | Map | Row after the fourth | Door | Night | Day again |
|---|---|---|---|---|---|---|---|
| Files served, right controller squeeze | 1, 2, 3, 4 | no, no, no, yes | on | drawn 1, flagged 0 | asked open after 184 ticks | 0 legs, row drawn 0 | 4 legs |
| Files served, the page's `interact()` (the E key's function) | 1, 2, 3, 4 | no, no, no, yes | on | drawn 1, flagged 0 | asked open | 0 legs, row drawn 0 | 4 legs |
| Files refused, right controller squeeze | 1, 2, 3, 4 | no, no, no, yes | off | drawn 1, flagged 1 | asked open | 0 legs, row drawn 0 | 4 legs |

- The hall was drawn 128, 176 and 152 ticks after the walker was put in it (its section shown once ready); the turns begin after that.
- Session frame, 30 frames with 4 legs drawn: 311.2, 372.5 and 313.9 ms mean in the three sessions (software drawing, emulator; not a headset's number).

Stills, unmarked, saved by the tool, not opened by me: six, at `reports/king1/mirror-beams-538mv/stills/` on `agent/king1-restart` (before and after from each of the three eyes), commit `ce8e7c3f`. First 16 of each file's sha256, before then after: Eye 1 `231392ab204cd6e8`, `1e9071595e1d3620`; Eye 2 `f1b210e1acd1a4c2`, `96c696a1dbf16aef`; Eye 3 `f4fff9d77c8c4a3e`, `759a7a1d070225e0`.

## If a file fails

The beam still shows: the legs made in code stand and are counted (1 flagged and drawn; `standinsInView()` names `pillars.mirror-beams x1`). This follows Ruling 538mt's line for the flames (keep the flagged fallback drawn). There is no quiet re-ask yet.

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture src/world/treasury src/world/escape src/world/burial src/world/gallery src/world/ramp parts`), 494kx: 215 files, 1,128 of 1,128. (With 494kv: 214 files, 1,125 of 1,125.)
- Type check, 494kx: 0 errors. Start gate, 494kx: 14 PASS, 0 FAIL (5:22 PM).
- `node tools/pillars-mirror-beams-made.mjs` with 494kv: every check holds, ends with 0 (three details, before and after, three sessions; about 14 minutes). With 494kx, the three sessions again (`--tier none --no-before-after`): every check holds; legs 1, 2, 3, 4 in each, night 0 legs, day 4; the hall drawn after 120, 112 and 152 ticks.
- The whole-repo run is off for this builder; the joiner runs it at merge.

## UNKNOWN

- How the beam looks: no picture was opened and no look trial was run. By the numbers the still changes by at most 2 of 255 at every point but one (8 of 255, Eye 2).
- A real Quest 3 headset: frame time and look.
- The seal's glow on the page: read in the unit tests (the gold's emissive strength); on the page only the state `sunBeamHitsSeal` and the row were read.
