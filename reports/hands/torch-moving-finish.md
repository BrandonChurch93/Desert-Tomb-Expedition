# Moving Left-Hand Torch Grip & Hand Finish Report

- **Code branch:** `origin/agent/hands-torch-finish-v1` (off shared `origin/main` @ `88230b78`, treasury change included)
- **Proofs branch:** `origin/agent/hands-torch-finish-v1-proofs` (new orphan proofs branch; CP2b `04ea3d96`, earlier proofs `210fdb7e`/`a9d9eaae`, and the real installed hand asset are untouched)
- **Preserved constraints:** Closed fingertips preserved with zero mesh capping, replacement, or inflation; no global lighting, exposure, skin brightening, or two-sided material changes; unlit state stays legitimately dark; no `main` writes, paid calls, sound, score, or deployment.

## 1. Isolated, Minimal, Reversible Port off `88230b78`

Each concern is isolated in its own revertible commit:

1. **Commit 1 (`bae43cde`) — Isolated performer-sync visibility fix only (`src/core/engine.ts`):**
   - Runs `syncBlockoutVisuals()` before `applyPerformerFrame()` in `startPerformerClip()` and `stepPerformerClip()` so `syncTools()` never overwrites visibility of a torch mounted in `handsPair.left.toolMount`.
   - Keeps `torchAsset.root.visible = true` while held, and cleanly detaches to `toolsGroup` + re-runs `blockout.syncTools(walkSim.state.tools)` when stowed so stowed tools disappear from the hand and held tools return cleanly.
   - Zero grip pose, mount offset, other tool, lighting, or room changes.
2. **Commit 2 (`49735909`) — Minimal CP2b left-hand torch grip pose & axis-aligned mount helper (`src/hands/loader.ts`, `src/core/engine.ts`, `src/hands/exactTorchContact.ts`, `src/hands/torchMovingGrip.test.ts`):**
   - Ports only the CP2b left-hand torch finger/thumb curl, left-hand offset/splay, `TORCH_CARRIED_MOUNT`, `TORCH_PICKUP_MOUNT`, `applyTorchLeftHandMount`, and `createMpfbHandRig`.
   - Wires `applyTorchLeftHandMount` into the 4 live torch mount sites (`stepSession`, `mountToolsInHands`, `applyPerformerFrame`, `props.brush`) without changing `prybar`, `brush`, other tools, materials, lighting, or rooms.
3. **Commit 3 (`b487eb60` + scalar-uniform test-compat commit) — Isolated local hand shadow/normal terminator remedy (`src/hands/nearLightKnee.ts`, `src/core/engine.ts`):**
   - Strictly gated on `uIsHandRole > 0.5 && uTorchBurning > 0.5 && uTorchFlameActive > 0.5`.
   - Zero effect on non-hand meshes (torch, prybar, rooms, treasury), zero effect when torch is unlit/out/stowed, zero global lighting/exposure/skin-brightening/two-sided changes.

### Live Verification: Motion, Stow/Return, Other Tools, Rooms & Unlit Darkness

Verified against live `Engine` on `agent/hands-torch-finish-v1`:

| Check | Result |
|---|---|
| Live held torch (`act1.pickup-and-light`, `other_hand`) | `inLeftMount: true`, `visible: true`, `0` shaft intersections, `0` thumb self-intersections, `0.59–2.73 mm` clearance |
| Stowed torch (`inventory.torch.location = 'pack'`) | `inLeftMount: false`, **`visible: false`** (disappears from hand), `parent: hands-tools`, left grip returns to `'relaxed'` |
| Re-taken torch (`inventory.torch.location = 'other_hand'`) | `inLeftMount: true`, **`visible: true`** (returns cleanly), `0` intersections, `0.59–2.73 mm` clearance |
| Other tools (`prybar`, `brush`) | Unchanged (`parent: hands-tools`, prybar grip & mount transforms untouched) |
| Rooms & `88230b78` treasury | `treasuryMeshes: 45` intact; `src/world/treasury/treasury.test.ts`, `src/walk/treasury-chest.test.ts`, and `src/world/pillarsTreasury/blenderAssets.test.ts` all pass |
| Unlit burial chamber (`burial-dip-unlit`, `uTorchBurning = 0`) | Legitimately dark: **`meanLuma 1.84`**, **`nearBlackPct 99.11%`** (bit-for-bit unaffected by the local remedy) |
| TypeScript, build & unit suite | `npx tsc --noEmit` PASS, `npm run build` PASS (`dist/` built), **87/87 Vitest files (`595/595` tests) PASS** (including `tools/torch-collar-pixels.test.mjs`, `src/hands/nearLightKnee.test.ts`, `src/hands/torchMovingGrip.test.ts`) |

---

## 2. What We Learned About the Jagged Black Band

Live scene inspection of `hands.test` (`carry.reverse`) ruled out every common guess and proved the exact two-part mechanism:

