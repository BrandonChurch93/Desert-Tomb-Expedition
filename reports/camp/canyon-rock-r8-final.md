# final

Canyon R8: rock 6's clipped corner as one collider with a convex outline. Over ~250 words (about 700). Unit state: **staging in code**, not wired. Rows stay `stand-in`; nothing promoted.

## Answer

MEASURED: yes. One logical collider per layout solid is kept (264 colliders = 264 solids, same ids, same order). Only `Loose rock 6 at the canyon mouth` carries an outline; its centre (−0.9, −0.9, 11.2) and size (1.0, 0.6, 0.8) are unchanged. Outline, convex, 5 corners (x, z): (−1.4, 10.8), (−0.4, 10.8), (−0.4, 11.26), (−0.74, 11.6), (−1.4, 11.6); the box less a 0.34 m corner. `blockout.test.ts` is untouched and holds.

## Comparison (all MEASURED)

Ordinary live step, body radius 0.2 m, W held straight, 211 starts 1 cm apart (x −1.05..1.05), in and out, walking and running = 844 sweeps.

| Case | Installed box | With outline |
|---|---|---|
| Nearest left inward stop | start −0.40 at (−0.400, 11.800), 0.186 m of air to drawn rock | start −0.85 at (−0.850, 11.920) on rock 8, 0.061 m of air; starts −0.84..−0.40 now pass |
| Right control, inward | stop at start 0.65, (0.650, 11.200), air 0.044 m | identical, 0.0 m apart |
| Middle control, inward | passes, no sideways push | identical |
| Outward approach | 104 of 211 pass; nearest stops −0.40 at (−0.400, 10.600) and 0.65 at (0.650, 10.400) | identical (≤ 5.3e-15 m) |
| Existing penetration into drawn rock | deepest −0.0462 m at (−0.200, 11.058); 171 standing places under zero | the same, no deeper |
| Sweeps passing | 416 of 844 | 506 of 844 |

- Places opened 934, least air there 0.0055 m; closed 0; reach from the middle grows by those 934 alone, lost 0.
- With the whole box as outline the outline answers as the box (≤ 5.3e-15 m on sweeps, ≤ 3.4e-14 m on pushes).
- Against R7's three boxes: same passes and stops on all 844 sweeps, ends ≤ 5.6e-17 m apart.

## Where changes would be needed

Geometry only, in my path (committed): `src/world/camp/rockFootprint.ts`, `rockFootprintHelper.ts`, `rockFootprint.test.ts`.

To install (offered as an unapplied patch, `reports/camp/canyon-rock-r8-outline-in-resolver.patch`, 3255 bytes; applied only to run gates, then reverted):

- `src/scenes/colliders.ts`: an optional `footprint` on `BoxCollider`; one 10-line branch in `resolveHorizontalCollision`.
- `src/scenes/blockout.ts`: one line to set the outline; one line so the `colliders` view draws it.

MEASURED, no change needed in: `src/walk/live-step.ts` (walker and drop check both go through the resolver), `engine.ts`, `blockout.test.ts`, `world/layout.json`.

STATED: the outline lives in code keyed by the rock's name, so `blockout.ts`'s header claim that every dimension matches `world/layout.json` would no longer be wholly true for this rock's contact. Putting it in the layout instead needs a new solid field, `tools/world.mjs` and the layout sha256 pinned in `config/showcase.json`; outside this round.

## Reference and look guide

- Approved canyon reference (SR2 02 Tomb Front), viewed unmarked: it shows irregular angular boulders left and right of a clear sand lane; no box-cornered rock.
- `kit/04-LOOK.md` has no line on loose rocks' edges; line 106 says the `colliders` view shows the shapes that stop the walker, which is why the patch draws the outline there.

## Gates

| Gate | Exit | Reading |
|---|---|---|
| `npx vitest run src/world/camp/rockFootprint.test.ts` | 0 | 10 tests |
| `npx vitest run src`, clean tree | 0 | 79 files, 538 tests |
| `npx tsc --noEmit`, clean tree | 0 | |
| `npx vitest run src`, patch applied | 0 | 79 files, 537 tests (before the tenth test was added) |
| `npx tsc --noEmit`, patch applied | 0 | |
| `git apply --check` of the patch | 0 | |

## Kept fixed

Layout, visuals, settings, audio, main, `kit/*`, `config/*`, `src/scenes/*`, `src/walk/*` unchanged in the tree. No render, no build, no clone. No picture marked.

## Not reached

- Whole `npx vitest run`, `npm run build`, `npm run world`: not run (disk; brief).
- No render and no browser run of the outline; the walk is measured in code only.
- The patched resolver was not re-run with the tenth test.
- Only this one rock was examined; UNKNOWN whether other rocks have empty box corners that stop the walker.

## What went worse, plainly

- The box-equivalence check needed two exclusions: 81 places exactly a radius away (touched or not, moved by neither) and 181 places with the body's middle inside the rock equally deep under two sides, where box and outline pick different sides. STATED unreachable; not proved beyond the reach test.
- The outline changes one rule besides walking: a thing let go with the hand 0.05 m inside the cut corner counts as "in a solid" today and as free air with the outline.
- Left stop air falls from 0.186 m to 0.061 m, but the body now stands 0.0055 m from drawn rock at the closest opened place.
- Three-box comparison differs by one tick in length on some sweeps.

## Evidence

Proof branch `agent/front-quality-r1-proof` at `784ad598cd30b5db28ccac46ce0cc804de9a9b79`, under `proof/canyon_r8/`:

| Path | Bytes | sha256 |
|---|---|---|
| `logs/vitest_rockFootprint.txt` | 4644 | `80f9816b6939b6f01bf32d8ab1eb2d4d51e4cfb8f9eec1d96b515b447601dbaa` |
| `logs/vitest_src_clean.txt` | 41135 | `88fa5d38b350ed5dbda3a68df47bac0f1c7e853ea99893ffed4aa5b7e6520150` |
| `logs/vitest_src_wired.txt` | 40985 | `ab38cc569ce8de874728e1d31f1f5c70cfe87dbc0f84dbfaa9f4b28e5f69f990` |
| `measures/wired_digest.txt` | 532 | `1d00aead727a0275c7eb012dd82b127751bf7581a42231e064265f824b5c35b5` |
| `patch/outline-in-resolver.patch` | 3255 | `949397c09c6096921c685c8819cb2fcb10b25bb21a457c575f69d86c84a58818` |
| `records/brief-canyon_r8-01.md` | 1567 | `716fff3f6ac9a165a19ced4936c244d1a14fbc6fd6a066e2dd7e5543e39905dc` |

Manifest: 824 bytes, sha256 `752279c06c57a6569f2c4f067fa4eb8300d9e88c07142bbb2b6c2e0fdabb4eee`.
