# Round 33 trace: where the camp's sun and sky reach the key room in ordinary play

Read and measured on `agent/keyroom-inspect-lamp-r31` `ecfab669` (no change made); the camp, culler and engine lines named here read the same on origin/main `0a012183`. Nothing was built, rendered or captured; no light, source, prompt or setting was changed. A code measurement is not a picture. Every number is MEASURED unless marked STATED or UNKNOWN.

## 1. The answer in short

- The key room has no opening to the sky (`world/layout.json`: way in from the blade bridge, far door to the gallery). No sunlight "reaches" it through anything.
- It is lit from outside all the same, because the camp's two lights are whole-scene lights with no range and nothing in ordinary play turns them down: `camp_sunset_sun` (directional 2.6) and `camp_open_sky` (hemisphere 1.05). The culler leaves lights on when it leaves a room's meshes out; the engine draws the blockout with no shadow maps; so both fall on every key room face that faces them, through rock.
- The approved test view of the key room (`keyroom.test`, the view compared with S07) does turn them down: sun 0.04, sky 0.06, with the engine's own words "underground: no daylight; the rooms' own fires light them". Ordinary play has 65 times that sun and 17.5 times that sky. So the look approved against S07 was made without them, and play adds them.

## 2. Mechanism, by file

| What | Where | Reading |
|---|---|---|
| Sun | `src/world/camp/index.ts` 371-392, `src/world/camp/spec.ts` 256-268 | `camp_sunset_sun`, DirectionalLight 2.6 #ffd299, elevation 34, azimuth 68, toward the light [0.77, 0.56, 0.31], group `sun`, area 1, `castShadow = true`, no range |
| Sky | same | `camp_open_sky`, HemisphereLight 1.05, sky #ffe4be, ground #9e6e42, group `sky`, area 1, no range |
| Culler | `src/scene/roomCulling.ts` 229 | `if (node.isLight) continue;` meshes of undrawn rooms leave the drawing, lights stay ("a fire in a room that is not drawn still lights its neighbours"). In the key room the camp is not drawn; its lights are on |
| Shadows | `src/core/engine.ts` 474 | `shadowMap.enabled = false` for the blockout scene: the sun's `castShadow` does nothing; no rock stops it |
| Play | `src/core/engine.ts` 428-439 (reset) | exterior air, exposure 1.0, `setReadingTestLighting('default')`: sun 2.6, sky 1.05. Nothing in the walk changes them (probe b) |
| Test view | `src/core/engine.ts` 1563-1567 (`setUnitTestView`), `src/scenes/blockout.ts` 1181-1193 | `setReadingTestLighting('dark')`: sun 0.04, sky 0.06; dark haze FogExp2 #07090f 0.016; exposure 1.12 |
| Key room code | `src/world/keyroom/` | nothing handles a directional or hemisphere light |
| Escape | camp / escape unit | sun and sky stay 2.6 / 1.05; `escape_night_moon` directional 0.85 #b8cceb is added, no shadow |
| Environment map | scene | `scene.environment` null: no other ambient term |

`config/look.json` STATES sun 4.2 #ff9b42 and sky 0.18 #2a3f66; the camp spec differs (not this unit's to judge).

Probe b (`probe-test-view.txt`, node, 0 GPU draws): play sun 2.6 / sky 1.05 / Fog near 58 m far 215 m / exposure 1; test view sun 0.04 / sky 0.06 / FogExp2 0.016 / exposure 1.12; back to play after reset.

## 3. Direct, ambient and the two wall lights

Mean light arriving on key room faces met by 3600 sight lines through the walking camera (luminance of colour x intensity x falloff x N.L; as drawn, so no shadow test). `probe-sun-sky.txt`.

| State (ordinary play) | Direct: camp sun | Ambient: camp sky | Far wall torch | Right wall torch | Bridge fires | Carried torch | Sun and sky share |
|---|---|---|---|---|---|---|---|
| Dark look, way in, tick 15583, z -65.0 | 0.547 | 0.549 | 0 (unlit) | 0 (unlit) | 0.785 | 0 as walked | 58.3 % (floor 92.5 %) |
| Same, torch carried on purpose | 0.547 | 0.549 | 0 | 0 | 0.785 | 3.908 | 18.7 % (floor 81.7 %) |
| Lit, tick 15661 | 0.885 | 0.553 | 34.4 | 2.2 | 0.61 | - | 3.7 % (floor 10.9 %) |
| Key taken, tick 15693 | | | | | | | 2.4 % |
| Stop, tick 16366 | | | | | | | 4.3 % |
| Escape, from the gallery, tick 21963 | 0.041 | 0.518 | 0.476 | 0.035 | - | - | 50.4 % of the far door sides and far wall |

