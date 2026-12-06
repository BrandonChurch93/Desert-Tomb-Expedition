# Darker carved beams at the first capitals

Only the beam mesh and its colour, normal and packed surface maps come from `agent/gallery-r45b-beam` at `a43b791b6b5a72c2d0ea58a228ab2d5725692ba6`. The two overhead placements, all light packs, the floor, pillar colours, threshold and cameras stay on the shared build. The earlier redder carved version is recorded in `43b-beams-RECIPE.md`.

To reproduce the installed export bytes on the previous tree, restore the four named paths from that exact commit, not the branch's whole architecture folder:

```sh
git restore --source=a43b791b6b5a72c2d0ea58a228ab2d5725692ba6 --worktree -- \
  public/assets/gallery/architecture/beam.glb \
  public/assets/gallery/architecture/maps/beam_albedo.png \
  public/assets/gallery/architecture/maps/beam_normal.png \
  public/assets/gallery/architecture/maps/beam_orm.png
node tools/gallery-architecture-inventory.mjs --write
node tools/gallery-architecture-inventory.mjs
```

In the beam row of `parts/PARTS.json`, take the digests of these four files from the regenerated manifest and record the source named above. Do not copy the candidate's manifest: its total byte count was stale. Recomputing the inventory from the files yields 39,833,062 bytes, 44,131 fewer than before, and the same 86,972 placed architecture triangles. That is not a timing or appearance score.

The same-camera before, after and corner crops are on `agent/gallery-weathering-r45b-proofs-part1` at `064d6e92e265da3b7b3263c6d40d38e81ffdb778`, under `proofs/round45b-part1/`. The fine bright joints recede at both first capitals, and the panel undersides read darker and less red. The room still has a brighter ceiling pattern, more uniform shapes and less dusty air than the approved look. These pictures isolate the candidate against `dedc068e`; they are not a new whole-gallery render of the later shared tree. The gallery's review state is unchanged.
