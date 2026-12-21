# Gallery hall, quality 3, win-back 6: what stands beyond the south wall is drawn only inside the Key Room doorway (in work)

Branch `quality3/hall`, on top of `7cfd887987ddbd73e38c388345f31889cd4b3910` (win-back 5, the shell liner). Ordered
by the lead on Dec 11, 4:51 PM MT (the conditions of that mail), kept with this unit at 6:33 PM MT ("0 differing px
or revert"), and ordered again at 9:12 PM MT as step 6. It is a cost step: the picture is meant to stay what it was.

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720 unless said, builds
served from `/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides
the gate.**

## What changed

- `src/world/gallery/architecture/doorwayScissor.ts`, new. While the picture's own camera stands strictly inside
  the hall and the hall is closed, each object that lies wholly beyond the south end wall's back (every corner of
  its box past z -70.02 by 5 mm or more) is drawn with the scissor set to the Key Room doorway's rectangle on
  screen, and the scissor is put back exactly as it stood straight after that object.
  - Rectangle: the box round the opening's 8 corners (x -0.52 to 0.52, y floor -0.02 to floor +2.025, z -70.32 and
    -70.02), widened 2 px on every side. If any corner is not in front of the near plane, nothing is clipped in
    that picture.
  - "Strictly inside": the eye at least 0.12 m from the wall's face and from every other bound of the hall, and
    never nearer than the reach of the near plane's farthest corner plus 2 cm.
  - "The hall is closed": every piece of the shell (`arch_end_wall_south`, `arch_wall_side`, `arch_floor`,
    `arch_ceiling`, `arch_beam`, `arch_end_wall` and the liner `gallery_shell_liner`) is in the scene, drawn whole,
    where it first stood, of a solid material. If not, nothing is clipped.
  - Only the picture's own camera: a plain perspective camera drawing to the screen or to the recorder's target.
    Room-mirror captures, cube faces, shadow passes and cameras with a slanted near plane are left alone.
  - The scissor that already stands (film tiles, a target's own) is kept: the doorway's rectangle is cut down to
    it, and where the standing scissor cannot be told for certain nothing is clipped.
  - Hooks: the before and after hooks are put on as a pair, call whatever hooks the object already had, are
    checked each picture, and an object whose pair is no longer whole is drawn unclipped and let go.
  - Only three's own materials that test the depth already drawn are clipped; a hand-written `ShaderMaterial` is
    never clipped.
- `src/world/gallery/architecture/doorwayScissor.test.ts`, new: 21 tests of the rectangle and the rules above (the
  8 corners and the pad; near plane; view offsets and pixel ratio; inside the hall or not; wholly beyond the wall or
  not; the standing scissor kept and restored; the hooks kept, checked and failing open; the liner's hole inside
  the clip box; 6,000 lines of sight past the liner all falling inside the rectangle).
- `src/world/gallery/architecture/loader.ts`, 8 lines: the module is made with the shell's pieces, removed with the
  hall, and asked once before each of the hall's own meshes is drawn. STATED: the 4:51 PM ruling names "one new
  file ... plus one new test file"; these 8 lines of wiring are in the hall's own loader and are the only other
  change.
- Nothing else: no other unit's file, no engine file, no existing test or tool, no shared shader chunk, no draw
  order, collision, route, timing or sound.

## MEASURED

Builds: base `dist_base` (code `9ea7a636ef1b`, the hall as at `242c116b`), head `dist_w5` (`1dae8d61ba88` =
`7cfd8879`), trial `dist_w6` (`5bd153d02412` = this commit's tree). Dec 11, 9:03 PM to 10:26 PM MT.

### One page, the clip at work against the clip held off (the 0 px proof)

Same page, same state, each view drawn twice: once as built, once with the browser's scissor switch held off for
the clipped objects. Pixels read back and compared by code.

| tier | views | views with any differing px | views where objects were clipped | most objects clipped in one view |
|---|---|---|---|---|
| rough | 228 (235 draw pairs) | **0** | 124 | 86 |
| film | 23 | **0** | 20 | 1,392 (film adds up many jittered draws) |

Rough views: stills `gallery.test`, `gallery.look`; near-door; gallery-fwd; gallery-back from z -96.0; the doorway
walk in and out (18 + 18) and through the threshold (10 + 10); 17 odd views; the hall north and south (32 + 32); the aisles (8 + 8); door slab open, half and shut (8 views each);
`keyroom.test` and 6 Key Room-side views; `burial.test`; `scorpion.test` and 4; `scorpion.fit` and 1; 7 Burial and
Bridge views; 11 other stills (bridge, corridors, hands, message, camp, ramp, front); 1920x1080 (5) and 1080x1920
(3). Logs: `sc6_rough_part1.log` (176 views; that browser closed at view 177, a fork failure of the machine, not a
page error), `sc6_rough2.log` (the other 59), `sc6_film.log`.

### Page against page (head, trial, head again), and the stray pixels

One page a build. The two head pages agree at 0 px at near-door, gallery-back and gallery-fwd. Trial against head:

| view | differing px | where |
|---|---|---|
| near-door, fires lit and out | 1 | (1157,300) |
| gallery-back | 1 | (991,121) |
| gallery-fwd | 3 | (947,48), (272,91), (504,230) |
| `gallery.look` rough | 0 to 2 | |
| `gallery.look` film | 12 to 30 (the two head pages differ by 6 to 18) | |

Eight fresh pages, head and trial by turns (`stray.log`): the 4 head pages agree with one another; trial pages 2
and 4 agree with head at all three views (0 px); trial page 6 has the (1157,300) pixel; trial page 8 has 2 px at
gallery-fwd and 1 at gallery-back. **On every one of those pages the clip at work against the clip held off is
0 px.** (1157,300) is on record as a same-build stray (`q3-trial5-heap-skirt.md`: trial 4 gave two pictures on two
pages), and the gallery-fwd pixels differed between two head pages at win-back 3.

### Frame time, 30 draws a leg, one session: base, trial, head, trial, base

| view | base | trial | head | trial against base | head against base |
|---|---|---|---|---|---|
| near-door (fires lit) | 1543.9, 1540.9 (mean 1542.4, spread 0.19 %) | 968.8, 974.4 (mean 971.6) | 1638.2 | **-37.01 %** | +6.21 % |
| `gallery.look` rough | 2255.4, 2255.9 (mean 2255.65, spread 0.02 %) | 2211.4, 2202.8 (mean 2207.1) | 2218.8 | -2.15 % | -1.63 % |

Median ms. Near-door: 147 draw calls and 356,315 triangles at trial and head alike (base 145 and 356,271).
`gallery.look`: 255 and 1,129,770 at trial and head (base 254 and 1,138,724). Log `w6w.log`.

### Hooked objects, by unit

434 objects carry the pair of hooks (three's standard material 229, basic 167, hand-written shader 36 and never
clipped, physical 2): blockout colliders 134, ramp 49, hands and tools 35, camp 34, bridge 32, treasury 29,
explorer hands 26, front 25, pillars 25, Key Room 21, iron torch holders 7, bridge to Key Room 5 + 2, escape 5,
props 4, corridors 1. No file of those units is changed: the hooks are set on the live objects from the hall's
module, and taken off again with the hall.

### Gates

- `npm run typecheck`: clean.
- `npm test`: 108 files, 728 tests, 727 passing. The one that does not: `tools/still-fresh.test.mjs`, 1 px, inside
  the full run only; alone it passes (1 of 1, 200.6 s), as at win-back 5.
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- Free space: / 1,657 MB, `/dev/shm` 1,679 MB (10:26 PM MT).

## STATED

- The page-against-page pixels are spark and page-state strays, not the clip: they move from page to page of one
  build, and the clip at work equals the clip held off on each of them.
- The picture is unchanged by eye at near-door, `gallery.look`, gallery-back and gallery-fwd (pairs on
  `pictures/hall`).
- The gain is large here because this host works out every pixel of every object in software; a graphics card
  that throws hidden pixels away early will gain less.

## UNKNOWN

- Why one page of a build holds a stray pixel and the next does not. gallery-back (991,121) has not been seen on a
  head page before.
- Escape views in the gallery: the scene served here has no `escape.test` view, so the clip and the liner in the
  collapse states are not measured. If the collapse opens the hall's shell by moving or hiding one of its pieces,
  the module stops clipping (STATED from its rule, not measured in that state).
- The figure on the judge's host.

## Where the win-back stands

Near-door on this host: 971.6 ms against a base of 1542.4 ms, -37.01 %, inside the +2.0 % limit. The judge's last
figure (win-back 5): +7.81 %. The judge is asked for the near-door gate re-check and the loss check at this head.
