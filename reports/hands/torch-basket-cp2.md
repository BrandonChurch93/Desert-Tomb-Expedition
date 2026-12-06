# Left-Hand Torch Black Iron / Linen vs. Bright Brass — Wholly Separate Candidate

- **Branch:** `agent/hands-torch-basket` (branched cleanly from `origin/main` `5fa7c86c`, wholly separate from `agent/hands-prybar-grip`)
- **Unmarked proofs branch (never merged):** `origin/agent/hands-torch-basket-proofs` (`a03d3fe8220be0bd616b1d27caf3a7fd74e962a5`)
- **Scope:** Shader-only PBR metal/dielectric separation in `src/hands/nearLightKnee.ts` for `role === 'torch'` while `uTorchBurning > 0.5` (strictly `0` when unlit or stowed; zero emissive; zero extra lamps). Camera, walker, right-hand pry bar, world geometry, `torch.glb`, baked texture maps, and references are untouched.

## Verified Reference & Baseline Hashes

- `T-A` (`references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png`): `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755` (matches `config/showcase.json`)
- Shared baseline `hands.test` (`origin/agent/still-fresh-shared-proofs` `d9ae7d47`, `proofs/shared-build-hands/hands.test.f89ce0ab.film.2720x1530.png`): `2,510,986` bytes, SHA-256 `677f7d3a08ef33c4427b676d9e04156f2023879667e0abbb3eb26c8ec0608123` (original untouched)

## Root-Cause Diagnosis (`torch.glb` + `torch_albedo.png` + `torch_orm.png`)

Direct sampling of `public/assets/tools/torch/torch.glb` against `torch_albedo.png` and `torch_orm.png` across local-Y bands showed:

- `head_iron` (`y > 0.16`, `met > 0.4`, 2,467 verts): mean sRGB `(0.43, 0.39, 0.34)` (linear `~0.130`), `ORM = (AO 0.55, Rough 0.39, Met 0.70)`.
- `head_linen` (`y > 0.16`, `met <= 0.4`, 667 verts): mean sRGB `(0.17, 0.15, 0.12)` (linear `~0.020`), `ORM = (AO 0.61, Rough 0.96, Met 0.00)`.
- `collar_metal` (`0.122..0.153`, `met > 0.4`, 590 verts): mean sRGB `(0.47, 0.41, 0.23)`, `ORM = (AO 0.69, Rough 0.37, Met 0.76)`.

Because `src/hands/nearLightKnee.ts` added `baseAlb * headMask * ... * 1.55` uniformly to both metallic iron (`metalness = 0.70`) and dielectric linen (`metalness = 0.00`), the iron cage received ~6.5x more diffuse fill than the linen behind it, inverting the `T-A` material hierarchy (making the iron cage bright matte grey and brighter than both the linen and the brass collar).

## Code Changes (`src/hands/nearLightKnee.ts`)

- Separated the torch head (`headMask`) by Three.js `metalnessFactor` (`smoothstep(0.22, 0.52, metalnessFactor)`):
  - **Forged black iron cage (`headIronMask`):** Attenuated washed-out diffuse/bounce (`0.24x` / `0.12x`), desaturated to cool-neutral charcoal iron (`cKeep = 0.35`), and replaced flat diffuse fill with narrow flame-from-above metallic specular glints on bevels and rivets.
  - **Oil-soaked woven linen (`headLinenMask`):** Applied warm khaki-tan directional flame-from-above wrap-diffuse lighting (`4.6 * vec3(1.15, 0.82, 0.44)`) only to the dielectric cloth, lifting the weave clearly above the dark iron straps.
  - **Bright burnished antique brass collar (`brassMask`):** Added cylindrical antique-bronze shadow falloff (`brassWrap`), broad + sharp champagne-gold metallic specular gleam, and a local knee ceiling of `0.78` on `collarBrassBoost` (keeping `0.50` on the rest of the torch).
- `v1` -> `v2` refinement (both preserved in proofs): removed the pale outer Fresnel rim on the side iron straps and balanced brass cylindrical contrast so the ferrule reads as metallic antique brass rather than uniform yellow.

## Measured Luminance Hierarchy (`hands.test` Unmarked Close Crops)

| Region | Baseline `d9ae7d47` (sRGB / Lum) | Candidate `v1` (sRGB / Lum) | Candidate `v2` Final (sRGB / Lum) |
| --- | --- | --- | --- |
| Black iron vertical strap | `(130, 98, 63)` / `102.7` | `(39, 36, 33)` / `36.4` | `(26, 23, 20)` / `23.3` |
| Oil-soaked linen panel | `(31, 19, 9)` / `20.5` | `(76, 53, 31)` / `56.3` | `(76, 53, 31)` / `56.3` |
| Burnished brass collar | `(108, 67, 8)` / `71.1` | `(171, 126, 23)` / `128.2` | `(145, 106, 24)` / `108.1` |

Result on `v2`: **Bright brass (`108.1`) > Warm khaki linen (`56.3`, 2.4x iron) > Forged black iron (`23.3`)**, matching `T-A`.

## Verification

- `npx tsc --noEmit`: PASS
- `npx vitest run src/hands/nearLightKnee.test.ts src/hands/heroLoader.test.ts`: PASS (`2/2` files, `10/10` tests)
- `npm run build`: PASS (`built dist/ in 19.4 s`)

## Unmarked Proof Stills (`origin/agent/hands-torch-basket-proofs` @ `a03d3fe8220be0bd616b1d27caf3a7fd74e962a5`)

| Proof Path | Dimensions | Bytes | File SHA-256 |
| --- | --- | --- | --- |
| `proofs/hands-torch-basket/hands.test.torch-v1.film.2720x1530.png` (preserved intermediate) | `2720x1530` | `2,528,453` | `59ed57c42589d02f8168188a925bd244cfd1e5400672c9421a675f9f851943b2` |
| `proofs/hands-torch-basket/hands.test.torch-v2.film.2720x1530.png` (final candidate) | `2720x1530` | `2,521,048` | `614b82fc753782717ae8965745dd4bde7793570bddf34c13a8f5690d790e15d0` |
| `proofs/hands-torch-basket/hands.test.torch-before.close.880x1150.png` | `880x1150` | `726,047` | `ed4b4a362de4474fd4fc8d125ca9c20bffb5b802bd96704e493c3522b4ed9e92` |
| `proofs/hands-torch-basket/hands.test.torch-after-v1.close.880x1150.png` | `880x1150` | `738,629` | `d320ce8572c08ed0640b0fa5981d9c17c2db3330cb7fcb74fd16e0b554e30fda` |
| `proofs/hands-torch-basket/hands.test.torch-after-v2.close.880x1150.png` | `880x1150` | `731,392` | `84e080e3a33057a6fc80e3fd08a70b724bdef6295951d884151c651ac5d3c431` |
