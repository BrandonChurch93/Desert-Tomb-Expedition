# Scorpion trial: gallery clearance through the fall

The same animated rig is stepped continuously, not restarted for each phase. The test transforms the actual 34 trial mesh geometries and checks their triangles against the 16 statue and 16 plinth gameplay boxes. Axis-aligned mesh bounds are only a broad-phase filter. The seed is 1922.

With the R23 trial inputs, the nine phases gave no triangle/box intersection: approach 240 ticks; hiss 90; tail lift 90; overhead strike 60; sweep 60; back away 90; return 90; flinch 48; fall 108. That is 876 ticks. The candidate runtime checkpoint is `7075ca03`; no part of the trial artwork or movement is installed by this report.

`tools/scorpion-gallery-clearance.ts` takes the GLB and uses the rig compiled into the probe. For a comparison, use the matching trial rig, equivalent configuration, and the same GLB; passing a trial GLB does not select a different rig. The new `--through-fall` option extends the earlier six-phase probe. No floor, column, torch-bowl, shadow, animation aesthetic or player clearance is certified by this test.
