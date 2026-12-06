# Entry Ramp Graphics Pass (Round 1) & Bridge 29 Isolated Comparison Report

- **Branch**: `agent/ramp-quality-r1`
- **Code Commit**: `87e21da6` (ramp maps + ramp-only loader rebalance)
- **Proof Branch (orphan, unmarked, never merged)**: `agent/ramp-quality-r1-proof` (`f34f0e7d109a70ebf4dec15469f55e51cd0dc7f6`)
- **Isolated Bridge Port Branch (script-free trial on `36cddee3`)**: `agent/bridge-r29-port` (`48201849` shoulders, `3de796f9` door sync)
- **Retained Bridge 29 Untouched Branches**: `agent/bridge-look` (`d49a897b`), `proof/bridge-r29-stills` (`7f989943`)

## Part 1 — Entry Ramp Dedicated Graphics Pass

### Diagnosis vs Approved `S03`
Comparing unmarked `ramp.test` and `ramp.s03` film baselines against approved `references/approved/Desert Tomb Expedition - SR3 03 Entry Ramp - 2720x1530.png`:
1. **Hard wall glare + flat skinny repeated mural figures**: Baseline wall albedo was overly saturated yellow-orange with flat 2D color fills and weak normal relief, while `loader.ts` drove the brazier lightmap layer (`lBrazier = 1.65`) and overhead fill (`lFill = 0.72`) too hot, blowing out the right wall beside the brazier.
2. **Uniform orange paving + weak daylight pool on the floor trap**: Baseline `floor_albedo.jpg` and `floor_normal.jpg` were overly uniform orange-tan with thin regular seams, and the doorway shaft (`lShaft = 1.05`) barely separated the daylight pool on the pressure-plate trap from the surrounding slabs.

### Changes Made (Ramp-Only Scope)
- **Sculpted weathered bas-relief wall maps (`public/assets/ramp/maps/wall_albedo.jpg`, `wall_normal.jpg`)**: Replaced flat skinny figures with fuller sculpted bas-relief figures (broader shoulders/torsos/waists, carved linen folds, raised star headdresses, carved sun disks and scorpions, deep chiseled contours, chipped plaster edges, warm weathered ochre plaster, and aged lapis dado). Preserved all mural subjects and horizontal frieze layout.
- **Broken-joint limestone floor, stone & sand maps (`floor_albedo.jpg`, `floor_normal.jpg`, `stone_albedo.jpg`, `sand_albedo.jpg`)**: Replaced uniform orange paving with cooler weathered desert limestone slabs, irregular chipped mortar joints, recessed spalls, subtle per-stone value variation, and sand-dust accumulation in seams.
- **Ramp-only lightmap layer balance & soft shaft (`src/world/ramp/loader.ts`)**: Reduced `lBrazier` (`1.65 -> 1.10`) and `lFill` (`0.72 -> 0.50`) to eliminate hard right-wall glare, increased `lShaft` (`1.05 -> 1.48`) with softer cubic-feathered daylight shaft planes and a restrained floor pool centered on the pressure-plate trap. No shared shader, post-processing, global camera, collision, or gameplay changes.

### Quantitative Verification vs Approved `S03`
| View / State | 15-Patch CIELAB Delta-E | 12-Box Delta-E | Mean L (Ref `39.54`) | Mean C (Ref `25.81`) |
| --- | --- | --- | --- | --- |
| Baseline `ramp.test` film | `24.56` | `23.84` | `44.22` | `44.42` |
| Pass 1 `ramp.test` film | `17.52` | — | — | — |
| Pass 2 `ramp.test` film | `16.03` | — | — | — |
| **Final `ramp.test` film (`87e21da6`)** | **`15.70`** | **`14.77`** | `32.31` | `26.34` |
| Baseline `ramp.s03` film | `23.90` | `23.15` | — | — |
| **Final `ramp.s03` film (`87e21da6`)** | **`16.05`** | **`15.24`** | `30.71` | `25.69` |

### QA Gates (`agent/ramp-quality-r1` @ `87e21da6`)
- `npm run typecheck`: PASS
- `npx vitest run src/world/ramp/ src/world/walk.test.ts`: PASS (14/14 tests)
- `npm run build`: PASS
- `npm run walk`: PASS (entry ramp floor trap, collision, and full walkthrough preserved)

## Part 2 — Bridge 29 Isolated Portability & Same-Camera `eeb5648e` vs `dedc068e` Comparison

