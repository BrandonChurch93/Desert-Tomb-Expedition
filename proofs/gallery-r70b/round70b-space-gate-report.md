# Gallery South Wall R70B — Recessed Carved Panel & Structural Rim Space-Gate Report

- **Candidate branch**: `agent/gallery-r70b-recessed-panel` (branched from R69B `2f39291b`; R68B `0e7fc8d5` and R69B `2f39291b` remain intact)
- **Proofs branch**: `agent/gallery-r70b-proofs`
- **Constraints honored**: `world/layout.json` untouched; canonical `0.30 m` slab (`1.00 × 2.00 × 0.30 m`, `z ∈ [-70.30, -70.00]`) and `0.20 m` wall (`z ∈ [-70.20, -70.00]`) fixed in world coordinates; walker (`bodyWidthM = 0.40 m`, `bodyRadius = 0.20 m`, `eyeHeightM = 1.65 m`) untouched; no lighting, settings, renderer, `main`, or `references/` edits; no new render run before space-gate review.

## Geometry Change Summary

1. **`src/world/keyroom/exitSlab.ts`**: Rebuilt `createExitSlab` so the canonical `0.30 m` slab distinguishes two surfaces:
   - **Group 0 (`keyroom_worn_slab_edges`, 78 indices = 13 quads)**: Full structural body (`x ∈ [-0.50, +0.50]`, `z ∈ [-70.30, -70.00]`), Gallery `-Z` face at `z = -70.30`, four outer edges, four Key Room `+Z` load-bearing perimeter rim faces (`0.06 m` wide) at `z = -70.00` (coinciding with the collision face), and four `0.06 m` stone reveal cheeks stepping back to the carved panel.
   - **Group 1 (`keyroom_carved_exit_face`, 6 indices = 1 quad)**: Recessed carved relief panel (`x ∈ [-0.44, +0.44]`, `y ∈ [-0.94, +0.94]` local) at `z = -70.06` (`6 cm` behind the Key Room frame plane `z = -70.00`, satisfying `< -70.05` with `60 mm` true geometric clearance).
   - Added `polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2` on Group 0 only (`polygonOffset = false` on Group 1) so `bk_keyroom_shell` wins the raster depth test above `y = -1.50` in open/half states without shrinking the `0.30 m` slab.
2. **`src/world/mechanisms/mechanismLoader.ts`**: Set `zRecess: 0` and exact `cfg.spec` dimensions (`1.00 × 2.00 × 0.30 m`) so the structural rim coincides with the canonical collision volume (`x ∈ [-0.50, +0.50]`, `z ∈ [-70.30, -70.00]`) while Group 1 stays recessed at `z = -70.06`.
3. **`src/world/gallery/architecture/southWall.ts`**: Tightened the corbelled overhead pocket to match the canonical `z = -70.30` slab face (`zPocketFront = -70.34`, `slotZMin = -70.30`, `slotZMax = -70.00`, 12 quads = 72 indices).
4. **Tests (`mechanismLoader.test.ts`, `southWall.test.ts`)**: Replaced the single-box recess check with separate assertions for the structural rim (`x ∈ [-0.50, +0.50]`, `z ∈ [-70.30, -70.00]`) and the recessed Group 1 carved relief panel (`carvedBox.max.z < -70.05`, exact `-70.06`), preserving the original visual guarantee.

## Space-Gate Audit (`r = 0.20 m`, `eyeHeight = 1.65 m`, Straight & ±45° Diagonal)

Tested 30 approaches per state (`centre`, `left_shoulder`, `right_shoulder`, `left_corner`, `right_corner` × 6 directions from Gallery and Key Room) against the canonical `world/layout.json` colliders and actual R70B visual surfaces:

| State | Worst visual penetration | Max air gap at collider stop | Notes |
| --- | ---: | ---: | --- |
| **Open (`p = 0.0`)** | `0.0000 m` | `0.0000 m` | Exact match on all Gallery & Key Room shoulders/corners; centre passes cleanly. |
| **Half (`p = 0.5`)** | `0.0000 m` | `+0.0600 m` (Key Room centre only) | `0.0000 m` penetration/gap on all Gallery approaches and Key Room shoulders/corners; `+0.0600 m` at Key Room centre is the intentional 6 cm carved-panel recess behind the flush `z = -70.00` rim plane. |
| **Shut (`p = 1.0`)** | `0.0000 m` | `+0.0600 m` (Key Room centre only) | Same exact `0.0000 m` structural contact and intentional `+0.0600 m` carved-panel recess at Key Room centre. |

## Actual-Triangle Depth-Fighting & Pre-Existing Asset Findings

Measured directly against actual triangle buffers of `public/assets/bridge_keyroom/keyroom.glb` (`bk_keyroom_shell`, `bk_keyroom_doorframes`) and `arch_south_wall`:

1. **Carved relief panel (Group 1, `z = -70.0600`)**: **0** coplanar same-facing triangles against `bk_keyroom_doorframes`, `bk_keyroom_shell`, and `arch_south_wall` across **open, half, and shut** (`60 mm` true geometric separation).
2. **Load-bearing rim (Group 0, `z = -70.0000`)**:
   - **0** coplanar triangles against `bk_keyroom_doorframes` and `arch_south_wall` in **open, half, and shut**.
   - **0** coplanar triangles against `bk_keyroom_shell` in **shut** (`y ∈ [-3.50, -1.50]`).
   - **Honest geometric finding in open/half**: Above the lintel (`y ∈ [-1.50, -0.05]`), `bk_keyroom_shell` triangles `516..527` lie on `z = -70.0000` (`n = +Z`), making the raised portion of the slab's `+Z` rim geometrically coplanar (`32` pairs in open, `40` pairs in half). Group 0 `polygonOffset (2, 2)` resolves raster depth-fighting in favor of `bk_keyroom_shell` without shrinking the canonical `0.30 m` slab, but geometric coplanarity above `y = -1.50` cannot be eliminated without shrinking/shifting the slab or cutting `bk_keyroom_shell` (all outside R70B constraints). Any optional future capture should specifically check the lintel-to-ceiling Key Room wall in open and half states for any grazing-angle or shadow-map seam.
3. **Pre-existing `bk_keyroom_doorframes` (untouched `keyroom.glb`)**: Projects `~7.15 cm` into the Key Room (`z ∈ [-70.0001, -69.9285]`) at `|x| ∈ [0.50, 0.80]` in the walker band (`y ∈ [-3.50, -1.50]`).

## Verification

- `TMPDIR=/dev/shm ./node_modules/.bin/tsc --noEmit`: PASS
- `TMPDIR=/dev/shm ./node_modules/.bin/vitest run src/world/gallery/architecture/southWall.test.ts src/world/mechanisms/mechanismLoader.test.ts src/scenes/blockout.test.ts src/walk/out-of-reach.test.ts`: PASS (4 files, 26 tests)
- Full machine-readable triangle and approach audit: `r70b_space_gate_audit.json`
