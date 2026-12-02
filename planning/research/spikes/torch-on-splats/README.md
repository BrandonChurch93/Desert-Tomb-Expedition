# torch-on-splats spike

Question: can a carried light be made to look real on a Gaussian-splat room? Results are in RESULTS.md. Stills are in out/. Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed.

## Files

- page.html: the test page. three.js + Spark 2.4.0. Holds the torch modifier (makeTorchModifier), the meshes, the matching PointLight and the spark-shadow hook.
- torch.mjs: renders every still, writes out/results.json and out/contact_sheet.jpg.
- cost.mjs: test F, plain frames against torch frames on the same camera, writes out/cost.json.
- geo.mjs: reads floor and counter heights from the Marble collider mesh.
- lib.mjs: static file server and headless Chromium launch with software rendering (copied from ../splat-software-render).

## Set-up

```
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
mkdir -p splats
cp ../splat-software-render/splats/kitchen_2m.spz ../splat-software-render/splats/kitchen_500k.spz splats/
curl -L -o splats/kitchen_collider.glb https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_collider.glb
```

If the splat files are not in the sibling folder, run ../splat-software-render/download.sh first.

three is pinned to 0.186.0 because spark-shadow 0.1.0 asks for three below 0.187.0.

## Run

```
node torch.mjs                                            # all stills, kitchen_2m, 1920x1080
FILE=kitchen_500k W=960 H=540 OUT=dev node torch.mjs      # quick draft
ONLY=E2 node torch.mjs                                    # re-render shots whose label starts with E2, keep the rest
node cost.mjs                                             # test F
node geo.mjs                                              # room heights from the collider
```

node_modules/, splats/ and dev/ are git-ignored. Nothing here has been committed.