### Script-Free Portability Trial on `36cddee3` (`agent/bridge-r29-port`)
- `48201849`: Isolated stone shoulders on the five bridge planks. Independent lead raycast caught that the outer edge surface sat `2 cm` below walking height; shared `dedc068e` fixed that flush across all five planks.
- `3de796f9`: Isolated door-mesh sync was not taken because it overwrote the entry mesh after `setDoorsShut` while collision still followed a separate threshold.
- **Door Follow-Up Coordination Note**: Deferred to lead-coordinated follow-up so one single authority drives both mesh and collider across slow approach, trap-drop at the actual crossing, and unobstructed return without overwriting the key-room owner's work.

### Same-Camera Side & Overhead Comparison (`eeb5648e` vs `dedc068e`)
Captured in a detached temporary worktree using identical `bridge.test` scene setup + `setCamera` calls with zero R29 lighting/door/blade edits:
- **Side camera**: `pos=[-2.85, -2.25, -57.2]`, `lookAt=[0.0, -3.55, -59.75]`, `vfovDeg=45`
- **Overhead camera**: `pos=[0.0, 1.45, -59.75]`, `lookAt=[0.0, -3.5, -59.75]`, `vfovDeg=52`
- **Visual finding**: In `eeb5648e`, the outer shoulder strips sit `2 cm` below the walkable plank top, showing a clear shadowed step lip along both sides of the five planks. In `dedc068e`, both `0.24 m` stone shoulders sit completely flush with all five walkable plank tops in both side and overhead views, with no extraneous lighting, door, or blade changes.

## Proof Branch Manifest (`agent/ramp-quality-r1-proof` @ `f34f0e7d109a70ebf4dec15469f55e51cd0dc7f6`)
All files below are unmarked PNGs saved in `out/work/stills/` and published verbatim under `proof/ramp-r1/`:

| File | Bytes | Original SHA-256 |
| --- | --- | --- |
| `proof/ramp-r1/ramp-r1-baseline-test-clay.png` | `205057` | `fd2544777e77669d1073818bcc7d25a03ed91c3b640f46ae02302bc3b1167d8f` |
| `proof/ramp-r1/ramp-r1-baseline-test-film.png` | `4169941` | `f4a814734f028c49818c1ca4644f8a2a58a3db7e80aeee56e7a972603d97a8d9` |
| `proof/ramp-r1/ramp-r1-baseline-s03-film.png` | `4133118` | `54411a5689f2f0f064e331f6571851c4e703ef4d985732918d4269a04dd347b2` |
| `proof/ramp-r1/ramp-r1-final-test-film.png` | `3719784` | `2c298b92341543d203d47fae9a26e24f796ce58799738c52969a0e48e20212f0` |
| `proof/ramp-r1/ramp-r1-final-s03-film.png` | `3659598` | `99061e8497a7a7269069c2d9404525152e3cf4b87a0c0a98d79179c1a1e80e55` |
| `proof/ramp-r1/ramp-r1-sxs-s03-before-after.png` | `3976515` | `52d165c662039571cdf7631776fc799709e46553c8e6f8e381d237144ba99888` |
| `proof/ramp-r1/bridge-cmp-eeb5648e-side.png` | `2468332` | `e2557d35aa89d04aa2ddfd94ef1e859ba266b527beda9176893fdba5352432e7` |
| `proof/ramp-r1/bridge-cmp-dedc068e-side.png` | `2454142` | `7bf037bd24df90f5d7e79dc2fc9de055396fc5719b470e91e1e71d908b5a000c` |
| `proof/ramp-r1/bridge-cmp-eeb5648e-overhead.png` | `2738370` | `8ef33930a72dd834add43d8bd4aea983ada7cfc8cca5103d680cabf36067f2b2` |
| `proof/ramp-r1/bridge-cmp-dedc068e-overhead.png` | `2798906` | `c82d5ccfa06847c0b387887d521ea8415deab5a8d603fe161cfede794192f3f0` |
| `proof/ramp-r1/bridge-cmp-sxs-side-eeb-vs-ded.png` | `980064` | `72521e274066273d62712734360bc3de5bc57e47ad45d609b64dec77210b4be6` |
| `proof/ramp-r1/bridge-cmp-sxs-overhead-eeb-vs-ded.png` | `923732` | `2ce50b2ea8a9931d2c373b2c40082c92e1a51030870540546a970541da1535ac` |
