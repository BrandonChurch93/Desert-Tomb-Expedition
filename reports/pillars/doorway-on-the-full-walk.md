# Pillar doorway on the full walk

The programmed walk clears the opened doorway on the way in and on the escape. The approach clip shows the gold leaves retract into their stone pockets. It does not show the camera crossing the threshold. This check changes no art, collision, lighting, or camera in the experience.

## What was measured

The production walk, including the treasury detour, ran at 60 ticks per second with showcase seed 1922. At the middle of the opening (`z = -53 m`), the following samples were recorded:

| Trip | Tick at the threshold | Door travel | Escape active |
| --- | ---: | ---: | --- |
| Inward | 13,536 | 1 (fully open) | No |
| Return | 22,428 | 1 (fully open) | Yes |

The walk ended at the canyon mouth after 24,532 ticks. To make sure those positions do not merely pass through scenery, the regression in `src/scenes/blockout.test.ts` synchronizes the production scene on each sampled tick within 0.6 m of the threshold. It tests a 0.4 m wide, 1.65 m high walker against both drawn leaf bounds and the active collision world. A shut-door control intersects a drawn leaf and hits a leaf collider. The test requires one crossing in each direction and the completed route; a successful playback alone is not enough.

```sh
npx --no-install vitest run src/scenes/blockout.test.ts -t 'both recorded crossings' --maxWorkers=1
```

## What the camera shows

Work in Progress 2400 runs for 4.5 seconds: 18 frames at 4 fps, 1280 × 720, with no audio stream. It moves from `z = -31.5` to `-47.2`, then cycles the door. Work in Progress 2372–2374 show the closed, half-open, and open positions from the same side. At full travel, the two bowls light the jambs and the next room is visible through the dark opening. Work in Progress 2379 is a separate reverse view, not continuity with the clip. Neither is a headset or frame-rate measurement.

The compared world versions are `bc11f3d0` (installed doorway) and `30b4333f` (before). In two fixed poses the reported draw counts go from 86 to 83 at walking height and from 319 to 320 at the open door. They describe the work submitted for those views, not how smoothly they play. The comparison files are on `agent/pillars-r8-proof` at `4559ef629348bc86ecb2c0252f54580a8e682af1`, under `r8/integration/`.

The next visual check is an uninterrupted crossing with the adjoining room loaded in both directions. The fire-channel and column trials are separate from this check; neither was installed here.
