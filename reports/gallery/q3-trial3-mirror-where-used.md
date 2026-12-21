# Gallery hall, quality 3, trial 3: the room mirror is read only where it is used (in work)

Branch `quality3/hall`, on top of `32012cf56f3c4639b9b66bbe493767dd19f542e1`. A cost trial: no picture changes.

## What changed

- `src/world/gallery/lighting.ts`: `applyGalleryFireLight` takes a new option, `mirrorOnlyWhereUsed`. With it set,
  the fragment program leaves out the mirror's diffuse read (the unified law already throws its result away:
  `iblIrradiance = vec3( 0.0 )`) and makes the mirror's specular read only where its weight is above 0. The weight is
  `galleryLum / ( galleryLum + uGalleryEnv )`, exactly 0 wherever the baked firelight is 0: everywhere while no fire
  burns, and in the spots no fire reaches once they burn. The program gets its own cache key (`..._lean`).
- `src/world/gallery/architecture/loader.ts`: the hall's own stone (floor, walls, ceiling, beams, pillars, plinths,
  torches, the south end wall) sets the option. The kings and bay 1 do not; their programs are as they were.
- `src/world/gallery/lighting.test.ts`: one test of the two program forms.

## Why not simply take the mirror off the stone

Tried first and turned back before any commit. With no fire lit the pictures stayed the same, but in the three stills
(fires lit) they did not: `gallery-s08-rough` 712,176 of 921,600 pixels differed (mean -2.49 of 255, greatest 155),
`gallery-s08-film` 822,530 (mean -2.69), `gallery-look-film` 825,130 (mean -2.55). The mirror does add a little
warm glint to lit stone, so it stays where it has weight.

## MEASURED

Software renderer, 1280x720, page `?mode=capture&tier=rough&scene=blockout`, site served from memory
(`/dev/shm/q3/dist`, the lead's option C of Dec 11, 4:16 AM MT), Dec 11, 2026, about 5:10 to 5:25 AM MT.

Pictures against trial 2 (`6fac7e343ec5ec4a42bb2653d8775956a3c65017`; `32012cf5` after it added scripts and a recipe only):

| view | pixels that differ |
| --- | --- |
| gallery-s08-rough, gallery-s08-film, gallery-look-film (stills, fires lit) | 0, 0, 0 |
| gallery-fwd-rough, gallery-back-rough (fires out) | 0, 0 |
| walking: near the south door, close to the door, mid hall | 0, 0, 0 |
| the south doorway, 12 pictures (hall side and Key Room side; slab shut, half, open) | 0 in 11; 2 pixels (greatest 51 of 255) in the Key Room jamb view with the slab open |

Frame time, one page, baseline / trial / baseline / trial, 15 draws a leg after 2 warm-up draws. The baseline is the
program of `32012cf5` put back in the page (its pictures have the hashes of trial 2):

| view | baseline median (least) ms | trial median (least) ms | change of the mean of the medians |
| --- | --- | --- | --- |
| gallery-back | 1698.0 (1619.6), 1679.9 (1647.2) | 1534.4 (1506.7), 1563.6 (1506.8) | -8.3 % |
| walking, near the south door | 1190.6 (1135.6), 1186.2 (1144.2) | 1084.3 (1055.4), 1125.9 (1051.7) | -7.0 % |
| walking, mid hall | 1849.4 (1784.1), 1845.2 (1772.1) | 1715.0 (1666.5), 1704.0 (1637.1) | -7.5 % |

Draw calls 159 / 126 / 151 and triangles in a sample draw 922,977 / 356,273 / 628,613: unchanged.

## STATED, not measured

- The readings above are with no fire lit, as the walking views and the two fires-out judge views are drawn. With the
  fires lit the specular read still runs wherever firelight falls, so the saving there is smaller; it was not timed.
- On a graphics card the saving is likely smaller than on the software renderer; not measured.
- Taken with trials 1 and 2 (+17.1 % and +0.6 % near the south door by their own readings), the near-door walking
  view stands at roughly +9.6 % over the hall before the south end wall was built; gallery-back at roughly -6.9 %
  and mid hall at roughly -3.7 %. These are products of ratios read in different sessions.

## UNKNOWN

- Why the Key Room jamb view with the slab open differs in 2 pixels; whether that view is steady from run to run.
