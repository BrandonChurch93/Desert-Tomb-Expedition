# Quality Round 3 Judging — Unit 1: Hall of Pillars (`pillars`)

- Commit judged (MEASURED): `242c116b21f21ebcd201c1109c6e78ab889bfac7` (`dist` code `0d5ff78d19c7`)
- Timestamp: Dec 10, 2026 ~10:59 PM MT
- Renderer (MEASURED): `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`
- Tiers captured (MEASURED): playable (`rough`, 1 sample) and `film` (16 samples), 1280x720, 0 console errors, 0 standins in view.
- Reference compared against (STATED): `S04` (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`)
- Note on view name (MEASURED): `engine.still('pillars.test')` throws `no blockout view named "pillars.test"`; `pillars.s04` renders the S04 reference camera.

## Score: 5.5 / 10

## Three Most Visible Gaps (most damaging first, STATED from unmarked visual comparison)
1. Crushed-black upper hall, ceiling, far wall, and bronze mirrors vs S04's warm bounce-lit sandstone & luminous bronze: From player's eye in both directions (`02-player-fwd-rough`, `04-player-back-rough`, `06-player-fwd-film`, `07-player-back-film`) and the S04 reference camera (`01-refcam-rough`, `05-refcam-film`), the upper third of the hall, ceiling, far wall, and all four bronze mirrors crush into near-black silhouettes, and the gilded columns read as flat matte orange-brown rather than distressed specular gold leaf.
2. Wrong sealed far door geometry and missing sculpted sun seal: `03-player-mid-rough` and `05-refcam-film` show a thin dark framed double door with black horizontal straps and a small flat gold sunburst decal (flanked by two extra black braziers), instead of S04's monumental weathered sandstone double slab with heavy carved lintel and large sculpted reflective gold sun seal.
3. Rigid tube-like sunbeams, oversized polka-dot dust motes, and flat repetitive oil flames: Across all forward, return, and refcam frames, the reflected sunbeams read as opaque floating tubes (and on the return view `04-player-back-rough`, the beam cuts across pitch-black void with a grey cone visible through the ramp door), dust motes appear as uniform round white dots, and the oil troughs lack S04's crisp white flame cores, wall soot, cobwebs at column plinths, and sunlit floor caustics. `film` tier shows negligible visual uplift over `rough`.

## Attached Unmarked Contact Sheet
- `pillars-sheet.jpg` (`151,385` bytes): 2x2 unmarked layout — top-left `02-player-fwd-rough`, top-right `04-player-back-rough`, bottom-left `05-refcam-film` (`pillars.s04`), bottom-right approved reference `S04`.
