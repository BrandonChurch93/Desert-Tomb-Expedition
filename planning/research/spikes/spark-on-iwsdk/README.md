# Spark on IWSDK test

Question: does Spark (`@sparkjsdev/spark` 2.4.0), the Gaussian splat drawing tool used in our splat tests on plain three.js 0.187.0, draw correctly inside an app built on Meta's Immersive Web SDK (`@iwsdk/core` 1.1.0), which ships its own three.js build (`three` as `npm:super-three@0.185.0`)? Metal Cabin ran on that pair and VR Poker pins it.

The answer and the numbers are in RESULTS.md.

Test material only. The room is the World Labs sample kitchen (500,000 splats, `rustic_kitchen_with_natural_light_500k.spz`). Its reuse licence has not been checked. Do not ship it or any picture made from it. The file is not copied here; it is read from `../splat-software-render/splats/`.

## What is in the app

- `index.html`, `src/main.js`: the smallest IWSDK app I could write. `World.create()` with an immersive-vr session on offer and every optional feature off, one Spark `SparkRenderer` added to the world's scene, one `SplatMesh` of the kitchen (turned 180 degrees about X, added with `world.createTransformEntity`), one red `MeshStandardMaterial` box, one ambient and one directional light. Scene, box, lights and camera are the same as `../splat-software-render/page.html`.
- The SDK's own render loop draws every frame. Spark is left on automatic update, as a real app would use it. `window.still()` waits until Spark's sort is clean for three frames in a row, then copies the canvas straight after the SDK's draw.
- `vite.config.js`: plain Vite 8.4.1 with a relative base and `three` de-duplicated, the same shape as the VR Poker repo.
- `shoot.mjs`: builds nothing; serves `dist/`, opens one headless Chromium at a time, and makes the stills and the pixel comparisons. Before each browser it waits up to 60 seconds for any other browser's GPU process on the machine to finish.

## Commands

```
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --onnxruntime-node-install-cuda=skip
npx vite build
node shoot.mjs                 # all four stills, then the comparisons -> out/
node shoot.mjs flat ref        # only some: flat, ref, xrmono, xrstereo
node shoot.mjs flateye xrfull  # two extra stills: flat camera at the emulator's eye; emulator with SDK features on
```

Chromium flags: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-webgl --force-device-scale-factor=1 --force-color-profile=srgb`. Browser: the Playwright Chromium headless shell already on this machine (build 1255).

## The stills

All 960x540, same scene. Files in `out/`, JPEG quality 92, named `Desert and Swamp - Spark On IWSDK Test <short name> - 960x540.jpg`. The PNG beside each is the lossless copy used for the comparisons.

- `IWSDK Flat`: the IWSDK app on a flat screen, before any headset session.
- `Plain Three 187`: the existing harness page (plain three 0.187.0 plus Spark 2.4.0), same camera, same box.
- `IWSDK Emulator One Eye`: the IWSDK app inside an immersive-vr session in the IWER emulator with the Quest 3 profile, one eye, field of view forced to 60 degrees so it lines up with the flat still.
- `IWSDK Emulator Both Eyes`: the same with the Quest 3 profile as shipped, both eyes side by side.
- `IWSDK Flat At Emulator Eye`: the flat app again with its camera put at the emulator's eye position and projection, so the one-eye still has a fair partner to compare against. Run `xrmono` first; it records the eye.
- `IWSDK Emulator Features On`: the one-eye emulator shot with the SDK's movement, grabbing and physics switched on, the walker standing on an invisible floor mesh 3 m down with the scene moved down to match. Make it with `node shoot.mjs xrfullprobe`. Plain `xrfull` has no time limit worth the name; prefer the probe.

## Packages (all free, public npm)

See the table in RESULTS.md for versions and licences as installed.

## Not in this test

- A real Quest. The emulator is not a headset.
- Frame rate. Everything here is software drawing on a shared 4-core machine.
- Grabbing, physics, movement, hands in use. They are switched off in the main stills to keep the test small. One extra shot switches the systems on but nothing is grabbed or moved.
- Multiview drawing, which the SDK asks for on a real Quest. The emulator does not use that path.
