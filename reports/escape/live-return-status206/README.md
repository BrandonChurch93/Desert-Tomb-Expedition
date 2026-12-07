# Status 206: carrying the mask back into the gallery

The movement fix makes the rising sand respond when the player actually advances toward the exit. In a matched simulation it recognized all 414 outward ticks, up from zero, without changing the distance walked. The player did not escape: the gap between the scorpion and the first fallen king is too narrow, and the other two tested approaches also stopped.

## What changed

The live controller resolves horizontal collisions first. It now gives the simulation the resulting change in position for that tick, not the requested direction of the controls. The simulation uses the change to update the exit-direction flag without applying the move or turn a second time. A checkpoint relocation does not count as walking. No obstacle, player width, sand rate, or route transition was changed.

## Three recorded approaches

| Approach | Distance travelled | Outward ticks recognized | Sand rise during outward gallery ticks | Where this attempt ended |
| --- | ---: | ---: | ---: | --- |
| [Same path as Status 205](./same-route.json) | 9.197 m | 414 / 414 | 3.60 cm in 108 ticks | Short of the target; contacted the fallen king. |
| [Turn left earlier](./alternate.json) | 8.170 m | 421 / 421 | 3.83 cm in 115 ticks | Short of the first left target; contacted the scorpion. |
| [Aim through the measured gap](./gap.json) | 9.074 m | 419 / 419 | 3.77 cm in 113 ticks | Stopped moving on tick 1193; contacted both. |

Before the fix, the [Status 205 baseline](../live-return-status205/trace.json) travelled the same 9.197 m, recognized 0 of 414 outward ticks, and gained 14.85 cm of sand during the same 108 outward gallery ticks. Those sand figures are sums over moving, outward gallery ticks, not the final depth or the rise over an entire run.

The [clearance calculation](./clearance.ts) used the two active collision footprints, not a picture. Their nearest surfaces were 0.296892 m apart. The collision resolver independently gave a maximum clear radius of 0.148446 m there. The player is 0.400 m wide: the gap is short by 0.103108 m.

The gap run reached the entry waypoint at (0, −103.20) and the approach waypoint at (−0.04089, −102.69104), then aimed beyond the gap at (−1.56228, −102.19570). It stopped at (−0.629, −102.501), after 421 moving ticks. Neither the far side of the gap nor the waypoint past the fallen king was reached.

## What the evidence does not establish

All three runs finished holding the mask in the main hand, after one escape start and no setbacks. The player was physically in area 7 and the escape tracker named the gallery, but the named route state remained `escape_burial_start`. Test that transition separately. A failed passage between two objects is not proof that the gallery has no way out: next, test a route around the pair before changing either collider.

The [driver](./trace.ts) starts with the burial entrance and inventory staged. From there it uses live movement, interaction, collision, and walking speed (1.3 m/s at 60 ticks/s). It does not establish that the player solved the incoming rooms or defeated the scorpion. The fixture enables escape debris; it does not model later door changes. This is simulation evidence, not desktop footage, a headset run, or a camp-to-exit playthrough.

On the main-source version, 62 tests passed across five suites: live motion (9), simulation (21), session input (11), out-of-reach handling (12), and the treasury chest (9). The targeted TypeScript check also passed. Only the movement fix and tests belong in the main runtime; the burial interaction fixture and the [eighth-king bronze trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/a1df7c914abdc4476716fe3a34e7eab32ca46739) are separate. No deployment was made.

## Reproduce in a separate worktree

Start in a full checkout containing this report, with the project Node toolchain and room for a separate worktree. The two patches apply once, in this order. The tree hashes are for the staged fixture before adding the diagnostic scripts; they are not main-branch commits. The [movement patch](./movement206.patch) is the two runtime-file diff against `ebc274fc7fe2e7f384b9da5fed698536d12c4902`, not the burial copies of those files.

```sh
set -eu
evidence=$(pwd)
D=reports/escape/live-return-status206
scratch=$(mktemp -d)
F="$scratch/tree"
git worktree add --detach "$F" 34f2805865899ceeb62ba966ebf72e6fbb6bc48e
git -C "$F" apply --index "$evidence/reports/burial/desktop-mask-status204/burial-carry.patch"
test "$(git -C "$F" write-tree)" = 39cd9ddebcccb194a728281f8db7e2f82f9056b1
test "$(git hash-object "$D/movement206.patch")" = 9c7deb4eaaf064994049e6ee61e663953f465df8
git -C "$F" apply --index "$evidence/$D/movement206.patch"
test "$(git -C "$F" write-tree)" = 4dbb842589138fce9a4d5ff6a2f58cff36f58245
mkdir -p "$F/$D"
cp "$D/trace.ts" "$D/clearance.ts" "$F/$D/"
(
  cd "$F"
  test -s parts/PARTS.json
  npm ci
  node_modules/.bin/esbuild "$D/trace.ts" --bundle --platform=node --format=esm \
    --loader:.woff2=dataurl | node --input-type=module - gap > "$scratch/gap.json"
  diff -u "$evidence/$D/gap.json" "$scratch/gap.json"
)
```

The fixture's `reports/burial/desktop-mask-status204/walk.ts` comes from the first patch. In a sparse checkout, materialize `parts/PARTS.json` from the fixture tree before bundling. The driver also accepts `same` and `alternate` to select the other paths.
