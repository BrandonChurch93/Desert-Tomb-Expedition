# Do the two foreground statue bases touch the gallery floor?

Yes, at the sampled perimeter of both installed bases and both chipped film trials. The 1 mm contact test passes at all 288 locations. Keep the current placements: the dark line in the left close-up is not evidence that the whole base is above the floor.

## What was measured

The test loads the same first mesh as the gallery architecture loader. It applies the placement from the installed layout, at the precision of the instance matrix. Both shapes have an open underside: a ray from below could hit the top, and a bounding-box minimum could miss a lifted corner. Instead, the test welds coincident positions, checks that the open edges make one closed loop, and casts downward onto the placed **Gallery floor** at each rim vertex and edge midpoint.

| Foreground base | Rim edges | Floor hits / samples | Signed height above floor |
| --- | ---: | ---: | ---: |
| Installed left | 8 | 16 / 16 | −0.0000894 mm |
| Installed right | 8 | 16 / 16 | −0.0000894 mm |
| Chipped trial left | 64 | 128 / 128 | −0.0000894 mm |
| Chipped trial right | 64 | 128 / 128 | −0.0000894 mm |

Negative means below the hit surface. The tiny offset is well within the 1 mm tolerance. The controls reject a 5 mm lift, a 5 mm sink, a single raised rim vertex, no support, and support under only part of the footprint.

## Reproduce

From the shared checkout, run `node_modules/.bin/vitest run src/world/gallery/architecture/plinthContact.test.ts` for the installed bases. To include the unchanged trial geometry without installing it, fetch the work branch and extract only its two meshes into an ignored directory:

```sh
git fetch origin agent/gallery-r51b-near-plinths
rev=515de005651fc99a4fbf6b12cded41a5ab65d565
trial=out/work/plinth-contact-trial
mkdir -p "$trial"
for side in l r; do
  f=plinth_near_${side}.glb
  git show "$rev:public/assets/gallery/architecture/$f" > "$trial/$f"
done
DTE_GALLERY_BASE_TRIAL="$trial" node_modules/.bin/vitest run src/world/gallery/architecture/plinthContact.test.ts
```

The left trial mesh is Git blob `20370e338b808ae2c61c5546dd430c612c2bf88d`; the right is `430ffbe8a7d204346dde7aa5a21bd7f93e4acf13`. The test uses neither the statue geometry nor a substitute ground plane.

## What this does not prove

Physical contact at the sampled rim does not tell us why the rendered edge looks detached. The near-left comparison (Work in Progress 2610) still calls for a visual test: vary only the shading at the foot of the stone, keep the geometry, sand, floor and camera fixed, and compare the result in motion. No trial art or position change was installed for this check.
