# The hall's emitter: what a king's builder needs to bake his fire sheets with it

In work. Every number here is read from `bake_lightmaps.py` (this folder) and `world/layout.json` as they stand on
`agent/gallery-architecture`; where this file and the script differ, the script holds. The hall's sheets of this
branch are baked with exactly this emitter.

## Its kind

Cycles, CPU. The world is black (background strength 0). One torch is baked at a time: one sheet (or channel) a torch.
A flame is nine point lights (seven until follow-up 10, eight in it), all of colour `(1.0, 0.60, 0.27)` (linear), none of them a mesh:

| part | height over the fire point's y, m | radius (`shadow_soft_size`), m | watts (Blender `energy`) | moved toward the aisle, m | reach, m |
|---|---|---|---|---|---|
| flame 1 | -0.03 | 0.13 | 110 (0.22 of 500) | 0 | 10.0 |
| flame 2 | 0.14 | 0.15 | 150 (0.30 of 500) | 0 | 10.0 |
| flame 3 | 0.31 | 0.13 | 140 (0.28 of 500) | 0 | 10.0 |
| flame 4 | 0.47 | 0.09 | 100 (0.20 of 500) | 0 | 10.0 |
| glow 1 | 0.68 | 0.12 | 260 | 0.40 | 1.5 |
| glow 2 | 1.00 | 0.12 | 150 | 0.40 | 1.5 |
| glow 3 | 1.40 | 0.12 | 60 | 0.40 | 1.5 |
| glow 4 (follow-up 10; 240 W and a reach of 2.6 m until follow-up 11; 110 W until follow-up 12) | 2.00 | 0.20 | 80 | 0.90 | 2.2 |
| glow 5 (follow-up 11; 70 W until follow-up 12) | 2.60 | 0.12 | 30 | 0.95 | 1.1 |
| glow 6 and 7 (follow-up 12), 1.75 m along the hall to either side of the flame | 2.00 | 0.20 | 45 each | 0.90 | 2.2 |
| glow 8 to 11 (follow-up 12), 0.80 m along the hall to either side of the flame, at two heights | -0.50 and 0.50 | 0.12 | 70 each | 0.30 | 1.8 |

The flame's four lights hold 500 W together (`ARCH_LIGHT_W`). The three glow lights are the picture's glare up the
pillar's shaft, put into the sheet; with a reach of 1.5 m they light the shaft and the bell over it and little else. A king
who stands further than 1.5 m from every glow light takes nothing from them and may leave them out.
### What each glow light stands for in `LOOK`

None of the five is a flame's physics: each puts into the sheet a brightness that `LOOK`, a painted picture, shows near a
flame and that the flame's own four lights, with stone that bounces, do not give.

| light | what it stands for in `LOOK` | by which measure |
|---|---|---|
| glow 1 (0.68 m over the fire point) | the shaft at its brightest just over the flame's tip: the picture's glare on the gold | `LOOK` reads the shaft 2.5 times its value beside the flame at -0.45 m, 1.9 times at -0.05 m (`measure_shafts.py`, `shaft_table.md`) |
| glow 2 (1.00 m) | the shaft still bright halfway to the capital | about 1 times the value beside the flame at +0.5 m |
| glow 3 (1.40 m) | the top band under the bell, still lit | 0.3 times at +1.25 m; 60 W since follow-up 8 (the top band stood at 0.40 of `LOOK`'s) |
| glow 4 (2.00 m, 0.9 m toward the aisle) | the broad warmth of the beam's underside around a capital | `measure_regions.py`, soffits within 0.6 m of a fire along the hall: `LOOK`'s median 0.0339; without it the take stood at 0.36 of that, with it at 240 W at 1.47 |
| glow 5 (2.60 m, 0.95 m toward the aisle) | the warm pool on the beam's underside close over each flame, which falls dark between two flames | the same region's 95th percentile: `LOOK` 0.173 over the flames against 0.112 between them; the take with glow 4 alone stood at 0.47 of `LOOK`'s over the flames, evenly lit |
| glow 6 and 7 (2.00 m, 0.9 m toward the aisle, 1.75 m before and behind the flame along the hall) | the beam's underside between two flames, which `LOOK` holds as light as over them | `measure_lstar.py`, median L*: `LOOK` 21.56 over the flames and 21.19 between them; the take `6d23832` 26.28 and 15.90 |
| glow 8 to 11 (0.50 m under and over the fire point, 0.30 m toward the aisle, 0.80 m before and behind the flame) | the shaft's sides turned to the camera and away from it, which `LOOK` holds as light as the side turned to the aisle | `measure_lstar.py`, median L* of the shafts of pillars 2 to 4: `LOOK` 60.59 to the camera and 58.86 to the aisle; the take `6d23832` 37.34 and 68.59 (0.34 of `LOOK`'s luminance to the camera) |

