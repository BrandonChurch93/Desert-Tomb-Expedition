# King 1, round 38: could a fallback sheet carry the close-up darkness?

Read-only. The real loader was run in node with recorders in place of its network calls. No picture was decoded or opened, nothing rendered or baked, no round 36 sample taken again, no round 37 hand list made again, no loader, model, asset or setting changed.

## What was run

- The loader: `src/world/gallery/bay1/loader.ts`, git blob 02156b1db478…, the same on `origin/main` (a1b436a3) and on my branch. It is imported by the test, not copied. MEASURED: the test checks the blob it runs is the tree's.
- The files it was given: those of `origin/main` at a1b436a35f793bcec802e45eb71f2e1cb3a56ad8, read with `git show`.
- Replaced, and only these: `fetch`, `THREE.TextureLoader.load`, `GLTFLoader.loadAsync`. Each notes the address asked and answers with the tree's bytes, or with the failure a case asks for. A texture is an empty object that carries its address and the sha256 of the bytes. The model's bytes are parsed by the real GLTFLoader.
- What was taken is read from what the loader hands to the renderer: the light uniforms of King 1's material, and the layers of the sum it draws, seen by a stand-in renderer that only notes what it is given. All sixteen torches were set lit at time 0 first.
- Run: `npx vitest run --config reports/king1/round38-loader/vitest.r38.config.ts` from the repo root. `R38_REF=<ref>` picks another tree, `R38_OUT=<file>` writes the record. Ten checks; a second run gave the same record byte for byte.

## The two papers

The loader asks for `sheets.json` at two addresses, in this order.

1. `/assets/gallery/bay1/sheets.json`. On main: `model` "public/assets/gallery/bay1/king_left1.glb", `modelSha256` cf3fb0c0…effd, five sheets, ranges 8.68, 0.42, 0.033, 0.21, 0.081.
2. `/assets/gallery/architecture/king1/sheets.json`, only if the first gave nothing. On main: `model` "… at 9dd1e3a", `modelVertices` 34566, `modelSha256` 875b58af…c28e, `uv2Sha256`, five sheets, ranges 8.40, 1.03, 1.14, 2.40, 1.78.

STATED from the source, and MEASURED in the run: at the first address the paper is taken whatever its `model` says. At the second it is taken only if its `model` text holds "e3f9fe8". Neither `modelSha256` nor `uv2Sha256` is ever read.

MEASURED: the model at commit e3f9fe8 has sha256 3c6642b0412419eb3c789eac0f6db2d913242ce44ee198e2f5aaad722c01e181. It is not the model on main either.

## Asked versus taken, MEASURED (main's files)

| Case | Architecture paper asked | Architecture pictures asked | Taken | Paper's model digest against the model loaded |
|---|---|---|---|---|
| 1. Primary answers correctly | no | 0 | bay1's five sheets, summed | equal (cf3fb0c0) |
| 2. Primary `sheets.json` answers 404 | yes, refused | 0 | one sheet, `bay1/fires_left2_king1.png` | its notes hold no digest |
| 3. Primary `sheets.json` gets no answer | yes, refused | 0 | the same one sheet | no digest |
| 4. Primary `sheets.json` answers 200 with a web page (made-up body) | yes, refused | 0 | the same one sheet | no digest |
| 5. Primary paper fine, `fires_left3_king1.png` answers 404 | yes, refused | 0 | the same one sheet | no digest |
| 6. Primary 404 and a made-up architecture paper naming e3f9fe8 | yes, taken | 5 | the architecture folder's five sheets | different (875b58af against cf3fb0c0) |
| 7. Architecture-shaped paper at the primary address | no | 0 | bay1's five pictures, with the architecture paper's ranges | different, and not checked |
| 8. Bay-shaped paper at the architecture address, primary 404 | yes, refused | 0 | the same one sheet | the refused paper's digest was the model's |
| 9. `bay1/fires_left2_king1.json` answers 404 | no | 0 | nothing: the loader throws | none |

