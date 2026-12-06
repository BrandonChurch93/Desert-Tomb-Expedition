# King 1, round 40, notes

Scope: own branch `agent/king1-round34` only; `src/world/gallery/bay1/loader.ts` and its test `src/world/gallery/bay1/loaderIdentity.test.ts`. Main, the hosted build, model, sheets, settings: not changed. Runs this round: `npm run typecheck` and that one test file, nothing else. No full suite, no still-freshness, no browser, no build, no render, no bake, no cleanup.

## The trace (STATED from three r185's source, MEASURED in the test)

`GLTFLoader.loadAsync(url)` → `GLTFLoader.load` → a `FileLoader` with response type `arraybuffer` → one `fetch` → `response.arrayBuffer()` → `GLTFLoader.parse(data, …)`. `data` is the whole file as it arrived, before any reading. So the sha256 of the bytes handed to the parser is the sha256 of the file, which is what `sheets.json` states as `modelSha256`. Yes: those bytes can identify the five-sheet set.

## The change (`round40-logs/loader_r39_to_r40.diff`; against main `round40-logs/loader_main_to_r40.diff`)

- King 1's model is asked for once, with its own `GLTFLoader`, just before the sheets decision. That loader's `parse` is wrapped: it takes the digest of the bytes it is handed, then parses as before.
- The sheets decision waits for that digest only when a sheets file states one.
- Round 39's second request (`sha256OfUrl`) is removed.
- In the part loop the king uses the load already started; nothing is asked twice.

## The test (MEASURED, node, made-up files in memory)

The real loader and the real GLTFLoader with its own file request run; `fetch` is answered from memory, the model is a real small binary glTF (one triangle). 11 tests.

- Before the change (`round40-logs/regression_before.log`, round 39's loader): 6 failed, 5 passed. Each failure: the model was asked for 2 times where 1 was expected.
- After (`round40-logs/regression_after.log`): 11 passed. Typecheck exit 0 (`round40-logs/typecheck_after.log`).

What the 11 hold:

| case | result |
|---|---|
| matching sheets at the bay address | five bay sheets, summed; model asked once; the parsed model is the served one |
| sheets of another model at the bay address | refused; one bay sheet; the four further pictures never asked; model asked once |
| model request answers 404, or does not answer | the loader throws, as before; model asked once |
| no sheets file anywhere (the first one-light fallback) | one sheet, range from the notes file; model asked once |
| notes file 404 | throws before the model is asked for; one request in all |
| sheets file with no digest | taken, as before |
| no Web Crypto | taken, as before |
| no primary, architecture file for another commit | refused, one sheet |
| no primary, architecture file naming e3f9fe8 (matching digest, or none) | architecture five taken |
| primary 404, no answer, a web page, a missing picture | one sheet |

## Not run, so not known

- Round 38's recorder on main's real files was not run this round (outside the runs this brief allows). That the real 2,264,724-byte model is asked for once is STATED from the code path, MEASURED only on the made-up model.
- A browser: UNKNOWN. The hosted build: UNKNOWN.

## What changed in order (STATED)

The model request now starts before `sheets.json` is asked for (before round 39 it started after the sheets). When a sheets file states a digest, its pictures are asked for only after the model's bytes have arrived. If the model fails and the sheets state a digest, the digest is not told, the sheets are asked for as before, and the loader then throws as before; the caller keeps the code staging.

## What the fallback knows (unchanged from round 39)

One sheet, `bay1/fires_left2_king1.png`, torch left_2 only; from `fires_left2_king1.json` its range 8.681815147399902, lamp colour [1.0, 0.6, 0.27], fire position [-3.4, -1.0, -77.35]. The notes file states no model digest, so that one sheet is not identity-checked. Round 38 MEASURED on the hands: 84% of the far hand's five-torch light, 53% of the near hand's.

## What cannot be restored without new art

The baked light of left_3, left_4, right_2 and right_3 on King 1 when the sheets on hand were baked on another model: it exists only as sheets, and they are right only on the model they were baked on. `kit/04-LOOK.md`: "Each fire the walker lights stays lit and opens up more of the room." In the fallback four of his five fires add no baked light to him. No claim is made about how he looks: with matching sheets the same five maps are taken as before; no picture was made or opened.

## `left_1` (unchanged)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

Rows and unit stay `stand-in`.
