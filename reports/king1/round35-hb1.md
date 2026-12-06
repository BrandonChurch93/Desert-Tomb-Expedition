Round 35 checkpoint 1, King 1, clock read 12:22 MT

By code only: no render, bake, sheet or installation; R25 and rows unchanged. Light: the five installed sheets summed, linear.

Installed far fist traced, near fist as control:
- Surface, MEASURED: both fists' up-tilted points stand alike to torch left_2's flame lights (plain direct term 0.038 far, 0.039 near). No difference.
- Second UV, MEASURED: each fist is one chart laid by direction from its middle, 12 x 18 texels. Alike.
- Texel, MEASURED: the first difference. The far cell's upward rows hold 0.31 to 0.81, the near cell's 1.0 to 2.46. Run again, the recipe gives these texels (98% within 2%).
- Light term, MEASURED from `paint_king1.py`: the fists were never baked. Each texel takes the OLD hand's baked light by facing, times 2.6, times round 20's floor factor: 1.31 far, 18.3 near (left_2). The old far hand held 0.33 (upward points 0.24, torch-side 0.65); the old near hand 0.03. Upward points without the factor: 0.56 far, 0.11 near; with it 0.77, 1.72.

So far: the far fist's weak upward light is the old far hand's baked light; the near fist's bright upward light is my floor factor on a near-black source.

NO EVIDENCE: what a bake of the present fists would hold.

Next: the two views, the old hands on the baked mesh, the one discriminating test.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
