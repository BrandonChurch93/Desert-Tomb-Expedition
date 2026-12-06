# Round 46B Checkpoint 1 (20-Minute Report) — Isolated Floor & Side Sand on Recent Main

- **Timestamp**: 2026-12-05 11:18 PM MST (101 min remaining until 12:59 AM MST limit)
- **Working branch**: `agent/gallery-r46b-floor-sand` (branched cleanly from recent `origin/main` `48221df3`, which already has `af2b7412` beams installed; zero pillar/beam/sill/mural edits)
- **Trial 1 commit**: `9bf3c23b` (10 files: `floor.glb`, `floor_{albedo,normal,orm}.png`, `sand.glb`, `sand_{albedo,normal,orm}.png`, `manifest.json`, `placement.json` tri counts only)

## Exact `end_wall` Provenance for Separate Limestone Sill (`agent/gallery-r45b-sill` @ `4a662be0`)

The limestone sill remains **entirely separate** on `agent/gallery-r45b-sill` (`4a662be0`). Its base `end_wall` assets are **bit-for-bit identical** between `dedc068e` and current `origin/main` (`48221df3`), originating from commit `fcb1e81e` ("Eighth landing onto main: 48 files from agent/gallery-landing at c853208"):

| File | `origin/main` (`48221df3` = `fcb1e81e`) bytes & SHA-256 | `agent/gallery-r45b-sill` (`4a662be0`) bytes & SHA-256 | Exact Change |
|---|---|---|---|
| `public/assets/gallery/architecture/end_wall.glb` | `2,204` B `d1334506fb80c77f2ff283c246ba9792a231262443fa04a974dbc86528bfc906` | `2,824` B `83d97fdcc97bd6bf319c78963a8c8d5da22d9cdbed44e99fd11710667d47e7f7` | Appended 6 sill tris / 12 verts (`X [-1.10,+1.10], Y [-3.545,-3.500], Z [-104.998,-104.502]`, `2.00 mm` clearances both ends, `UV0`/`UV1` in unused doorway cutout) |
| `public/assets/gallery/architecture/maps/end_wall_albedo.png` | `689,023` B `fccf1f87ee23e8311a28438aa0ba11cb03b3b7069871da479c4297b6973c7c05` | `737,153` B `d1484256709bb0e5348b639584a1150aff4e2deadfa20caed227fdfd3c6f5f1c` | Painted matte light limestone ONLY inside unused doorway cutout `x=[404,619], y=[506,764]`; all 14 original wall tris bit-for-bit untouched |
| `public/assets/gallery/architecture/maps/end_wall_orm.png` | `3,526` B `fb1a4bf8d9f4258c425b4d77c282da0b11f66d99a142074630c78769bea6a66d` | `68,189` B `fd9a7b9acf1a3b33111512d10396d4ad39f36ee9c18d5aa484d93cd6709204cd` | Set `ORM=[243.5, 221.2, 0.0]` (matte non-metal) ONLY inside unused doorway cutout |
| `public/assets/gallery/architecture/maps/end_wall_normal.png` | `77` B `b8e871ad80427c679edeb3e0d690a38638bd2ea14a215edc97123505255014e4` | unchanged | unchanged |

## Trial 1 (`9bf3c23b`) Results & Honest Failure Diagnosis (vs `LOOK` and `origin/main` `48221df3`)

- **Architecture-only placed triangles**: `origin/main` `86,972` -> Trial 1 **`136,832`** / `200,000` (`floor.glb` `32,768` tris, `sand.glb` `18,816` tris; `15/15` architecture + manifest tests PASS; walked height preserved: median `y = 0.0000 m`, range `[-0.0134, +0.0086] m`).
- **Live visible route metrics**: Measuring true post-GLB WebGL `renderer.info.render` (triangles & draw calls) in Trial 2 alongside `origin/main` baseline (`engine.info().stats` reported stand-in counts `235,230` tris / `486` meshes; `roomVisibility` confirmed `["pillars","bridge","keyroom","gallery","burial"]`).
- **What worked in Trial 1**: Broad irregular limestone flagstone scale (3–4 plates across the 5.3 m aisle), worn-plane beveled edges with dusty joints (no dark stripes), and 100% preserved beams, arches, pillar paint, and blue murals.
- **Four defects caught in Trial 1 (to fix in Trial 2)**:
  1. **Pastel pink/olive-green tint on some slabs**: caused by independent per-channel RGB random jitter; fixing to a single natural limestone luminance/warmth axis (`R > G > B`, zero pink/green).
  2. **Blotchy brown pit spots**: caused by thresholded low-frequency noise; replacing with fine mineral grain and subtle sedimentary veining.
  3. **Black shadow pockets in front of plinths 2 + jagged sand toe**: root-caused! On `origin/main`, `sand.glb` `UV1` maps left ribbon `x ∈ [-4.4, -1.82]` to `u1 ∈ [0.000, 0.384]` and right ribbon `x ∈ [+1.81, +4.4]` to `u1 ∈ [0.614, 1.000]`. Trial 1 mapped `u1 = (x+4.4)/8.8`, shifting the baked plinth shadows into the open aisle. Fixing `sand.glb` `UV1` to match `origin/main` + doubling cross-ribbon resolution (`40` cols) + softer gradual toe fade.
  4. **Slightly pillowy slab bevels**: tightening bevel width from `5.2–7.4 cm` to `2.4–3.8 cm` with crisper hand-cut worn limestone chamfer planes.

## Immutable Proof-Only Branch (`agent/gallery-r46b-proofs-t1`)

Contains matched same-camera `gallery.look` (`2720×1530`, film tier) originals for `origin/main` (`48221df3`) and Trial 1 (`9bf3c23b`), native floor detail crops, and `MANIFEST.txt`.
