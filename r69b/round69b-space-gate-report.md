# Gallery R69B — Doorway Contact Mismatch Space-Gate Audit & Flush-Pilaster Trial (FAILED GATE)

**Date:** December 6, 2026 (Mountain Time)  
**Candidate Branch (failed trial kept):** `agent/gallery-r69b-corbel-pocket` (branched from `agent/gallery-r68b-lintel-pocket` @ `0e7fc8d50f07d1feae18c38ee1b3349adace4c0f`; R68B code & proof branches untouched)  
**Proof Branch (measurements only — no new render, no R68B panels copied):** `agent/gallery-r69b-proofs`  
**Space-Gate Verdict:** **FAIL in Half (`0.5`) and Shut (`1.0`) states** (PASS in Open `0.0` state). Per brief ("no new renderer until the space gate passes"), no new WebGL render was run.

---

## 1. Visual Face vs Collision Face in World Coordinates (R69B Flush-Pilaster Trial)

Walker dimensions from `config/showcase.json`: `bodyWidthM = 0.40 m` (`bodyRadius = 0.20 m`), `eyeHeightM = 1.65 m`, `floorY = -3.50 m`, vertical collision band `y ∈ [-3.35, -1.85]`.  
Overhead corbelled pocket sits at `y ∈ [-1.50, +0.58]`, `x ∈ [-0.80, +0.80]`, `z ∈ [-70.40, -70.20]` (`0.35 m` above `eyeY = -1.85 m`).

| Location (`x`) | State | Side | Visual Face (`z`) | Collision Face (`z`) | Delta (`visual - collision`) | Result |
| --- | --- | --- | --- | --- | --- | --- |
| **Centre (`0.00`)** | Open (`0.0`) | Gallery / Key Room | Open (`y ∈ [-3.50, -1.50]`) | Open | `0.000 m` | PASS (clear passage) |
| **Centre (`0.00`)** | Half (`0.5`) / Shut (`1.0`) | Gallery (`-Z`) | `-70.360` (`visual_slab`) | `-70.300` (`Far door slab`) | **`-0.060 m`** | **FAIL (`6.0 cm` visual penetration)** |
| **Centre (`0.00`)** | Half (`0.5`) / Shut (`1.0`) | Key Room (`+Z`) | `-70.060` (`visual_slab`) | `-70.000` (`Far door slab`) | **`-0.060 m`** | **FAIL (`6.0 cm` air gap)** |
| **Left / Right Shoulders (`±0.65`)** | Open / Half / Shut | Gallery (`-Z`) | `-70.200` (`arch_south_wall`) | `-70.200` (`Key room far wall`) | **`0.000 m`** | PASS (fixed from `-0.200 m` in R68B) |
| **Left / Right Shoulders (`±0.65`)** | Open / Half / Shut | Key Room (`+Z`) | `-70.000` (`bk_keyroom_doorframes`) | `-70.000` (`Key room far wall`) | **`0.000 m`** | PASS |
| **Left / Right Corners (`±0.50`)** | Open (`0.0`) | Gallery (`-Z`) | `(±0.500, -70.200)` | `(±0.500, -70.200)` | **`0.000 m`** | PASS (fixed from `-0.200 m` in R68B) |
| **Left / Right Corners (`±0.50`)** | Open (`0.0`) | Key Room (`+Z`) | `(±0.500, -70.000)` | `(±0.500, -70.000)` | **`0.000 m`** | PASS |
| **Left / Right Corners (`±0.50`)** | Half (`0.5`) / Shut (`1.0`) | Gallery (`-Z`) | Slab corner `(±0.510, -70.360)` proud of wall `(-70.200)` | Slab corner `(±0.500, -70.300)` | **`-0.060 m` Z / `0.010 m` X** | **FAIL (`6.0 cm` straight / `3.1 cm` diag penetration + unframed `16 cm` proud slab)** |
| **Left / Right Corners (`±0.50`)** | Half (`0.5`) / Shut (`1.0`) | Key Room (`+Z`) | Wall `(±0.500, -70.000)`, slab `(±0.510, -70.060)` | `(±0.500, -70.000)` | Wall `0.000 m` / Slab `-0.060 m` | Slab recessed `6.0 cm` |

---

## 2. Player-Radius (`r = 0.20 m`) Straight & Diagonal Approach Summary (R68B vs R69B)

Simulated step-by-step (`step = 0.005 m`) with `resolveHorizontalCollision` across all 30 `(target × approach)` combinations per state (full table in `r69b_space_gate_audit.json`):

