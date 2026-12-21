King 1, round 40, final — 13:31 MT (read)

Changed, my branch only: `src/world/gallery/bay1/loader.ts` (+23 −10 on round 39) and its test.

- Trace, STATED from three's source: `GLTFLoader.loadAsync` makes one request and hands `parse` the whole file; its sha256 is what `sheets.json` states. Feasible.
- Change: his model is asked for once, before the sheets decision; his loader's `parse` is wrapped to digest the bytes it is handed. Round 39's second request is removed.
- MEASURED, node, made-up files, real GLTFLoader: before, 6 of 11 failed (model asked twice); now 11 of 11. Typecheck exit 0.
- Held: matching sheets, five taken; another model's, refused, one sheet; model 404 or no answer, loader throws as before; no sheets file, one-light fallback. One model request in each.
- STATED: with a digest stated, sheet pictures now wait for the model's bytes. No digest, or no Web Crypto: taken as before.
- Only typecheck and `loaderIdentity.test.ts` were run; one request for the real model is STATED, not measured.
- Not restorable without new art: baked light of left_3, left_4, right_2, right_3 on a model they were not baked on. 04-LOOK "Each fire the walker lights stays lit": the fallback knows left_2 only.
- No claim about appearance; nothing drawn or opened.
- `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
- UNKNOWN: browser, hosted build. Rows stay stand-in.

Details: `reports/king1/round40-details.md`, sha256 1d9578d70c3f998373c6834602b683aa704a41eda78308e14e7cbe84b6605b3c.
