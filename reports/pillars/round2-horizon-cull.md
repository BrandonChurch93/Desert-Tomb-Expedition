# Pillar Hall R2 — Exterior Horizon Culling-Only Fix

- **Base**: `origin/main` @ `0fa3eb60` ("Save the direct graphics update and pictures index for status 152")
- **Branch**: `agent/pillars-r2-horizon-cull`
- **Scope**: Culling-only fix (`src/scenes/blockout.ts` only — zero R1 lamp, atmosphere, seal, paving, exposure, or reference changes).

## Root Cause & Existing-Gate Fix

`public/assets/exterior/desert_horizon.glb` (`exterior_desert_horizon`) was previously mounted directly onto `this.root` in `src/scenes/blockout.ts`, bypassing `src/scene/roomCulling.ts`. Measurement of `desert_horizon.glb` shows 14 triangles intersecting Area 4 (`x ∈ [-5, 5], y ∈ [-3.5, 5.5], z ∈ [-53, -28]`, including the mesa wall at `z = -45.0..-49.77`) and 3 triangles overlapping the Hall of Pillars roof opening (`y >= 5`), occluding both the far gilded doorway and the roof sky break in `pillars.s04`.

Fix: mount `exterior_desert_horizon` under the existing `'camp'` room group (`this.areas.get(CULL_ROOM_AREA_ID.camp)?.group ?? this.root`). `src/scene/roomCulling.ts` (`applyRoomVisibility` / `setSubtreeDrawn`) already governs `'camp'` via `ROOM_VISIBILITY` and `passesGates(..., { tombDoorShut })` without touching `visible` flags, lights, or `scene.background` (exterior sky):
- Above ground (`camp`, `front`, `outdoor`, `fallback`): `'camp'` is visible -> `exterior_desert_horizon` is drawn.
- Ramp transition with tomb door open (`ramp.test`, `tombDoorShut = false`): `'camp'` is visible -> `exterior_desert_horizon` is drawn.
- Underground (`pillars`, `pillars.s04` with `tombDoorShut = true`, `corridors.pillars`, `treasury.s05`, `bridge`, `keyroom`, `gallery`, `burial`): `'camp'` is culled -> `exterior_desert_horizon` is culled, while `scene.background` (legitimate exterior sky seen through the ramp doorway or Hall of Pillars roof opening) is never hidden.

## Control-Frame Proof (Same `0fa3eb60` Base, Same Camera & Seed = 42, `1360x765` `quick`)

| View | Role | Before (`0fa3eb60`, code `f066f2cefd7d`) pixels sha256 | After (culling-only, code `b1c0d199ed87`) pixels sha256 | Result |
| --- | --- | --- | --- | --- |
| `camp.test` | Above ground | `dc1e50e848a2a961c3e7e4e0234c91229e8e9950875f7ac5a66b810a8a26f7dd` | `dc1e50e848a2a961c3e7e4e0234c91229e8e9950875f7ac5a66b810a8a26f7dd` | Bit-exact identical |
| `ramp.test` | Ramp transition (open door) | `f0aacba0c3be247a9ed5cc8ac44311a60fb77d08f535dac26402fa447bba64a3` | `f0aacba0c3be247a9ed5cc8ac44311a60fb77d08f535dac26402fa447bba64a3` | Bit-exact identical |
| `treasury.s05` | Neighboring room | `72b2fe2338ff954f19a4bd8dee4da1aade7a7ed7ed7520486a4dc204dd6da35a` | `72b2fe2338ff954f19a4bd8dee4da1aade7a7ed7ed7520486a4dc204dd6da35a` | Bit-exact identical |
| `pillars.s04` | Pillar camera 1 (S04) | `c44931cc67467c00f8186fad1db168227edde8f32f02bf2608c570c3bbbc2cf1` | `ba9db4834aa2ce8d738c3a9520e932d8febf1ecf65f8f396f8cd76776d58c306` | Mesa slice & roof plug removed; far door unoccluded & sky visible through roof opening |
| `corridors.pillars` | Pillar camera 2 (regular) | `2418142bd3cfb314de898dc3f6e2156e4bf109e2d2f8a6dec3e5f9f1f7a24ea1` | `2418142bd3cfb314de898dc3f6e2156e4bf109e2d2f8a6dec3e5f9f1f7a24ea1` | Bit-exact identical |

## Verification

- `npm run typecheck`: PASS
- `npx vitest run src/scene/roomCulling.test.ts src/world/exterior/horizonLoader.test.ts`: 31/31 PASS
- `npm run walk`: PASS (all full-route, set-back, door-seal, and escape checks passed)
- Unmarked side-by-side proofs (no grids/lines): `r2-cull-all5-before-vs-after.png` and `r2-cull-pillars-s04-before-vs-after.png` on irrevocable proof branch `agent/pillars-r2-horizon-cull-proof`.