| State | R68B Worst Skin-to-Visual Clearance | R69B Worst Skin-to-Visual Clearance | Exact R69B Failure Modes (`< 0` = visual penetration) |
| --- | --- | --- | --- |
| **Open (`0.0`)** | `-0.2000 m` (shoulders & corners, Gallery straight) | **`0.0000 m`** (PASS across all 30 approaches) | None — surround contact mismatch completely eliminated |
| **Half (`0.5`)** | `-0.2000 m` (pilasters) | **`-0.0600 m`** (Gallery straight at centre & corners) | `-0.0600 m` straight into `visual_slab` (`stop z = -70.50`, skin `-70.30` vs slab `-70.36`); `-0.0295 m` to `-0.0311 m` straight/diagonal at shoulders (`stop x = ±0.6741, z = -70.40`) grazing proud slab corner `(±0.51, -70.36)`; `+0.0600 m` air gap from Key Room (`stop z = -69.80`, skin `-70.00` vs slab `-70.06`) |
| **Shut (`1.0`)** | `-0.2000 m` (pilasters) | **`-0.0600 m`** (identical to Half) | Identical to Half (`visual_slab` spans full walker band `y ∈ [-3.50, -1.50]`) |

---

## 3. Accounting for the `6.0 cm` Slab Interval Difference & Existing Rear Clearance Invariant Conflict

The `6.0 cm` slab mismatch is **distinct from the shape of the doorway surround** and stems from a **hard mathematical conflict** between two fixed constraints:

1. **Canonical layout / collision slab (`world/layout.json` Area 6 `Far door slab (way on)`):**
   - `centre = [0.0, -0.5, -70.15]`, `size = [1.0, 2.0, 0.30]` -> collision interval **`z ∈ [-70.300, -70.000]`** (`0.30 m` deep).
2. **Existing rear clearance invariant (`origin/main:src/world/mechanisms/mechanismLoader.test.ts`, line 196):**
   - `expect(exitBox.max.z).toBeLessThan(-70.05);` — requires the carved Key Room exit face (`keyroom_carved_exit_face`) to stay recessed more than `5.0 cm` behind `bk_keyroom_doorframes` (`z = -70.0001`), matching `S07`.
   - With `zRecess = -0.06` (`max.z = -70.060`) and canonical `depth = 0.30 m`, the visual slab interval is **`z ∈ [-70.360, -70.060]`** — shifted **`-0.060 m` (`6.0 cm`)** relative to the collision slab `[-70.300, -70.000]`.
3. **Why no geometry-only fix can satisfy all constraints simultaneously:**
   - Any rigid `0.30 m` visual slab with `max.z < -70.05` MUST have `min.z = max.z - 0.30 < -70.35`, creating **`> 5.0 cm` unavoidable Gallery-side visual penetration** against the `-70.30` collision face and **`> 5.0 cm` Key Room-side air gap** against the `-70.00` collision face.
   - Additionally, ending the lower pilasters flush at `z = -70.20` while keeping the `0.30 m` slab at `z ∈ [-70.36, -70.06]` means that in Half and Shut states the lowered slab protrudes `16.0 cm` (`z ∈ [-70.36, -70.20]`) out into the Gallery in front of the flush wall with unframed side edges.

### Real Resolution Options Requiring an Explicit Decision
- **Option A (keep `0.30 m` slab + `max.z < -70.05`):** Update `world/layout.json` `Far door slab` centre Z from `-70.15` to `-70.21` (`z ∈ [-70.36, -70.06]`) and pair with R68B's full-height surround + matching pilaster colliders (`z ∈ [-70.40, -70.20]`) so the lowered slab stays framed and `visual == collision` everywhere.
- **Option B (keep `world/layout.json` slab at `[-70.30, -70.00]` + `0.30 m` slab):** Explicitly relax `mechanismLoader.test.ts:196` from `max.z < -70.05` to `max.z <= -70.002` (`zRecess = -0.002`, `2 mm` behind `bk_keyroom_doorframes` -> `0.2 cm` residual delta), noting the slab still projects `10 cm` proud of the `0.20 m` wall on the Gallery side.
- **Option C (keep `0.20 m` wall flush + `max.z < -70.05`):** Align both `world/layout.json` `Far door slab` and visual slab depth to `0.14 m` (`z ∈ [-70.20, -70.06]`), eliminating both the overhead pocket and any wall/slab projection.