In every case that returned, the model asked for was `bay1/king_left1.glb`, sha256 cf3fb0c0…effd, six meshes (28,577 vertices in the first), one material on all six, and the round 37 lists addressed the same second UV in the loaded geometry (the digest of those vertices' second UV equals the proof file's, both hands).

The one sheet of the fallback is the same file as the first of the five: sha256 39b02819…, range 8.681815147399902. The other four torches' sheets are not loaded, and only torch 0 then changes King 1's light.

In case 9 the caller, STATED from `src/world/gallery/index.ts` (not run): the load is caught and the bay's code staging stays.

On my branch's tree (`R38_REF=HEAD`): the same decisions, with that tree's own model (314eb5e4) and sheets; its paper's digest equals its model. One check fails there by design: the round 37 lists are for main's model.

## What each fallback would do to the hands

One bay sheet (cases 2 to 5, 8). From round 36's record, not sampled again (`reports/king1/round36-logs/r36_fist.json`, mean light on the one-to-one texels):

| | left_2 alone | all five | share kept |
|---|---|---|---|
| Far hand | 0.3372 | 0.4001 | 84% |
| Near hand | 0.0212 | 0.0401 | 53% |

So with all five torches lit this fallback would cost the far hand a sixth of its light and the near hand about half. With only torch left_2 lit it costs nothing. Round 36's dark shares are in the intended sheets themselves: with all five summed, 24% of the far hand's texels and 52% of the near hand's hold no light.

The architecture sheets (case 6 only, a made-up paper). MEASURED by geometry alone (`arch_uv38.py`): those sheets were baked on the model at 9dd1e3a (sha256 875b58af…, 34,566 vertices, 44,740 triangles). Of the round 37 hand vertices, read at their own second UV on that model's layout:

| | inside one of its UV triangles | more than 2 texels from any | more than 6 texels from any |
|---|---|---|---|
| Far hand (2,906) | 0.9% | 89.0% | 62.3% |
| Near hand (2,921) | 4.9% | 85.7% | 55.6% |

The few that fall inside land on another part of the body: median 0.59 m (far) and 0.97 m (near) from the hand. STATED by the architecture folder's own `model.json`: every baked texel of its sheets lies within 2 texels of a triangle. Taken together: those sheets would leave most of both hands with no light at all. A vertex just beyond 2 texels can still touch a baked texel through the filter; beyond 6 it cannot, and that is still 62% and 56%. UNKNOWN: the exact values, since no picture was read.

## Reading

- On main's files the architecture sheets cannot reach King 1: in every failure tried, the loader refused them. MEASURED.
- The fallback that can happen is the single bay sheet. It can only dim the hands (far by a sixth, near by half, with all five lit); it cannot make the dark that round 36 found, which is in the five intended sheets.
- A sign to look for in a running build, MEASURED here: the address `/assets/gallery/architecture/king1/sheets.json` is asked for only when the primary gave nothing. If it never appears among the requests, the five bay sheets were taken.
- UNKNOWN: what a hosted or built copy serves. There is no `dist` folder here, and I checked no live file.
- Also seen in the run, not a fallback: the five sheets are summed into a 512 by 512 target, while the paper gives the sheets as 1024 by 1024. The single sheet is read at its own size. UNKNOWN what the halving does to the hands' texels; it would need a picture read.

## Text constraints kept in view

- `kit/04-LOOK.md`: "Each fire the walker lights stays lit and opens up more of the room"; every fire starts unlit; "Nothing in this world glows by itself except fire: not the gold"; "Shadows stay deep without crushing". A single-sheet fallback would stop four of the five fires from adding to King 1. Nothing here lifts or brightens him.
- Figure sheet: I took `kit/sheets/gallery.md` (key `T-D`, "Kings 1 to 4") as text only. If another sheet was meant: UNKNOWN. No picture was opened.
