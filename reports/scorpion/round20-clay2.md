Round 20 Clay 2 checkpoint (after Note 1 into Round 20) — continuing directly to surface bake, rig sync, gates, and fit/test/side stills without waiting.

Changes from Clay 1 addressing all five Note 1 points:
1. Tail's build: replaced the fat balloon segments with a slender chain of five 8-keeled angular segments (`TAIL_LENGTHS=[0.80,0.84,0.86,0.82,0.76,0.56]`, `TAIL_RADII=[0.185,0.172,0.160,0.148,0.136,0.25]`, ~1/3 as thick and >2.3x longer than thick), rising steeply behind the body as an open hook (`tail_arch_top_y=4.265 m`, `tailTopV=0.105`) with clear air between the stem and hanging teardrop bulb, and a short stout curved sting pointing down toward the head (`telson_tip=(-0.013, 2.942, -0.289)`).
2. Legs: lowered hips and built long jointed legs (`FEMUR_LENGTH_M=1.80`, `TIBIA_LENGTH_M=2.50`) that rise steeply from the low body to high armored knees (`knee_max_y=2.290 m`, `+0.289 m` above back) and run down and far outward (`feet_spread_x=8.321 m`, `2.48x` body width) behind the arms, fanning all four pairs wide left and right (`L0 51.7%`, `L1 19.8%`, `L2 6.5%`, `L3 3.1%`).
3. Body: lowered `HIP_HEIGHT_M` from `0.94 m` to `0.44 m` (`BODY_PITCH_RAD=0.06`) so the broad domed carapace sits low at the middle of the frame (`body_y=[0.160, 2.001] m`, `body_width=3.360 m`, wider than tall, belly `0.16 m` off the floor) with head shield and eye cluster reading cleanly between the arms.
4. Arms: lowered pedipalp arms to body height (`shoulderLift=s*0.08`) running nearly level outward with a single horizontal forward bend (`elbowYaw=-s*0.95`) so the elbows no longer rise above the claws or hide the body.
5. Fingers: shortened both upper fixed and lower movable pincer fingers to ~half the palm's length (`palm=460x330 px`, `upper_finger=185 px`, `lower_jaw=267 px`), stout and curved, open toward the eye, held clear above the front 0.70 m plinth tops (`Plinth, left/right 7: inside_verts=0`, clearance `+0.044..+0.052 m`) and matching S09's horizontal frame extent (`clawLeftU=0.0809` vs `0.0808`, `clawRightU=0.9186` vs `0.9192`).

Budgets: `unique_tris=12,416`, `instanced_tris=18,576` (`< 25,000`). Rows remain `stand-in`.

Attached unmarked `2720x1530` copies from `out/work/scorpion_r20/attach/`:
- `scorpion_r20_clay2_fit.png` (`sha256: 88c730df42426f9e2e3e50e2fcea1da3aae195d9acc5c814c37766e092984081`)
- `scorpion_r20_clay2_beside_s09.png` (`sha256: 788260298836b5856b234f644ba83576008ab37a5d5c428143d6f5103dd8afdd`)