1. **Zero shadow maps are involved:** `renderer.shadowMap.enabled === false` and `torch_carried_light.castShadow === false`. The bands are not shadow-map acne, not self-shadowing, not open fingertips (already proved 0 boundary edges on all 5 distal bones), and not backfaces.
2. **Part A — Step-cliff terminator from `0.225 m` point light + `nearLightKnee`:**
   - In `hands.test`, `torch_carried_light` sits `0.225 m` above the left hand (`intensity: 16.53`, `decay: 2`), producing `~326` incident irradiance on upward-facing skin (`~150 × max(0, N·L)` after `HANDS_UNDER_BASKET_SHARE = 0.46`).
   - Compressing `150 × (N·L)` through `nearLightKnee` (`x / (1 + x / 0.58)`) turns the smooth cosine shading curve into a vertical step function: at `N·L = +0.02` (1.1° above grazing), brightness already hits `0.486` (**84% of peak**), while at `N·L = 0.00` it drops vertically to **`0.000` (pure black)** because `camp_open_sky` is only `0.06` (`5,400:1` contrast).
   - That also explains why `pickup` (daylight) and `burial-dip-lit` (oil lamp further away + chamber light) showed smooth finger shapes while `carry` had stark black stripes.
3. **Part B — Violent saw-tooth jaggedness from tangent-free normal mapping at the `326×` cliff:**
   - `explorer_hand_skin_left` has `normalScale: (1.35, 1.35)` and `hasTangentAttr: false`, so Three.js perturbs normals with screen-space `dFdx/dFdy` derivatives (`perturbNormal2Arb`).
   - Along the `N·L = 0` horizon where the brightness slope is `~326×`, skin pore/wrinkle perturbations and 2×2 quad `dFdx/dFdy` quantization flip `N·L` back and forth across `0`, sawing the sharp cliff into jagged black teeth.
   - Pre-knee attenuation alone (`Trial C`) also fails because multiplying `150` by `0.28` still leaves `42`, which `localKnee = 0.58` compresses right back to `98.6%` of peak.

---

## 3. Frozen-Frame Local Remedy Trials (`frozen-trials/` on proofs branch)

All trials froze pose, camera, approved materials, and lights identically on `hands.test` (`carry.reverse` and `carry.player`):

| Trial | Local Mechanism | Reverse `meanLuma` | Reverse `nearBlackPct` | Reverse `maxLuma` | Player `meanLuma` | Verdict |
|---|---|---:|---:|---:|---:|---|
| `00.baseline` | Current `88230b78` + CP2b mount | 47.35 | 36.55% | 172.6 | 14.29 | Sharp jagged black bands on fingers & cuff |
| `01.failed-normal-clamp` (Failed) | Crush `normalScale` to `(0.15, 0.15)` only | 47.10 | 36.49% | 172.6 | 14.30 | **FAILED:** strips skin pore detail AND leaves razor-sharp solid black bands intact |
| `02.pre-knee-rolloff` | Grazing normal blend + pre-knee cosine/wrap | 44.89 | 32.50% | 172.6 | 14.21 | Removes jagged teeth, but `localKnee` still flattens `N·L > 0` into a hard edge |
| `03.post-knee-cyl-wrap` (**Best**) | Grazing normal blend (`nonPerturbedNormal` near `geoNdL = 0`) + post-knee cylindrical cosine roll-off + finite-radius (`~8 cm`) flame penumbra (`uIsHandRole && uTorchBurning && uTorchFlameActive`) | **42.43** | **30.47%** | **172.6** | **14.28** | **BEST:** smooth sculpted 3D finger shading, crisp lit pores preserved, lower meanLuma (no brightening), identical peak luma (`172.6`), zero unlit effect |

---

## 4. Matched Moving Silent Clips (`clips/` on `agent/hands-torch-finish-v1-proofs`)

All 4 clips run the exact same 3.0 s live motion sequence (`72` frames @ `24 fps`, `1280×720`, silent H.264): walking stride down the gallery aisle (`1.45 m`) + `engine.applyHandsMotionPose(t)` + mid-clip dip arc + live torch flame animation.

| Clip (`clips/` on proofs branch) | Trial & Scale | Bytes | SHA-256 (prefix) | Contact (`f0/24/48/71`) | Luma (`f0 -> f48 mid-dip`) |
|---|---|---:|---|---|---|
| `moving.best.player-normal.silent.1280x720.mp4` | Best (`b487eb60`), normal player | 1,030,117 | `c60fbcadd99a` | `0` hits (`0.35–2.35 mm`) | `mean 14.42 -> 18.74`, `max 255` |
| `moving.failed.player-normal.silent.1280x720.mp4` | Failed (`normalScale 0.15`), normal player | 1,034,639 | `4283a0bb24ff` | `0` hits (`0.35–2.35 mm`) | `mean 14.69 -> 18.91`, `max 255` |
| `moving.best.reverse-close.silent.1280x720.mp4` | Best (`b487eb60`), close reverse | 978,274 | `3b9b44da9e81` | `0` hits (`0.35–2.35 mm`) | `mean 37.44 -> 43.59`, `nearBlack 30.32% -> 21.91%`, `max 123.2 -> 132` |
| `moving.failed.reverse-close.silent.1280x720.mp4` | Failed (`normalScale 0.15`), close reverse | 998,642 | `98a5902c10d0` | `0` hits (`0.35–2.35 mm`) | `mean 41.30 -> 47.74`, `nearBlack 36.19% -> 25.97%`, `max 122.3 -> 132` |

Key unmarked stills (`still.{best,failed}.{player-normal,reverse-close}.f{0000,0048}.1280x720.png`), `verify.best.burial-unlit.player.1280x720.png`, and `clips-summary.json` are stored alongside the MP4s on `origin/agent/hands-torch-finish-v1-proofs`.
