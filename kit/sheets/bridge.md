# Unit Sheet · `bridge` (The blade bridge)

> Phase 4 unit (Area 5, The blade bridge / Chasm & Pendulum Bridge). Every dimension, part, material, light source, budget, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `bridge` — The blade bridge, Area `5`, `lookSample: false` (`config/showcase.json`, `units.bridge`).
- **Role:** Stone chamber cut wall-to-wall by a deep dark chasm (`7.5 m` across, `12 m` deep), crossed by a narrow rail-less stone bridge of five breakable escape slabs swung up by a pull chain on the near ledge, guarded by four out-of-step half-moon bronze pendulum blades with sunburst inlay hanging on twin iron chains from the ceiling, lit by an oil basin on the near ledge feeding a left-wall stone oil gutter and two bronze fire bowls on the far ledge flanking an open gilded-surround doorway under a rayed gold sun disc and twin painted gilded pillars (`kit/02-SUBJECT.md`, The units; `world/inventory.json`, Area 5).
- **Approved keys:** `S06` (`Desert Tomb Expedition - SR3 06 Blade Bridge - 2720x1530.png`, code `P06`); `pending`: none (`config/showcase.json`, `units.bridge`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (chamber width `5.5 m`, length `11.0 m`, height `8.0 m` above ledges, shaft `7.5 m` across and `12.0 m` deep, bridge `7.5 × 1.6 × 0.4 m`, four blades `1.5 × 0.7 × 0.08 m` on `7.45 m` chains swinging `±1.75 m`).
  - `SP5` / `SP14` / `SP17`: The chamber starts dark with all fires unlit. The walker lights the oil basin on the near ledge (`[-2.3, -3.3, -55.2]`), and fire runs along the stone oil gutter on the left wall (`x = -2.65`) and far-ledge floor channel to the two bronze fire bowls on the far ledge (`[±2.1, -3.2, -64.2]`). The chamber has no ceiling opening; the dusty light above the far door in `S06` is firelight from the two fire bowls catching hanging dust and smoke reflected off the gilded surround (`fires` group, manager's call Dec 2, 2026; `kit/04-LOOK.md`, 3. The light).
  - Far doorway settled difference (`world/layout.json`, Area 5): The doorway on the far ledge (`1.2 × 2.2 m`) stays open and plain inside (leading to Area 6, the key room); `S06`'s shut gilded leaves are not built, while the gilded surround, rayed sun disc, and flanking painted gilded pillars are kept.
  - Escape behaviour (`world/inventory.json`, Area 5): During the escape, the five stone bridge slabs fracture and fall apart behind the walker, and the pendulum blades fall into the chasm.

## 2. Dimensions and coordinates (`world/layout.json`, Area `5`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in, Three.js Euler order `YXZ` (`world/layout.json`, top level).
- **Area bounds:** `min: [-2.75, -15.5, -65.0]`, `max: [2.75, 4.5, -54.0]` (`world/layout.json`, Area 5 `bounds`).
- **Floor & vertical levels:**
  - Walking floor (near ledge, bridge deck top, far ledge): `y = -3.5 m`.
  - Chasm shaft floor: `y = -15.5 m` (`12.0 m` below ledges; slab centre `[0, -15.65, -59.75]`, size `[5.5, 0.3, 7.5]`).
  - Chamber ceiling underside: `y = 4.5 m` (`8.0 m` above ledges; slab centre `[0, 4.65, -59.5]`, size `[5.5, 0.3, 11.0]`).
- **Openings / doors:**
  - Near opening (from Area 4 `pillars`): centre `[0, -1.05, -54.0]`, width `2.8 m`, height `4.9 m`, leads to Area `4`.
  - Far doorway (to Area 6 `keyroom`): centre `[0, -2.4, -65.0]`, width `1.2 m`, height `2.2 m`, leads to Area `6`.
- **Set-back point:** `[0, -3.5, -55.0]` (near ledge; obstacle `blade bridge`).

## 3. Parts in `bridge` (`world/layout.json`, Area `5`; `world/inventory.json`, Area `5`)

All 27 layout solids in Area `5` plus carved chasm arches, wall torch sconces, and escape deck detailing:

- **Near ledge (1):** centre `[0, -9.5, -55.0]`, size `[5.5, 12.0, 2.0]` (top at `y = -3.5`, `z ∈ [-56.0, -54.0]`), worn dressed sandstone slabs with bevelled chasm coping stones.
- **Far ledge (1):** centre `[0, -9.5, -64.25]`, size `[5.5, 12.0, 1.5]` (top at `y = -3.5`, `z ∈ [-65.0, -63.5]`), worn sandstone slabs with cut floor oil channel.
- **Chasm shaft floor & dark void liner (1):** floor centre `[0, -15.65, -59.75]`, size `[5.5, 0.3, 7.5]`; deep chasm walls descend `12.0 m` into near-black shadow.
- **Chasm side walls & carved chasm arches (2 walls + transverse arches):** left wall centre `[-3.0, -5.5, -59.5]`, right wall centre `[3.0, -5.5, -59.5]`, each `[0.5, 20.0, 11.0]` of warm ashlar sandstone blocks (`0.5–1.0 m` courses) with deep soot/shadow falloff below `y = -6.5`, framed by recessed wall buttress piers and carved stone transverse chasm arches near the `y = 4.5` ceiling clearing the full `±1.75 m` blade swing arc.
- **Chamber ceiling (1):** centre `[0, 4.65, -59.5]`, size `[5.5, 0.3, 11.0]`, recessed dark stone with iron chain-anchor plates at `z = -57.4, -58.9, -60.4, -61.9`.
- **Far wall with open doorway (3 wall panels):** left `[-1.675, 0.5, -65.5]` (`2.15 × 8.0 × 1.0`), over opening `[0, 1.6, -65.5]` (`1.2 × 5.8 × 1.0`), right `[1.675, 0.5, -65.5]` (`2.15 × 8.0 × 1.0`).
- **Gilded doorway surround & rayed sun disc (4):** left jamb `[-0.8, -2.2, -64.96]` (`0.4 × 2.6 × 0.08`), right jamb `[0.8, -2.2, -64.96]` (`0.4 × 2.6 × 0.08`), lintel `[0, -1.1, -64.96]` (`1.2 × 0.4 × 0.08`) with moulded cavetto cornice, and sculpted hammered-gold rayed sun disc at `[0, -0.1, -64.95]` (`1.1 × 1.1 × 0.1`).
- **Painted gilded pillars beside the far doorway (2):** left `[-1.6, 0.5, -64.5]`, right `[1.6, 0.5, -64.5]`, each `0.85 m` diameter, `8.0 m` tall, featuring hammered gold-leaf shafts, flared lotus capitals, and banded red/blue/green painted collars and dados with gold star bands and diamond chevrons (`S06`).
- **Narrow stone bridge deck with breakable escape planks (5 slabs):** spans `z ∈ [-63.5, -56.0]` (`7.5 m` long, `1.6 m` wide, `0.4 m` thick, top at `y = -3.5`), hinged at the far ledge (`z = -63.5`) so `setDeployed(0..1)` swings it `90°` from vertical rest in the shaft up to level (`shown` in `S06`), and composed of 5 individually articulated pale sandstone slabs (`1.6 × 0.4 × 1.5 m`) with chisel/blade scratch marks that crack, tilt, and drop into the chasm via `breakableDeck.setCollapseProgress(p)` or `breakableDeck.breakPlank(i, p)`.
- **Pull chain for the bridge (1):** centre `[2.2, -2.0, -55.6]`, size `[0.1, 3.0, 0.1]`, dark forged iron links with pull handle ring and upper wall pulley bracket; translates down `0.5 m` when pulled.
- **Four swinging bronze pendulum blades & twin iron chains (4 assemblies):**
  - Rest centres: `z = -57.4, -58.9, -60.4, -61.9`, `x = 0`, `y = -2.95` (lower edge `0.2 m` above bridge deck at `y = -3.3`).
  - Each blade: `1.5 m` wide along straight top bar, `0.7 m` deep curved half-moon crescent, `0.08 m` thick, forged bronze with hammered gold-bronze sunburst inlay (raised central half-dome and radial flutes), sharpened bevelled lower crescent edge, and two forged iron shackle lugs.
  - Each chain pair: two `7.45 m` dark forged iron chains running from ceiling anchor `(±0.52, 4.5, z_i)` to the blade shackle lugs, swinging together around the ceiling pivot `(0, 4.5, z_i)` through `±13.59°` (`±1.75 m` lateral sweep), out of phase with each other and deterministically driven by `update(t)`.
- **Oil basin, stone oil gutter, far-ledge oil channel & fire bowls (5):**
  - Near-ledge stone oil basin: `[-2.3, -3.3, -55.2]`, `0.5 × 0.4 × 0.5 m`.
  - Left-wall stone oil gutter: `[-2.65, -3.6, -59.5]`, `0.2 × 0.2 × 11.0 m` (clears blade swing by `0.6 m` vertically).
  - Far-ledge cut oil channel: `[-0.225, -3.49, -64.825]`, `4.65 × 0.02 × 0.15 m`.
  - Left & right bronze fire bowls on low tripod feet: `[-2.1, -3.2, -64.2]` and `[2.1, -3.2, -64.2]`, each `1.0 × 0.6 × 1.0 m`.
- **Wall torch sconces & cobwebs:** Four forged-iron wall torch brackets with bronze cups mounted along the upper chasm side walls (`x = ±2.62`, `z = -57.0, -62.0`, `y = -1.3`) plus delicate cobweb sheets tucked in the lower near corners (`S06`).

## 4. Materials and palette (`config/look.json`; `kit/04-LOOK.md`)

- **Chasm sandstone blocks (`carvedStone`):** Warm buff/ochre sandstone `#8E775A`–`#A68C6B` (`roughness 0.88`, `metalness 0.03`), coursed `0.5–1.0 m` ashlar mortar joints, darkened soot/grime gradient descending into the chasm.
- **Bridge & ledge flagstones:** Pale worn sandstone `#B89E79` (`roughness 0.86`, `metalness 0.04`), long diagonal blade-gouge scratch marks, chipped bevelled edges, and settled dust grit.
- **Chasm void / abyss stone:** Deep charcoal-umber `#14100D` (`roughness 0.96`, `metalness 0.0`) so the 12 m shaft falls smoothly into black.
- **Hammered gold (`gold`):** Rich yellow gold `#F2C14E` (`metalness 0.94`, `roughness 0.22`, micro-scratches and upward-face dust) on the far doorway surround, rayed sun disc, and pillar shafts.
- **Painted pillar bands (`paintedStone`):** Deep indigo `#13294B` with gold stars `#E8B848`, carnelian red `#7D241B`, malachite green `#1E4D3B`, and diamond/chevron bands (`roughness 0.78`, `metalness 0.06`).
- **Pendulum blade bronze & sunburst:** Aged hammered bronze `#7A5C38` (`metalness 0.84`, `roughness 0.32`) with brighter burnished gold-bronze sunburst inlay `#D4A143` and polished steel-bronze bevelled cutting edge.
- **Forged iron chains & sconces:** Dark oxidized wrought iron `#24211E` (`metalness 0.84`, `roughness 0.56`).

## 5. Lighting (`config/look.json`; `kit/04-LOOK.md`, 3. The light)

- **Area exposure:** `1.08` (`config/look.json`, `exposure.byArea.bridge`).
- **Light group:** `fires` only (no daylight opening, no fill group).
  - Far-ledge fire bowls (`[-2.1, -2.8, -64.2]` and `[2.1, -2.8, -64.2]`): `#FF8628`, base intensity `4.0`, range `12.5 m`, decay `2.0`.
  - Near-ledge oil basin (`[-2.3, -3.05, -55.2]`): `#FF8C2E`, base intensity `2.4`, range `9.0 m`, decay `2.0`.
  - Left-wall oil gutter (`[-2.65, -3.45, -59.75]`): `#FF9130`, base intensity `2.8`, range `10.5 m`, decay `2.0`.
  - Dual-frequency deterministic flicker (`primaryHz: 6.2`, `secondaryHz: 11.7`, `amplitude: 0.14`) driven by `update(t)` with zero `Math.random`.
  - Supports both dark initial gameplay state (`SP5`/`SP14`: all fires off) and lit `S06` showcase state.

## 6. Budgets and tiering (`config/showcase.json`, `budgets.rough`)

| Metric | Project `budgets.rough` | Unit ceiling | `bridge` target (`rough` / `preview` / `film`) |
| --- | --- | --- | --- |
| Triangles | `<= 200,000` | `<= 35,000` | `7,096` (`rough`) / `8,152` (`preview`) / `9,708` (`film`) |
| Draw calls | `<= 100` | `<= 35` | `31` merged/instanced/articulated meshes |
| Texture memory | `<= 256 MB` | `<= 32 MB` | `4.5 MB` (`rough`/`preview`, 256px) / `18.0 MB` (`film`, 512px) |
| Stand-in meshes | `0` | `0` | `0` (`isStandIn: false`, `standin: false`, `unit: 'bridge'`, `areaId: '5'`) |
| Determinism | 100% seeded | 100% seeded | Bit-identical geometry, textures, pendulum angles, and lights for `(seed, tier, t)` |

## 7. Judged views (`config/showcase.json`, `views`; `world/layout.json`, Area `5` `cameras`)

| View id | Camera position | Look at | Vertical FOV | Beside | State |
| --- | --- | --- | --- | --- | --- |
| `bridge.test` | `[0.023, -1.817, -50.4]` | `[0.006, -2.762, -60.355]` | `29.42°` | `S06` | Bridge deployed level, oil basin/gutter/fire bowls lit, four pendulum blades swinging out of phase over the dark chasm |
