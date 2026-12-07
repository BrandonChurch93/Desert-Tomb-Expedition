# Carrying the mask back into the Gallery of Kings

The player reached the gallery with the mask in the main hand. The desktop movement code registered none of the 414 simulation ticks on which the player actually moved toward the exit. This is a reproducible defect on the Status 204 burial candidate, not a verified escape, a rendered walk or a repair.

## What the trace shows

The test starts at the burial entrance with the required inventory already supplied. It runs the chamber interactions, including dropping and recovering the mask, then follows the ordinary desktop movement and collision functions at walking speed. The return section starts at tick 771. No later teleport or scripted room completion is used.

| Measurement | Result |
| --- | --- |
| Total distance after recovering the mask | 9.197 m of collision-resolved travel; includes sideways movement |
| Movement toward the exit | 414 ticks increased world Z; the exit-direction flag was true on 0 of them |
| Sand while advancing in the gallery | 0.1485 m of gain across 108 outward-moving ticks; final gallery sand depth 0.2104 m |
| Room and route | By tick 1082, the room tracker said gallery. At the end the named route state still said `escape_burial_start` |
| Mask and setbacks | One escape start, mask in main hand on entry to the gallery and at the stop, no setback |
| End of the chosen path | Tick 1230 at x −0.404, z −102.399. The collision probe touched the first fallen king, short of the requested waypoint |

The counter measures simulation ticks, not footfalls. The coordinate test is valid for this stretch of the outward route. One chosen approach failing does not show that every route around the statue is blocked. This check does not show hand placement on screen, scorpion defeat, the bridge return or arrival at the canyon mouth.

## Where direction is lost

In `src/walk/live-step.ts`, the live input handler moves the player through collision resolution and then calls `sim.stepOneTick()` without a movement argument. In `src/walk/simulation.ts`, that call clears `movingTowardExit` before advancing the sand and other mechanisms. Restoring the walking animation afterward cannot supply the missing direction to that tick.

Next test: pass the direction of the actual, collision-resolved motion to the mechanisms without applying the displacement twice. Compare outward motion against inward motion, standing still and pushing against the fallen king. Test route-state progression separately; this trace does not establish that it has the same cause.

## Reproduce without changing the playable build

Start in the repository containing [the Status 204 burial evidence](../../burial/desktop-mask-status204/README.md). Its cumulative patch applies **once** to base `34f2805865899ceeb62ba966ebf72e6fbb6bc48e` and reproduces tree `39cd9ddebcccb194a728281f8db7e2f82f9056b1` before this diagnostic is copied in. From the repository root, on a machine with the project toolchain and space for a separate worktree:

```sh
set -eu
evidence=$(pwd)
scratch=$(mktemp -d)
git worktree add --detach "$scratch/tree" 34f2805865899ceeb62ba966ebf72e6fbb6bc48e
git -C "$scratch/tree" apply --index "$evidence/reports/burial/desktop-mask-status204/burial-carry.patch"
test "$(git -C "$scratch/tree" write-tree)" = 39cd9ddebcccb194a728281f8db7e2f82f9056b1
dest=reports/escape/live-return-status205
mkdir -p "$scratch/tree/$dest"
cp "$evidence/$dest/trace.ts" "$scratch/tree/$dest/"
(
  set -e
  cd "$scratch/tree"
  npm ci
  node_modules/.bin/esbuild "$dest/trace.ts" --bundle --platform=node --format=esm \
    --loader:.woff2=dataurl --outfile="$scratch/trace.mjs"
  node "$scratch/trace.mjs" > "$scratch/measured.json"
  diff -u "$evidence/$dest/trace.json" "$scratch/measured.json"
)
```

[Trace source](./trace.ts) · [Measured output](./trace.json). The output is from the run with escape debris active, not the unobstructed comparison. No runtime code was installed or deployed for this report.
