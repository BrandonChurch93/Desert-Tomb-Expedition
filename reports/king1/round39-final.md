King 1, round 39, final — 13:26 MT (read)

Changed, my branch only, by this brief: `src/world/gallery/bay1/loader.ts` (+29 −1) and its test.

- MEASURED: regression (another model's sheets file at the bay address) failed, 1 of 7; now 7 of 7. Typecheck exit 0.
- Check: a sheets file stating `modelSha256` is taken only if it equals the loaded `king_left1.glb`'s sha256. Both addresses.
- Preserved, MEASURED on main's files: correct primary takes five bay sheets; 404, no answer, web page, missing picture give one. Cost: one more model request. R38 cases 6, 7 now refused, by design.
- Limits, STATED: no digest stated, or no Web Crypto: taken as before.
- Fallback knows: one sheet, torch left_2 only; range 8.68, lamp colour, fire position. No digest, so unchecked. R38: 84% far hand, 53% near.
- Not restorable without new assets: baked light of left_3, left_4, right_2, right_3 on the loaded model. 04-LOOK "Each fire the walker lights stays lit": in fallback four add nothing to him.
- My error: the full suite (656 of 657) ran the still-freshness test. It built `dist` (free fell to 577 MB, under reserve) and drew engine stills in memory, against "no render"; timed out. Nothing saved or opened; `dist` removed, 960 MB free.
- `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
- UNKNOWN: hosted build; browser. Rows stay stand-in.

Details: `reports/king1/round39-details.md`, sha256 2e557a98bd1c0cf73efd520d1eba9ede23085afcd99d6467cbd2b75c894df3d3.
