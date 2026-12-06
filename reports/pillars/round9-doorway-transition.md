# Hall of Pillars — Round 9 Doorway-to-Passage Transition

- **Branch**: `agent/pillars-r9-doorway` (branched from `origin/main` @ `b80da819`, keeping R8 `agent/pillars-r8-columns` @ `294a119a` and `agent/pillars-r8-trough` @ `ff7c7a4c` completely separate)
- **Proof archive branch**: `agent/pillars-r9-proof` (orphan branch holding all 21 unmarked PNGs, 3 metrics JSONs, report copy, and SHA-256 `r9/manifest.json`)
- **Free disk check**: `5.0–5.1 GB` free on `/home/user/workspace/repo` (checked before captures; no cleanup required)
- **Reference SHA-256 verification** (repo originals match brief hashes exactly):
  - `S04` (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`): `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (MATCH)
  - `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (MATCH)

## Neighboring Rooms & Baseline Defect Audit (`orig-b80da819`)

Whole-world inspection at 1.65 m eye height (`y = -1.85`) with the carried torch active and on return covered three adjoining zones:

1. **Area 4 — Hall of Pillars** (`z ∈ [-53.0, -28.0]`, floor `hall_pillars` at `y = -3.485`, far doorway aperture `x ∈ [-1.4, 1.4], y ∈ [-3.5, 1.4]`, carved door surround `pillars_far_door_surround`).
2. **Adjoining Portal Sleeve** (`corridors_portals_major`, `z ∈ [-54.0, -53.0]`, tiled floor `y = -3.501..-3.516`, inner limestone jambs `x = ±1.268`).
3. **Area 5 — Bridge of Blades** (`z ∈ [-65.0, -54.0]`, near ledge `bk_bridge_shell_1` at `y = -3.500`, hanging pendulum blades and shaft beyond).

Baseline observations on `orig-b80da819`:
- **No unlit floor void or missing passage geometry**: `corridors_portals_major` cleanly connects Area 4 (`z = -53.0`) to Area 5 (`z = -54.0`) with continuous tiled floor and limestone reveal jambs. The dark opening ahead in `door-open-165-approach` is the real Area 5 Bridge chamber (pendulum blades and distant starry shaft visible ahead).
- **Genuine local surface & joint mismatches identified on `pillars_far_door_surround`**:
  1. **Abrupt carved-pocket-to-wall & floor seam**: the pylon piers terminated abruptly at `x = ±3.0` against the darker recessed far wall (`pillars_walls_relief`), and the hall floor (`y = -3.485`, warm sandstone) dropped abruptly at `z = -53.0` onto the portal floor (`y = -3.501`, tiled limestone) with no carved stone sill.
  2. **Stretched / mismatched stone UV scale on `pillars_far_door_surround`**: raw `BoxGeometry` UVs multiplied by `0.25` turned the pylon piers into small, bright orange bricks (`color: 0xe8cfa2`, `roughness: 0.76`) while smearing the base plinths and inner reveal pilasters into stretched stripes that clashed with the large cut limestone blocks of `corridors_portals_major` and the monumental masonry of `S04`.

## Frame Order (Captured Identically Across `orig-b80da819`, `r9-trial1`, `r9-trial2`)

All captures ran at `1280×720` (`rough` tier, `t = 2.000 s`, carried torch active, zero console/page errors):

| Index | View | Eye `[x, y, z]` | Target `[x, y, z]` | vFOV | `doorOpen` | `solved` | `escapeNight` |
|---:|---|---|---|---:|---:|---|---|
| 0 | `door-closed-165` | `[0, -1.85, -49.2]` | `[0, -1.55, -53.0]` | 58 | 0 | true | false |
| 1 | `door-open-165-approach` | `[0, -1.85, -49.2]` | `[0, -1.85, -56.0]` | 58 | 1 | true | false |
| 2 | `door-open-165-threshold` | `[0, -1.85, -51.4]` | `[0, -3.55, -53.7]` | 60 | 1 | true | false |
| 3 | `door-open-165-passage` | `[0, -1.85, -53.3]` | `[0, -2.05, -60.5]` | 60 | 1 | true | false |
| 4 | `door-open-165-return-lit` | `[0, -1.85, -55.4]` | `[0, -1.75, -48.0]` | 60 | 1 | true | false |
| 5 | `door-open-165-return-dark` | `[0, -1.85, -55.4]` | `[0, -1.75, -48.0]` | 60 | 1 | false | true |
| 6 | `door-closed-165-return` | `[0, -1.85, -55.4]` | `[0, -1.55, -53.0]` | 58 | 0 | false | true |

## Single-Intervention A/B Trials (Original vs Reject vs Result)

Only `pillars_far_door_surround` (`src/world/pillars/geometry.ts`, `src/world/pillars/materials.ts`) was touched. Zero changes to collision, timing, door aperture (`x ∈ [-1.4, 1.4]`), room exposure, puzzle, trough, columns, or mirrors.

### Trial 1 (`r9-trial1`) — REJECT
- **Intervention**: Added merged local architectural joint pieces to `pillars_far_door_surround` ONLY: stepped outer wall-return wings (`x = ±3.08`, bridging the pylon pocket into the far wall), flush beveled stone threshold sill (`z = -52.84`, bridging the hall floor to the portal tiles), and thin inner reveal seam collars (`x = ±1.445`, `z = -52.975`) without changing the existing UV mapping or material.
- **Why rejected**: Visually confirmed in `r9-trial1-door-open-165-threshold-rough.png` and `r9-trial1-door-closed-165-rough.png` that keeping the legacy `uv * 0.25` BoxGeometry mapping caused **horizontally smeared wood-grain stripes across the new threshold sill and base plinths**, **vertical streaks on the inner reveal jambs**, and preserved the small bright orange brick mismatch on the pylon piers against the adjoining `corridors_portals_major` limestone blocks.

### Trial 2 (`r9-trial2`) — WINNER (KEPT ON `agent/pillars-r9-doorway`)
- **Intervention**: Replaced the `uv * 0.25` hack on `farSurroundGeom` with **world-space box-projected monolithic ashlar UVs** (`scaleU = 0.048, scaleV = 0.056`, anchored at `floorRefY = PILLARS_BOUNDS.floorLevel`) and calmed `materials.farDoorSurround` to weathered carved limestone (`color: 0xd8be94, roughness: 0.84, bumpScale: 0.045, metalness: 0.03`) alongside the merged stepped outer wall-return wings, flush threshold sill, and reveal seam collars.
- **Result**:
  - Eliminated 100% of UV stretching on the threshold sill, base plinths, outer return wings, and vertical reveal jambs (confirmed in `r9-trial2-door-open-165-threshold-rough.png` and `r9-trial2-door-open-165-return-lit-rough.png`).
  - Replaced the small orange brick pattern with monumental cut ashlar courses matching the scale and tone of both the adjoining `corridors_portals_major` limestone sleeve and the `S04` hall architecture.
  - Preserved exact draw calls (`+0`), textures (`+0.000 MB`), lights (`+0`), door aperture, and open/closed return behavior (`door-open-165-return-dark`, `door-closed-165-return`).

## Closed & Open Ray Checks (Identical Across `orig-b80da819`, `r9-trial1`, `r9-trial2`)

| Ray Check | Origin `[x, y, z]` | Direction | First Hit (`orig` / `trial1` / `trial2`) | Point `[x, y, z]` | Status |
|---|---|---|---|---|---|
| `forwardClosed` | `[0, -1.85, -50.0]` | `(0, 0, -1)` | `pillars_sun_seal_right` (`d = 2.934 m`) | `[0, -1.85, -52.934]` | PASS (closed door blocks) |
| `forwardOpen` | `[0, -1.85, -50.0]` | `(0, 0, -1)` | `[]` (clear to Bridge) | — | PASS (open passage clear) |
| `returnClosed` | `[0, -1.85, -55.4]` | `(0, 0, +1)` | `pillars_sun_seal_right` (`d = 2.466 m`) | `[0, -1.85, -52.934]` | PASS (closed door blocks) |
| `returnOpen` | `[0, -1.85, -55.4]` | `(0, 0, +1)` | `[]` (clear into Hall) | — | PASS (open return clear) |
| `floorHallNear` | `[0, -1.85, -52.5]` | `(0, -1, 0)` | `hall_pillars` (`d = 1.635 m`) | `[0, -3.485, -52.5]` | PASS |
| `floorThresholdNear` | `[0, -1.85, -53.15]` | `(0, -1, 0)` | `corridors_portals_major` (`d = 1.651 m`) | `[0, -3.501, -53.15]` | PASS |
| `floorThresholdCenter` | `[0, -1.85, -53.5]` | `(0, -1, 0)` | `corridors_portals_major` (`d = 1.666 m`) | `[0, -3.516, -53.5]` | PASS |
| `floorThresholdFar` | `[0, -1.85, -53.85]` | `(0, -1, 0)` | `corridors_portals_major` (`d = 1.653 m`) | `[0, -3.503, -53.85]` | PASS |
| `floorBridgeLedge` | `[0, -1.85, -54.5]` | `(0, -1, 0)` | `bk_bridge_shell_1` (`d = 1.650 m`) | `[0, -3.500, -54.5]` | PASS |
| `leftRevealOpen` | `[0, -1.85, -53.5]` | `(-1, 0, 0)` | `corridors_portals_major` (`d = 1.268 m`), `pillars_walls_relief` (`1.400 m`) | `[-1.268, -1.85, -53.5]` | PASS (aperture unchanged) |
| `rightRevealOpen` | `[0, -1.85, -53.5]` | `(+1, 0, 0)` | `corridors_portals_major` (`d = 1.267 m`), `pillars_walls_relief` (`1.400 m`) | `[1.267, -1.85, -53.5]` | PASS (aperture unchanged) |

## Draw Calls & Verification

- **Steady draw calls across all 7 views (identical on `orig`, `trial1`, `trial2`)**: `61, 318, 127, 305, 85, 82, 68` (`+0` draw calls, `0` errors).
- `npm run typecheck`: **PASS**
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts`: **15/15 PASS**
- `npm run walk`: **42/42 PASS** (`408.87 s`, all setbacks, escape stops, and doorway checks green)

## Key Unmarked Comparison PNG SHA-256s (Archived on `agent/pillars-r9-proof`)

| View | `orig-b80da819` | `r9-trial1` (Reject) | `r9-trial2` (Result) |
|---|---|---|---|
| `door-closed-165` | `8c456e6f8c56171336d7a3fe848d523bc80324e30ea23afda323c11a559fd203` | `25c19b18a3573bf9de9fc81a3e729948c74f761df08c1acf962791ba8ac3bb0e` | `65ac703932021299687348ea49a087f78b775e55e8040b810145aef0cfa298e6` |
| `door-open-165-approach` | `9b8fa7346515106b4259200857c72f19b09cbe6889546679dfbcb7ea1df3b392` | `194d4620150161f202b0ac620969346c0c0e08ea8c4907f0610704ab16174e00` | `69528dd7eec3fcaebb107d631369c55cc732a987fd8f9eb202d307696b5de047` |
| `door-open-165-threshold` | `bcc3fa2c9153ff779346ef0ea78fb0c8f00761d183c9a446a6b09c493dca2672` | `5a1ac5cf0292ec35599ee3f129c2852414a79c67a066cbcc6311f506e14a9f49` | `df32d14c10268b058d756027d78feabbb53eabd69be64e2aab9a7d2b9406b2aa` |
| `door-open-165-passage` | `bfddf8b86a738e77835f617fd100234849a4fe2880bb09f3ef0c4548918a044b` | `bfddf8b86a738e77835f617fd100234849a4fe2880bb09f3ef0c4548918a044b` | `bfddf8b86a738e77835f617fd100234849a4fe2880bb09f3ef0c4548918a044b` |
| `door-open-165-return-lit` | `4bf1766c23b51e63dcc20100a05de9b353f58237d62600ae0f957613518c4d47` | `cb651e5a5d27a3548a276121b08249ec0c0ad574d7269e112cb560080a93d4fa` | `e7ecab5d480b547d561df793eb22beb6ad074c74ae8a6a460405bcbabe18eb84` |
| `door-open-165-return-dark` | `e8e2b3ac4692dd860580650fe60253f5127c8ce7d25d64d2dfa1233cba2b182b` | `9b0a4788f6549981c70a7ac6154cc3e354f11b486354606d20631fb2bbfc4265` | `6bd80f883e3e4f0448ab512d7cd5de771b87b9db8b4fd98e0b2f97ecacd3781a` |
| `door-closed-165-return` | `5a317244edbebdc110f430354080899811455a42d4fd7534d5e985593d94d9aa` | `5a317244edbebdc110f430354080899811455a42d4fd7534d5e985593d94d9aa` | `5a317244edbebdc110f430354080899811455a42d4fd7534d5e985593d94d9aa` |
