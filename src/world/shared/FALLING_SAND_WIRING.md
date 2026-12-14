# Shared Falling-Sand Map Set — How to Wire

Assets rendered in Blender 4.5.17 LTS (Cycles CPU, transparent film) by the committed script:
`pipeline/blender/shared/build_falling_sand_maps.py`

Files under `public/assets/shared/falling_sand/` (total <= 200,000 B):
- `curtain_rgba.png` (160x320, sRGB RGBA, wrapS = ClampToEdge, wrapT = Repeat): pouring sand veil + motion-blurred 3D sand grains, vertically seamless.
- `grains_rgba.png` (160x160, sRGB RGBA, wrapS = Repeat, wrapT = Repeat): seamlessly tileable 3D faceted falling sand grains for sparkle / particle overlays.
- `plume_rgba.png` (128x128, sRGB RGBA, wrapS = ClampToEdge, wrapT = ClampToEdge): 3D Principled Volume sunlit sand-dust plume with soft radial falloff.
- `manifest.json`: file list, dimensions, byte sizes, SHA-256 hashes, script path.

## Wiring (Gallery Hall, Tomb Front, Key Room, Escape)

1. Import `acquireSharedFallingSandMaps` from `../shared/fallingSandMaps`.
2. Inside your unit's browser ready promise (the promise awaited by `blockout.ts` before `window.__DTE__.ready` resolves — do NOT fire-and-forget `TextureLoader.load()`):

```ts
const sandMaps = await acquireSharedFallingSandMaps();
if (sandMaps && !disposed) {
  sandMaps.curtain.repeat.set(1, 2); // adjust V tiling to ribbon height
  sandCurtainMaterial.map = sandMaps.curtain;
  sandCurtainMaterial.needsUpdate = true;
  sandCurtainMesh.userData.standin = false;
  sandCurtainMesh.userData.isStandIn = false;
}
```

3. Scroll the active texture in `update(t)`:

```ts
if (sandCurtainMaterial.map) {
  sandCurtainMaterial.map.offset.y = (t * 0.95) % 1;
}
```

4. Call `sandMaps?.dispose()` inside your unit's `dispose()` (disposes your cloned texture handles without touching the shared cache).
