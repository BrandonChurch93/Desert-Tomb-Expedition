# Entry ramp (Area 3), rounds 1 and 2: notes (in work)

Each line is MEASURED (read by code or by a command here), STATED (a choice, not checked against anything) or UNKNOWN.

## What stands

- MEASURED: one mesh file, `public/assets/ramp/ramp.glb`, two nodes (`ramp_arch`, `ramp_trap_stone`); triangles and
  bytes are in `manifest.json` and are checked by `src/world/ramp/loader.test.ts` against `budgets.rough`.
- STATED: geometry from `world/layout.json`, area 3: the floor drops 3.5 m over 28 m, 4.5 m wide, 4.2 m high; the
  raised stone, the dart holes, the brazier and the three wall torches stand where the layout has them. The stone is
  0.12 m proud of the floor as the layout rules it, with a dark joint round it to sink into; the order's word was
  "recessed", the layout's is "raised", and the layout was followed.
- STATED: six lintel beams 4 m apart and two portal frames with sills are additions; `SR3 03` shows a plain ceiling.
- STATED: the maps are painted by code (`paint_maps.py`); no picture was read to make them. The figures on the walls
  are plain shapes, far from the painting of `SR3 03`.
- STATED: light is six baked layers, one light each. The loader sums them; the staging's own lights for the fires
  and the doorway are put out once the baked ramp has loaded, or their light would count twice.
- STATED: the gains of the layers and two material tints (`gains.json`) are runtime numbers set beside `SR3 03`. The
  floor's tint darkens it over its map; the bake's bounce off the floor was made with the map as painted.
- STATED: kept from the staging in code: the flames, the embers, the dust and the hall's near wall. Hidden with the
  architecture: the clay jars, the cobwebs, the rubble and the staging's shafts of daylight. The loader brings soft
  shafts of its own along the baked spot.
- UNKNOWN: how the ramp reads in the walk with the fires out and only the walker's torch; no still was made of it.
- UNKNOWN: the normal maps' sense (which way a joint leans) under the walker's torch; it was not looked at.
- STATED: `ramp.s03` lives in `src/core/engine.ts` only; `config/showcase.json` (the lead's file) has `ramp.test`
  for the same camera and was not touched.

## Bakes of this round

- MEASURED: three bakes ran (1024 px, 64 samples, about 47 s a layer on 4 threads). The first had the faces of every
  box inside out (beams, frames, the raised stone baked dark) and one layer for all daylight; it was thrown away.
  The second fixed the faces and split the doorway's spill from its shaft. The third repainted the wall (less bare
  plaster, a darker ochre) and is the one that ships.

## Where the take stands beside `SR3 03` (`lstar_table.md`)

- MEASURED at `ramp.s03`, median L* (`SR3 03` / ours): floor near 42.31 / 65.61; raised stone's top 90.65 / 76.34;
  pool past the stone 56.91 / 53.07; far floor 38.32 / 35.86; left wall's field 42.05 / 39.68; left dado 26.79 /
  26.82; right wall's field 55.83 / 48.13; right dado 26.16 / 31.71; far walls 42.76 / 41.24; ceiling 21.81 / 20.41.
- STATED: the two large misses pull against each other with the layers as baked. The doorway's shaft is a spot whose
  soft edge also falls on the near floor, and the brazier stands beside that floor; raising the shaft to bring the
  stone up lifts the near floor too. A tighter spot needs a bake.
- MEASURED: ours is redder and more saturated than `SR3 03` on the walls and the far floor (see the rgb columns).

## Round 2 (in work)

- STATED: the brazier's and the three torches' cone flames are hidden once the baked ramp is in; in their place stand
  sculpted flame tongues (`src/world/ramp/flame.ts`): the gallery's tongue geometry and flame shader, copied (that
  file builds for the gallery's sixteen torches only), under the gallery's own flicker law. Five tongues a fire; the
  heart and the middle body burn lower than the gallery's (1.75 and 2.4 for 2.65 and 3.85). In Node and Vitest, and
  if the load fails, the staging's cones stand as before.
- UNKNOWN: how close the tongues stand to the burial chamber's flames; `src/world/burial/` has flame code and it was
  not read. Only the gallery's fire was matched.
- MEASURED: a fourth bake ran, of the `daylight` layer alone (`--only daylight`, 36 s): the spot went from 27 degrees
  with a 0.7 blend to 17 degrees with 0.5, aimed at the raised stone's middle (0.45, -7.8). The other five layers are
  the third bake's sheets. Triangles 1,958 as before.
- STATED: runtime numbers after it (`gains.json`): `daylight` 8.0 to 8.6, `spill` 0.5 to 2.4, `fire_0` 3.0 to 3.4,
  `fire_1..3` 6.2 to 5.8; the floor's tint [0.52, 0.46, 0.42] to [0.73, 0.645, 0.59]; a tint on the raised stone
  alone, [1.75, 1.7, 1.6], over its map (above 1: it is the one way found to lift the stone without the floor).
- STATED: the tight spot alone left the near floor at 26.39 (trial g), under `SR3 03`; the floor's tint, the spill
  and the brazier brought it back up. The brazier lights the left wall opposite it more than the floor (trial j,
  `fire_0` 4.6: left dado +10.21), so the spill and the tint carry most of it.
- MEASURED at `ramp.s03`, median L* (`lstar_table.md`; `SR3 03` / round 1 / now): floor near 42.31 / 65.61 / 38.84;
  raised stone's top 90.65 / 76.34 / 85.55; pool past the stone 56.91 / 53.07 / 60.36; far floor 38.32 / 35.86 /
  41.81; left wall's field 42.05 / 39.68 / 41.70; left dado 26.79 / 26.82 / 28.92; right wall's field 55.83 / 48.13 /
  48.77; right dado 26.16 / 31.71 / 30.96; far walls 42.76 / 41.24 / 39.99; ceiling 21.81 / 20.41 / 20.42.
- STATED: the near floor now stands a little under `SR3 03`, not over; the raised stone is still 5.10 under; the
  right wall's field is still 7.07 under. "Before" is round 1's still, made before `origin/main` was merged in.
- STATED: the brazier's tongue reads white to pale yellow at `ramp.s03`, with little orange in it.
- MEASURED on this take: typecheck 0; tests 402 of 402 in 52 files; fresh build 0; 1,958 triangles; 3,969,203 bytes
  in `public/assets/ramp/` (3,861,799 of them textures).
