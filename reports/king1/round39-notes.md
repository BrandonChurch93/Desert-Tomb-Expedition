# King 1, round 39, notes

Scope: own branch `agent/king1-round34` only. This brief lets me change `src/world/gallery/bay1/loader.ts` and add its test; earlier rounds kept loaders untouched. Main, the hosted build, lighting, model, textures, shared settings: not changed. Nothing baked, no picture opened or sent.

## The regression (MEASURED)

`src/world/gallery/bay1/loaderIdentity.test.ts`, 7 tests, made-up files in memory, no asset read.

- Before the change (`round39-logs/regression_before.log`): 1 failed, 6 passed. The failing one: a sheets file answering at `/assets/gallery/bay1/sheets.json` that states another model's sha256 had its five maps taken and summed.
- After (`round39-logs/regression_after.log`): 7 passed. Typecheck exit 0 (`round39-logs/typecheck_after.log`).

## The check (`round39-logs/loader.diff`, +29 −1)

When a sheets file states `modelSha256`, the loader works out the sha256 of the `king_left1.glb` it loads (one request, once, with Web Crypto) and takes the sheets only if the two are equal. It applies at the bay address and at the architecture address. The commit-text check at the architecture address is kept as it was.

Fails open, STATED: if the file states no digest, if the page has no Web Crypto (not served securely), or if the model request fails, the file is taken as before. The check compares bytes of the model file, not its shape: a re-export of the same shape with other bytes would be refused.

Cost, MEASURED in node: one extra `fetch` of `bay1/king_left1.glb` (2,264,724 bytes on main) whenever a sheets file states a digest. Whether a browser answers it from its cache is UNKNOWN.

## Preserved inputs (MEASURED on main's real files, R38's recorder run on the changed loader)

`round39-logs/loader_decisions_after.json` against `round38-loader/loader_decisions.json`:

| R38 case | taken before | taken now |
|---|---|---|
| 1 primary correct | five bay sheets | same, plus the model request |
| 2 primary 404 | one bay sheet | same |
| 3 primary no answer | one bay sheet | same |
| 4 primary a web page | one bay sheet | same |
| 5 one picture missing | one bay sheet | same, plus the model request |
| 6 primary 404, architecture file made to name e3f9fe8 (digest of another model) | five architecture sheets | refused, one bay sheet |
| 7 architecture-shaped file at the primary address | five architecture sheets | refused, one bay sheet |
| 8 bay-shaped file at the architecture address | refused | same |
| 9 notes file 404 | throws | same |

Cases 6 and 7 differ by design. R38's own harness asserts the unchanged loader, so on this branch it now fails 3 of 10 (`round39-logs/r38_harness_on_changed_loader.log`): the blob check, case 6, case 7. It lies under `reports/`, outside the repo's test list.

Still supported, by the new test: an architecture file naming e3f9fe8 with a matching digest, and one with no digest, are taken.

## What the fallback knows

One sheet, `bay1/fires_left2_king1.png`, for torch left_2 only, and from `fires_left2_king1.json`: range 8.681815147399902, lamp colour [1.0, 0.6, 0.27], fire position [-3.4, -1.0, -77.35]. That notes file states no model digest (`target` is the name `king_left1` only), so the single sheet is not identity-checked; it is loaded before the sheets decision. R38 MEASURED on the hands: it keeps 84% of the far hand's five-torch light and 53% of the near hand's.

## What cannot be restored without new assets

The baked light of the other four torches on King 1 (left_3, left_4, right_2, right_3). It exists only as sheets, and sheets are right only on the model they were baked on. If a wrong-model file sits at the primary address, the five correct sheets are not reachable from anything the loader holds. If the single sheet were also from another model, nothing correct is left; the loader cannot tell.

`kit/04-LOOK.md`: "Each fire the walker lights stays lit and opens up more of the room." In the fallback, four of King 1's five fires add no baked light to him. "Nothing in this world glows by itself except fire": the check adds no light.

## My error in this round

At 13:19 I ran the full `npx vitest run`. It includes `tools/still-fresh.test.mjs`, which built `dist` on disk (383 MB, build record 1:20:27 PM, 45.9 s, from this branch's tree) and opened engine sessions that draw 128×72 stills in memory. That is against "no render", and free disk fell to 577 MB, under the 600 MB reserve, until 13:25. The test timed out at 300 s (`round39-logs/full_suite_summary.log`: 656 of 657 passed). No picture was saved, opened or sent. I removed that `dist` (my own build output); free disk 960 MB. `dist-check` was not run.

## `left_1` (unchanged)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## UNKNOWN

The hosted build; behaviour in a browser (all runs were in node). Rows and unit stay `stand-in`.
