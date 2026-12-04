# Entry ramp (Area 3), round 1: notes (in work)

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
