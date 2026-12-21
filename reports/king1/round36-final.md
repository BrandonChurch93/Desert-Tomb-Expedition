Round 36 final, King 1, clock read 12:56 MT

Read-only, by code; nothing changed. Read from git: blob 9acc3a6a and `origin/main`'s five sheets. Answer: partly.

Reliable, MEASURED:
- The sheets lie on this model's second UV: every lit texel is within 13 texels of a covered one.
- 770 (far) and 774 (near) texels each belong to one point of one hand; no other surface shares them.
- Their light, mean, sheets left_2, left_3, left_4, right_2, right_3: far 0.337, 0.038, 0.0025, 0.019, 0.0039; near 0.021, 0.0023, 0.0001, 0.014, 0.0021. Far, left_2: upward 0.17, toward the torch 0.79, away 0.03.
- On the far hand, left sheets follow left torches and right follow right.

Mine, not the model's: nothing names a hand (one mesh, six unnamed primitives; the hands are skin of primitive 0, no piece or island of their own). The sets are my pipeline's, matched by exact second UV; the wrist edge is my convention.

UNKNOWN without a bake; I stopped there:
- 57% of each hand's surface: its triangles hold no texel centre.
- Whether texels holding none (24% far, 52% near; over 90% shut in) are true shadow.
- Denoiser and margin mixing.

Correction: round 35's "installed" model was my branch's, not main's; its vertex-read source figures are replaced by these.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

Details: `reports/king1/round36-details.md`, sha256 738ede47be0a3250e25ff8258761ff4f67bb834636ebd7e902ce44abb27aa55b.
