# Round 58B — Heartbeat #1 (06:52 AM MT)

- Code branch: `agent/gallery-r58b-combined` @ `1312744bbd1281fca838cd4bd3ee32651b85c4cd`
- Combined R55B rough king LOD (`roughLod.ts`) + R57B zero-extra-draw-call Bay 1 contact (`nearBaseContact.ts`), gating `film` tier back to the exact `origin/main` film view (`gallery_look_film`: `1,138,724` tris, `251` calls; `mean_abs_diff = 0.000001`, `max_abs_diff = 1`).
- Judging `r58b_v0` (raw R55B + R57B) as you pass both sides showed Left 1's uneven pockets worked, but Right 1's aisle-facing lower edge read too close to a straight corner because Right 1 had no aisle pocket tongue.
- Kept `r58b_v0` in `r58b/failures/` and made one localized refinement (`r58b_v1`): added an asymmetric Right 1 mid-aisle pocket (`R3_aisle_mid_pocket`, `z = -75.26` vs Left 1's `L3` at `-75.54`, `+64` tris, `+0` draw calls) and slightly softened `L1`/`R1` corner wrap.
- Rough counts (`r58b_v1`):
  - `gallery_look_rough`: `832,034` tris (`-306,690` vs installed, `+1,224` vs R55B, `-307,850` vs R57B), `251` calls (`+0`)
  - `entry_walk`: `826,924` tris (`-306,690` vs installed, `+1,224` vs R55B, `-307,850` vs R57B), `250` calls (`+0`)
- Next: capture apples-to-apples `passing_right` on `installed`, `r55b`, and `r57b`; verify runtime `rough -> film -> rough` switch; record ordinary-speed 1.65 m walking MP4 + 6-frame strip; build full parent-by-parent unmarked comparisons and final report.
