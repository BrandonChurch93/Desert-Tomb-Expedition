# Gallery 43B: overhead beams in the shared build

This checkpoint replaces the overhead beam mesh and its three surface maps, not the gallery as a whole. Against the previous striped beams, the 43B trial shows recessed ceiling panels and stepped stone edges. The joined trial also used other lighting and architecture; it is not evidence of this exact installation. The shared-build comparison is still pending.

## Reconstruct the installation

Starting from the shared tree at `e149f3fd`, use the four built outputs from `agent/gallery-weathering-r20` at `66d24a74`. They are byte-identical to the beam outputs at `41413412`. The branch's full inventory is in `reports/gallery-floor/round44b-landing-manifest.md` at `01eabe3a`; do not install the rest of that list. With the inventory tool from this checkpoint present, the exact recipe is:

```sh
git restore --source=66d24a74 --worktree -- \
  public/assets/gallery/architecture/beam.glb \
  public/assets/gallery/architecture/maps/beam_albedo.png \
  public/assets/gallery/architecture/maps/beam_normal.png \
  public/assets/gallery/architecture/maps/beam_orm.png
node tools/gallery-architecture-inventory.mjs --write
node tools/gallery-architecture-inventory.mjs
```

The assets are generated exports, not a new bake by the lead. The builder names `r43b_geom.py` and `r43b_maps.py`; a persistent, source-only archive of those procedural inputs has been requested separately. The recipe above reconstructs the shipped bytes without a Blender script. No Blender script, light sheet, king, camera or placement transform is copied.

## What the export checks establish

- The beam has 8,708 triangles per placement, up from 3,114. The two existing placements, unchanged in position or orientation, bring the placed architecture count from 75,784 to 86,972. The unchanged rough-architecture test requires fewer than 200,000. These are geometry counts, not a measurement of headset performance.
- The new beam exports normals, material UVs and the second UV set used to sample baked lighting. The actual GLB and all three PNGs agree with the builder's SHA-256 list. The runtime manifest records their measured byte sizes and digests.
- The entire 43B proposal has 325,577 placed triangles measured from its meshes. Its placement file undercounts several meshes; its pillar lacks `TEXCOORD_1`, which the shared lighting shader uses. Neither that pillar nor its proposed rotations, maps, floor, sand, plinths or scene lighting are in this change.
- `node tools/gallery-architecture-inventory.mjs` reads each GLB's real primitive and the files on disk. The accompanying tests compare counts, UV sets, placement metadata, file coverage and digests. Correct numbers do not approve a picture.
