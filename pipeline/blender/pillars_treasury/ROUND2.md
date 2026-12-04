# Hall of Pillars + Side Treasury, round 2 (in work)

What changed against round 1, and what is still a stand-in.

## Hall of Pillars (`pillars.s04`)

- Trough, sconce and brazier fires: the cone flames are gone. Each fire is two crossed upright cards drawn by a
  plume shader (`src/world/pillars/softFx.ts`): noise tongues that rise, lean and thin out, a pale core inside an
  amber body. A pure function of time and place; no film, no texture.
- Roof light shaft and mirror beam: same geometry, new material. The light fades to nothing at the rim of the
  tube (view-angle falloff), carries slow dust noise, and the roof shaft thins toward the floor.
- Gold leaf on the columns: brighter and a little more yellow, metal 0.25 (was 0.45). The hall has no room
  capture, so metal has nothing to mirror and only darkens the leaf.
- Wall relief panels: lighter stone, deeper and darker cuts.

## Side Treasury (`treasury.s05`)

- `treasury.glb` now carries the room shell on the layout bounds of area 4a: carved walls (one 3.0 x 2.6 m tile:
  dado, four sunk panels with a scorpion and a sign, cornice; one panel keeps faded paint), flagstone floor
  (3.0 x 2.5 m tile whose joints fall on the tile edge), dark ceiling, the passage through the 0.6 m door wall,
  the pedestal block of `TREASURY_PEDESTAL`, and a sand mound under the vessels.
- Hidden after a clean load (and only then): the stand-in floor, walls, carved wall, ceiling, toppled statue and
  flat sand drifts, beside the chests and gold heap of round 1.
- Leaf and bronze: less metal (0.3 / 0.35), brighter leaf, greyer boards.
- Sconce light (`src/world/treasury/spec.ts`): lifted from 3.2 to 12 and a little less red, as the round 2 order
  asks. This is the one light value this unit changed.

## Still stand-ins

Hall walls, ceiling, door leaves, troughs, mirrors, roof hole; treasury wheel, sun disc and goblets, hero chest
lid, cloth and jewel, jars, cobwebs, dust veil, sconce flame. The wall tile repeats; tiles that share texture
share one baked occlusion.