Follow-up 12: glow 4 to 80 W and glow 5 to 30 W (the underside over the flames stood over `LOOK`'s median), glow 6 to 11 new.
None of the six has had a trial of its own: their numbers are STATED from the distances and from the still's ratios
(glow 4 gave about 0.0046 of `LOOK`'s median per watt over a flame and 0.0012 between two); the take's stills are their
measure. A king who stands within 1.8 m of glow 8 to 11 (each king beside a torch does) takes light from them: the kings'
builders' sheets baked before follow-up 12 hold none of the six.

Glow 4 stands 1.0 m under the beam's underside (y +1.0), 0.9 m out from the flame toward the aisle. Follow-up 11: 110 W
with a reach of 2.2 m (240 W and 2.6 m lit the underside evenly along its length, 1.47 times `LOOK`'s median over the flames,
and lifted the frieze from 0.56 to 0.75 of `LOOK`'s: the frieze stands 1.9 m from it, where the window of 2.2 m leaves 0.20
of the light against 0.51 before). Glow 5 stands 0.4 m under the underside (y +1.6), 0.95 m out, with a reach of 1.1 m:
the frieze (1.95 m away) and the wall take nothing from it; the bell's lip stands 0.67 m from it and takes some.
MEASURED in a trial in follow-up 10 (six lit torches, 512 px, 16 samples, sheet values at points, with glow 4 at 180 W and
2.6 m against without): the underside over torch left 3 2.09 times, between torches 2 and 3 1.19 times; the frieze 1.06.
Glow 5 has had no trial of its own: its numbers are STATED from the distances, the take's stills are its measure.
A king's head that stands within 2.2 m of glow 4 or 1.1 m of glow 5 takes light from it: a king's builder who bakes
with this emitter adds both.
"Toward the aisle": x moves by 0.40 m toward x = 0 (a left torch at x -3.4 has its glow lights at x -3.0).
In the script each glow light is a list: height, radius, watts, then where given its reach, its move toward the aisle,
and (follow-up 12) its move along the hall in metres (+ is the world's +z, toward the look camera).

Each light's strength is cut by a window on the ray's length d, as a node tree on the light
(Light Path, Ray Length -> the Emission's Strength):

    strength = max(1 - (d / reach)^4, 0)^2

so that beyond its reach a light gives nothing. Blender's own inverse square law holds inside the window.

## Clamp, bounces, samples

| setting | value |
|---|---|
| samples | 96 by default, adaptive sampling off; the takes of follow-ups 9 and 10 were baked with `--samples 72` |
| `sample_clamp_indirect` | 12.0 (`ARCH_CLAMP`; 6.0 until follow-up 10: the plinths' faces to the aisle were cut by it) |
| `max_bounces`, `diffuse_bounces` | 8 (`ARCH_BOUNCES`; 4 until follow-up 9) |
| glossy, transmission, volume bounces | 0 |
| bake | `bpy.ops.object.bake(type='DIFFUSE')`, direct and indirect, colour off: light without the surface's own colour |
| margin | 2 px, `EXTEND` |
| what bounces | every hall surface with 3.0 times its painted albedo map, never over 0.93 (`ARCH_BOUNCE_GAIN`; 1.6 until follow-up 9) |
| a king as a bouncer in the hall's bake | King 1: base colour (0.70, 0.50, 0.22), roughness 0.8, no metal; the other fifteen: the layout's solids at 0.7 of width and depth |
| stored | the hall: one number a texel, the sheet as a multiple of the flame's colour (least squares), cut at 12, four torches to a PNG (`packed4_pow4`: value = (c / 255) * (a / 255)^4 * 12). King 1: RGB, cut at 40, `rgbm_pow4` with the sheet's own peak as range, alpha not premultiplied, row 0 at the top |

The loader divides the bake's lamp colour out and puts the flame colour of `config/look.json` in its place
(`src/world/gallery/lighting.ts`): a king's sheet's JSON names `lightColor` `[1.0, 0.6, 0.27]` (the kings' loader reads it); `lightWatts` 500 and `lightReachM` 10 stand beside it for the record.

## Where each flame stands

`world/layout.json`, `areas[7].fires[i].p`, world metres (x, y, z); y is up, the hall runs toward -z. In Blender
(z up) a world point (x, y, z) is `(x, -z, y)`. The lowest flame light stands at y - 0.03, that is at -1.03.

| torch | x | y | z |
|---|---|---|---|
| left 2 | -3.4 | -1.0 | -77.35 |
| left 3 | -3.4 | -1.0 | -80.85 |
| left 4 | -3.4 | -1.0 | -84.35 |
| left 5 | -3.4 | -1.0 | -87.85 |
| left 6 | -3.4 | -1.0 | -91.35 |
| left 7 | -3.4 | -1.0 | -94.85 |
| left 8 | -3.4 | -1.0 | -98.35 |
| left 9 | -3.4 | -1.0 | -101.85 |
| right 2 | 3.4 | -1.0 | -77.35 |
| right 3 | 3.4 | -1.0 | -80.85 |
| right 4 | 3.4 | -1.0 | -84.35 |
| right 5 | 3.4 | -1.0 | -87.85 |
| right 6 | 3.4 | -1.0 | -91.35 |
| right 7 | 3.4 | -1.0 | -94.85 |
| right 8 | 3.4 | -1.0 | -98.35 |
| right 9 | 3.4 | -1.0 | -101.85 |

The six that `LOOK` has lit: left 2, left 3, left 4, right 2, right 3, right 4.

## The script's call

    B=.tools/blender-4.5.17-linux-x64/blender
    PYTHONDONTWRITEBYTECODE=1 $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches all
    PYTHONDONTWRITEBYTECODE=1 $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches left_3,left_4

Options: `--res 1024`, `--samples 96`, `--threads 4`. About 17 minutes for sixteen torches and King 1 on four cores.
It needs the hall as built (`build_hall.py -- --table --export` first) and the painted maps (`paint_maps.py`).

As it stands the script bakes one king of its own beside the hall: King 1, from a model file named by
`ARCH_KING_GLB` (default `out/work/arch/k1/king_left1_9dd1e3a.glb`, taken out of git), with his light UV as the
second UV layer, at the place his own file gives him; sheets go to `ARCH_KING_OUT` as
`fires_<side><n>_king1.png` and `.json`, one a torch within 10 m of him. It does not yet take another king's
model or name: that is missing. Until it does, a king's builder has two ways:

1. Build the same nine lights in his own bake script from the table above (the lines of `bake_lightmaps.py` from
   `ld = bpy.data.lights.new('fire', 'POINT')` to the glow lights' loop are the whole of it), with the hall's GLBs
   under `public/assets/gallery/architecture/` loaded as the stone that shadows and bounces.
2. Ask the hall's builder to bake his sheets: the model's path and the commit are all that is needed.

Environment, all optional: `ARCH_LIGHT_W` (500), `ARCH_LIGHT_REACH` (10.0), `ARCH_CLAMP` (6.0), `ARCH_BOUNCES` (8),
`ARCH_BOUNCE_GAIN` (3.0), `ARCH_FLAME` and `ARCH_GLOW` (JSON lists as in the table), `ARCH_GLOW_REACH` (1.5),
`ARCH_GLOW_OUT` (0.40), `ARCH_EMITTER` (`flame`; `point` is one light at y + 0.08), `ARCH_KING_SHEETS` (`0`: hall only),
`ARCH_LIGHT_OUT`, `ARCH_KING_OUT`, `ARCH_RAW` (where sheets go).

## Every king (follow-up 9)

The script bakes any king beside the hall, not King 1 only. `ARCH_KINGS` names a JSON file with a list of kings:

```
[{"name": "king3", "target": "king3", "glb": "out/work/arch/k3/king3.glb", "at": "125aa08",
  "placing": {"base": [-3.85, -2.80, -82.4], "turnYDeg": 90, "tiltZDeg": 18, "offset": [0.0, 0.0821, -0.2678]}}]
```

- `glb`: the king's model with his light UV as the second UV layer (a path from the repo's root, or absolute).
- `placing`: as his loader places him, in the world's axes: `base` and `offset` in metres, the turn about y, then the
  tilt about z. Left out when the file holds world coordinates, as King 1's does.
- Each king named replaces the layout's solid at his place as a shadow caster and bouncer (base colour
  (0.70, 0.50, 0.22), roughness 0.8, no metal) in every torch's sheet, and takes a sheet of his own from every torch
  whose reach (10 m) covers him: `<ARCH_KINGS_OUT>/<name>/fires_<side><n>_<name>.png` and `.json`, in King 1's form
  (RGB, `rgbm_pow4`, cut at 40, 1024 px). `ARCH_KINGS_OUT` defaults to `out/work/arch/kings`, which git ignores: the
  kings' folders under `public/` are their builders' and nothing is written there unless the caller names them.
- King 1's own path (`ARCH_KING_GLB`, `ARCH_KING_OUT`) stands as it was.

```
ARCH_KINGS=kings.json $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches all
```

MEASURED in a trial (torch left 3 only, hall at 256 px, 8 samples, into a folder that git ignores): King 3 at `125aa08`
came to stand at x -4.19..-3.19, y -2.80..+0.63, z -82.96..-81.24 (43,554 triangles), 14 of the layout's solids stayed
as stand-ins, and `fires_left3_king3.png` was written (distance to the flame 0.39 m, 0.32 of the sheet lit). No full
bake with other kings has been run: the take's hall sheets hold King 1 as his model and fifteen solids.

## Follow-up 13: glow lights of single torches, slimmer stand-ins (in work)

A glow in `GLOW` may now carry a seventh entry, a list of torch numbers: the light burns in the sheets of those
torches only (its watts are set to 0 for every other torch). No sheet format changes; a kings' builder's own bake has
none of these lights unless it runs this script.

MEASURED before the change (`gallery.look`, take `36fff1a` against `LOOK`, median luminance ours / `LOOK`, regions of
`measure_lstar.py` cut along the hall): the beams' undersides 0.29 before the first flame (z -76 to -77.35), 0.60
between torches 2 and 3, 0.90 between 3 and 4, 3.9 past torch 4; the aisle's floor 0.93 at z -86 to -89, 0.47 at
-89 to -93, 0.43 at -93 to -97. `LOOK` is lightest overhead next to the camera and dark overhead past its last flame.

| light (height over the fire, radius, watts, reach, toward the aisle, along the hall) | torches | stands for in `LOOK` |
|---|---|---|
| 2.00, 0.20, 90 (80 before), 2.2, 0.90 | all | the soffit's light pool over each flame |
| 2.60, 0.12, 35 (30 before), 1.1, 0.95 | all | the beam's inner face over each flame |
| 2.00, 0.20, 45, 2.2, 0.90, -1.75 | all but 4 (all before) | the pool's far half; past torch 4 `LOOK` is dark overhead |
| 2.00, 0.20, 130, 2.2, 0.90, +0.70 | 2 | the soffit next to the camera, `LOOK`'s lightest stretch overhead |
| 2.00, 0.20, 90, 2.2, 0.90, +1.75 | 2 | the same, before the first flame |
| 2.00, 0.20, 50, 2.2, 0.90, -1.75 | 2 | the soffit between torches 2 and 3 |
| -0.50, 0.25, 30, 5.0, 3.40 (the aisle's middle), -6.15 and -9.65 | 4 | the sand's light past the last flame, which in `LOOK` carries 6 to 10 m on |

The along-the-hall offset is in world z: + is toward the entry (the look camera), - toward the far wall.

King stand-ins: `KING_BOX` 0.45 (0.70 before; `ARCH_KING_BOX` sets it). MEASURED from the raw sheets of the six fires
lit at `gallery.look`, at 3.0 m up the wall behind the first kings (z -75.0 to -75.25): left 0.8 to 0.9, right 0.11
to 0.6. On the left stands King 1 as his model; on the right the layout's solid of King 7, whose box at 0.70 (0.56 m
across, 0.70 m deep, full height) reached to 0.27 m from the wall and cut the torches' light to it. `LOOK`'s wall is
lighter on the right (luminance 0.0089) than on the left (0.0042). STATED: 0.45 is a slimmer guess at a standing king
(0.36 m by 0.45 m), not a measure of one; the wall behind each king should be judged again when his model stands in
the bake (`ARCH_KINGS`).

## Follow-up 14: torch 4 without soffit glows, wall fills of one torch (in work)

The ninth landing (main `909beef`) set `look.json`'s glow from 0.05 to 0.15 and the live torches' specular scale from
0.08 to 0.22. MEASURED with the sheets of `f69e8aa` unchanged under it (`gallery.look`, median L*, `LOOK` / under the
landing before / under this one): soffits 21.80 / 19.52 / 24.70; ceiling 9.96 / 9.18 / 12.28; upper walls 6.09 / 5.52 /
6.65; far floor 41.35 / 37.12 / 33.85. Along the hall (median luminance ours / `LOOK`): soffits 0.95 at z -76 to
-77.35, 1.40 to -79.1, 1.12 to -80.85, 1.48 to -82.6, 2.47 to -84.35, 6.5 to -86.1, 3.9 to -89; the aisle's floor 0.79
at z -86.1 to -89, 0.65 to -93, 0.72 to -97; the walls behind the first kings 1.70 left, 0.83 right.

A glow's seventh entry may now also name one torch by side and number (`'right_2'`).

| light (height over the fire, radius, watts, reach, toward the aisle, along the hall) | torches | change, and what it stands for in `LOOK` |
|---|---|---|
| 2.00, 0.20, 65, 2.2, 0.90 | all but 4 | 90 W before, every torch: the pool over each flame was over `LOOK`'s; overhead `LOOK` is dark from torch 4 on |
| 2.60, 0.12, 30, 1.1, 0.95 | all but 4 | 35 W before, every torch |
| 2.00, 0.20, 45, 2.2, 0.90, +1.75 and -1.75 | all but 4 | +1.75 burned for torch 4 too before |
| 2.00, 0.20, 150, 2.2, 0.90, +0.70 | 2 | 130 W before |
| 2.00, 0.20, 90, 2.2, 0.90, +1.75 | 2 | as it was; the torch-2 light at -1.75 (50 W) is out |
| -0.50, 0.25, 25 / 65 / 65, 5.0, 3.40, -3.00 / -6.15 / -9.65 | 4 | 30 W at the last two before: the sand's light past the last flame |
| 0.60, 0.15, 8, 1.5, -0.50 (0.5 m before the wall), +1.09 and +2.61 | right 2 | new: two small fills in the gaps between the first right king and his pillars, for `LOOK`'s lighter wall there |

STATED: with these torch 4 lights the beams over it by its flame's own lights only; what is left overhead past it
(z under -86.1) is that flame's light at 4.7 m and more and the sand's bounce. No light of this script takes it lower
without a shorter reach of the flame itself, which `LOOK`'s lit floor at z -93 to -97 speaks against.

## Follow-up 15: two shades in the flame's lights, a factor overhead past the fires (in work)

The tenth landing (main `acbb34e`) changed `look.json` again (gain 1.22 to 1.35, glow 0.15 to 0.20, the stone's
environment scale 4.5 to 4.8, the live torches' specular scale 0.22 to 0.14). MEASURED with the sheets of `aac8e06`
unchanged under it (`gallery.look`, median L*, `LOOK` / as reported / under the landing): soffits 21.80 / 22.96 /
25.98; past the fires 1.37 / 5.39 / 6.17; ceiling 9.96 / 11.55 / 13.46; upper walls 6.09 / 6.06 / 7.06; left wall
3.91 / 5.70 / 6.01; right wall 8.06 / 6.93 / 9.08; lower walls 4.01 / 4.48 / 5.13; far floor 41.35 / 40.17 / 45.45;
plinth fronts 31.79 / 31.12 / 32.90. "Before" in this round's tables is that redrawn picture.

What is new in `bake_lightmaps.py`, all of it the picture's dark put into the sheets and none of it a flame's physics:

1. A shade overhead, in the flame's own four lights (nodes in the lights' tree; the place a ray falls on is the light's
   point plus its direction times the ray's length). On what lies over y 0.8 (full from 1.8: the beams' undersides,
   the ceiling) a torch's light fades toward the hall's far end to 0.08 of itself (`ARCH_OVER_A` 0.92), over 3 m, from
   2.0 m before the torch and never before z -81.85. Torches 2 and 3 light all that is overhead as far as z -81.85;
   torches 4 to 9 each light overhead toward the entrance and little past themselves.
2. A factor on the sheet, after the bake's light is read and before it is packed (`overhead_factor`): the texels of
   the two beams and of the ceiling are scaled by 1 - B times the same step along the hall (B 0.72 for the beams,
   `ARCH_OVER_B_BEAM`; 0.80 for the ceiling, `ARCH_OVER_B_CEILING`). MEASURED in a trial at 256 texels with torch
   left 4: the shade alone left 0.49 to 0.69 of the light on the left beam and the ceiling just past the torch, which
   is the sand's and the walls' bounce; the factor takes that share. Walls, floor, pillars, plinths are not touched.
3. A shade on the wall behind the first left king (x under -4.0, z -72.8 to -77.4): the two torches 2 give it 0.55 of
   their light (`ARCH_ZONE_A` 0.45). `LOOK`'s wall is darker there (L* 3.91) than behind the first right king (8.06);
   both walls draw one map, so the map cannot tell them apart.
4. The floor's fills past torch 4 (0.5 m under the fire's height, 3.4 m toward the aisle) bounce no more
   (`ARCH_FILL_BOUNCE`): they light the sand and send nothing up to the beams.

| light (height over the fire, radius, watts, reach, toward the aisle, along the hall) | torches | before |
|---|---|---|
| 2.00, 0.20, 50, 2.2, 0.90 | all but 4 | 65 W |
| 2.00, 0.20, 32, 2.2, 0.90, +1.75 and -1.75 | all but 4 | 45 W |
| 2.00, 0.20, 115, 2.2, 0.90, +0.70 | 2 | 150 W |
| 2.00, 0.20, 70, 2.2, 0.90, +1.75 | 2 | 90 W |
| -0.50, 0.25, 20 / 45 / 32, 5.0, 3.40, -3.00 / -6.15 / -9.65 | 4 | 25 / 65 / 65 W |

STATED: the factor and the shades are set by eye and by `LOOK`'s medians at one view. From torch 5 on the pool on the
soffit over each flame is about half of that over torches 2 and 3; whether that reads right when the camera walks the
hall is not judged here.

## Follow-up 16: the walls and the far floor back up, overhead as it stood (in work)

The eleventh landing (main `fb53b45`, seven kings' models, new shafts) left `look.json` alone and darkened the picture
all the same; follow-up 15's watts and paint had been set under the tenth. MEASURED at `gallery.look` with `aa8488a`
(median luminance ours / `LOOK`): the aisle's floor 0.76 at z -86.1 to -89, 0.54 to -93, 0.33 to -97; the wall behind
the first kings 0.91 left and 0.81 right in the blue field, 0.83 and 0.73 in the dado.

- The floor's fills past torch 4: 32 / 82 / 100 W (20 / 45 / 32 before), still without bounce. Each fill lights
  little but the floor under it (2 m over the sand, reach 5 m), so each was set by its own stretch of floor.
- The walls' paint is follow-up 14's again (field [28, 43, 70], dado [62, 40, 36]): about 1.17 and 1.28 times the
  luminance of follow-up 15's.
- The wall behind the first right king (x over 4.0, z -72.8 to -77.4) takes 1.16 of the light of the two torches 2
  (`ARCH_ZONE_R` 0.16), by the same nodes as the left wall's shade; MEASURED in a trial at 256 texels with torch
  right 2 and 0.6 in its place: 1.23 to 1.30 times that torch's light on that stretch, nothing else moved. The left
  wall there takes 0.50 (0.55 before; `ARCH_ZONE_A` 0.50), against the lighter paint.
- Overhead nothing is changed: the shade (`ARCH_OVER_A` 0.92), the factor (beams 0.72, ceiling 0.80), the glows.

STATED: the lift on the right wall is the picture's light put into the sheet, as the left wall's shade is; no flame
lights one wall more than the other.

## Follow-up 17: the pool on the soffit over each flame, the far floor's near fills (in work)

MEASURED at `gallery.look` with `45391db`: the soffit within 0.6 m of the flames read L* 27.22 against `LOOK`'s 21.56
(luminance 1.34 to 1.49 times `LOOK`'s over the flames of torches 2 and 3, 1.09 and 0.66 over torch 4's), between the
flames 22.34 against 21.19. `LOOK`'s soffit is no lighter over a flame than between two.

| light (height over the fire, radius, watts, reach, toward the aisle, along the hall) | torches | before |
|---|---|---|
| 2.00, 0.20, 12, 2.2, 0.90 (`ARCH_MAIN_W`) | all but 4 | 50 W |
| 2.60, 0.12, 0, 1.1, 0.95 (`ARCH_INNER_W`) | all but 4 | 30 W: 0.4 m under the soffit, it drew a hot spot right over the flame |
| -0.50, 0.25, 60 / 92 / 100, 5.0, 3.40, -3.00 / -6.15 / -9.65 | 4 | 32 / 82 / 100 W: the floor stood at 0.84 / 0.93 / 0.92 of `LOOK`'s luminance at z -86.1 to -89, to -93, to -97 |

MEASURED in a trial at 256 texels with the four torches 2 and 3, at 30 W and 0 W: the sheets' soffit over the flames
at 0.76 of what stood (0.71 to 0.81 by torch), between the flames at 0.97. STATED: 12 W is reckoned from that for
0.66; the beams' inner faces, which the 30 W light was set for in follow-up 12, lose that light and are not measured
by any row.