- Direct (sun): one-sided. Per face: left wall 1.40, floor 1.01, far wall 0.55-0.57; 0 on the right wall, entry wall and ceiling. Hard, even, warm; no falloff, no shadow.
- Ambient (sky): everywhere. Per face: walls 0.52, floor 0.84, ceiling 0.20. This is the term that fills what the torches leave dark.
- Far wall torch: the room's main light once lit (34.4 mean in frame). Right wall torch: 2.2 mean in frame at that tick. Both 0 before the walker lights them.
- Reach test (every room drawn, rays against built meshes): a built thing stands between the sun and 110 of 111 sun-facing faces at tick 15583 (25 of 25 at 16288, 17 of 17 at 22080). 1 of 3936 upward lines meets nothing built at 15583; 0 later. So with shadows or a range the sun would give nothing and the sky next to nothing.
- In the approved test view the same faces would get (MEASURED per-face values scaled by the STATED 0.04 / 0.06): sun 0.022 on the left wall, 0.016 on the floor; sky 0.030 on walls, 0.048 on the floor. Play: 1.40 / 1.01 and 0.52 / 0.84.

## 4. Against kit/04-LOOK.md and the approved targets

`kit/04-LOOK.md` sha256 5c907eba...; S07 sha256 4e7c0154...

| LOOK line | What it says | Ordinary play, by code |
|---|---|---|
| 47 | Light always comes from a thing; no place is lit with nothing to explain it | Sun and sky light the room with no thing and no opening to explain them |
| 51 | Every room starts dark; "dark" allows only the light through an opening `world/layout.json` gives (roof hole of the hall of pillars, doorway at the top of the ramp) | The key room has no such opening; before its torches are lit sun and sky are 58 % of what arrives (92 % on the floor) |
| 30 | Gives it away: a room that can be read before it is lit | Follows from the row above: UNKNOWN in a picture until the test in section 6 |
| 54 | By the escape the sun has set | Sun and sky stay at day strength in the escape |
| 56 | S12 doorway: the key room's two wall torches and the gallery torches; no other light stands in that doorway | From the gallery at tick 21963 sun and sky are 50.4 % of what arrives on the far door's sides and far wall |
| 58 | `sun` is the direct low sun outside, `sky` the open sky's soft light outside; no fill group | Inside, the sky acts as the fill the line rules out |

S07 (room from the way in, far door shut, both wall torches lit) shows only the lit look. The pictures compared with it and approved (rounds 17, 18: `keyroom.test` and the doorway camera) were made in the test view: sun 0.04, sky 0.06. `picture-measure-b.txt`: S07 mean 75.7, darkest tenth below 20.0; round 18 doorway picture mean 71.9, darkest tenth below 18.5. No existing picture shows the key room from the doorway camera in ordinary play's light, and none shows it from there with the camp lights dark: the matched view is missing.

Existing pictures that do bear on it (round 24, main `a4468e49`, return approach z -72.99, tick 21963; wall torches on that main were weaker than on this tree, so this tree's code numbers do not apply to them). `picture-measure.txt`, 8-bit luma, whole frame / floor and sand / pedestal: as built 127.1 / 153.8 / 144.0; camp sun and sky dark 99.1 / 107.5 / 105.0; camp sun alone 57.3 / 83.2 / 62.0; camp sky alone 66.1 / 74.1 / 81.2; far wall torch alone 37.5 / 30.1 / 39.2; right wall torch alone 35.1 / 25.5 / 31.4; every light dark 26.9 / 12.8 / 24.3. Seen in the unmarked pairs (`pairs/`): the sky alone makes the whole room evenly readable; the sun alone lights the left wall and floor flat; each wall torch alone gives a pool that falls off.

## 5. Hypothesis (not a finding)

The camp's sun and sky in the key room are a side effect, not an intended source: whole-scene lights left on by the culler, with no shadow to stop them, turned down by hand only in the test views. They are contrary to LOOK 47, 51, 54, 56 and 58, and they are absent from the pictures approved against S07.

What code cannot decide: how much of it the eye sees. In the lit look they are 3.7 % of the arriving light on average (10.9 % on the floor), which may pass unseen or may lift the shadows S07 keeps dark. In the dark look they are more than half, which should make the room readable before it is lit (LOOK 30). Open as well: ordinary play also differs from the test view in exposure (1.0 against 1.12) and haze (none within 58 m against FogExp2 0.016), so a play picture will not equal the approved one even with the camp lights dark.

## 6. The smallest test that would decide it (suitable host; runtime control only, no source change)

Unmarked matched pairs, same tick, same camera, one thing changed: `camp_sunset_sun` and `camp_open_sky` intensity.

1. Lit look, doorway camera, S07's state (`keyroom.test`: both torches lit, slab 0.7 m down, far door shut). Still A as the test view stands (0.04 / 0.06). Still B the same with the two lights at play's 2.6 / 1.05 and nothing else changed. Put A, B and S07 side by side; measure the same shadow patches (floor away from the torches, lower left wall, ceiling). Decides whether play's sun and sky move the lit look away from S07.
2. Dark look, ordinary play as walked, tick 15583, walker (0, -65.0) at the way in, wall torches unlit. Still C as built; still D with the two lights at 0. Decides LOOK 30 and 51: can the room be read before it is lit, and is that reading the camp's.

Two stills decide the lit look; four decide both. Pass for "contrary and visible": B's shadow patches stand further from S07 than A's, or C reads the room and D does not.

## 7. Not reached

No picture of the key room in play's light from the doorway camera; no matched pair with the camp lights dark on this tree. Pale shapes at the left edge of the round 24 return pictures stay pale with every light dark: lit by no light; what they are is UNKNOWN and not traced (not key room geometry).
