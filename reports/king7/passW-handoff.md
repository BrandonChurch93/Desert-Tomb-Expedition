# King 7, pass W: preservation and gold-proof handoff (in work; rows stay `stand-in`)

Brief 22:17 MST, Dec 5 2026; limit 00:17 MST. Decision of the lead: see V21 in gold before the lids are deformed further.
Marks: MEASURED = read by code in this pass; STATED = from the code, a config or an earlier pass, not measured again; UNKNOWN.
Nothing here was rendered, baked or finished on this disk. No new sculpt. Nothing deleted, moved or cleaned.

## 1. Proof ref of the clay (MEASURED 22:20)

- Annotated tag `proof/king7-passV-clay-V21` on origin: tag object `2b14f6032fa962b37e84f657274e2b38b723cc20`, commit `16d2e056d7be9e4004ae2e31097231a4bfb63599` (no parent; holds no asset, no scene, no source).
- It holds the three clay pictures mailed with the pass V final (`sent/`), the single clay views they were laid from
  (U18, V21, V22: front G, three-quarter q, profile p), T-E's crop used beside them, three env lines, and `MANIFEST.txt` with the
  full sha256, byte length and pixel size of each and the file it was read from.
- Checked after the push: 17 blobs read back from the tag, sha256 and bytes equal to the files in place: 17 of 17.
- The three sent pictures (full sha256 | bytes):
  - `1366e0df0c57be13803b34d5640fd91f46df36799dfb1a363dbc5a5e7cca3740` | 2 564 003 | U18 above, V21 below, T-E's crop left, 2720x1530
  - `f30bc7ef74ce859ec92f41c661aebd2f4c8c85c962e6da9a6b383a54f7f8cbf8` | 1 635 457 | T-E's crop beside V21, 2720x1530
  - `1962350ab7acc4156c64996a53ea29e2a7bd4952c602f2c97ef7aa5c69809153` | 973 274 | enlarged eyes and ear, U18 / V21 / V22, 1900x785
- The tag is not moved; a later proof gets a new name. Made by `rule16/passW/mkproof.sh` (git hash-object copies the bytes into
  the object store; the pictures themselves were not touched). True bytes added to the object store: 15 298 605 (13 PNG) plus text.

## 2. Verified originals in place (MEASURED)

- T-E, the approved key: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, sha256
  `49a22bd6f613c3037e2b2cd3045fbdf3f38d84245b550260a5883b027fced41f` = `keys["T-E"].sha256` of `config/showcase.json`.
  The picture beside the clays (`out/work/king7_goon/te_k7.png`, `94a0e2a654671a1b917bd58d3d2e287f0484cd1395192c8f5fc283d420caa2f2`)
  is a crop of it made in an earlier pass, not the key itself.
- U22 films of pass U (originals, written by the still tool, in place under `out/work/king7_L/`):
  - front `93849b6fd3a22668622285aa92aaac7b1496b267ada417a2aaaabf224c14ebbb` (6 036 155 bytes)
  - look `3a6a134a6b746cb3e6d7de9d0ef8c0e76f787a41d15bf6631da2d373c9e80c2c` (5 750 858 bytes)
  - close `d7332dd7eea6264dc9656038cdc5207bb0a9d195558bc9e9b537f265fdd7d82a` (6 123 347 bytes)
- U18's built scene: `out/work/king7_U/king7_U18.blend`, sha256 `ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`,
  6 467 752 bytes, last written Dec 5 21:05:24 MST (file time; pass U). The hash was first written down at 21:20 in pass V
  (it is in `passV-recipe.md` since commit `1349de53`); pass U did not log it when the scene was built, so that the file is
  byte for byte what pass U built rests on its file time and on nothing having opened it for writing since (STATED).
- The nine asset files in the working tree: equal to asset commit `388df58a` (`git diff --quiet`).

## 3. Room on this disk and what a gold proof needs (MEASURED unless marked)

This disk (`/`, ext4, 26 412 470 272 bytes): free 462 974 976 bytes at 22:23. The gate refuses a job under 400 MB.

| what | bytes | note |
|---|---|---|
| transfer copies made in this pass (scene, env lines, scripts) | 6 495 848 + a few KB of text | measured before copying |
| the same as one gzip file for the mail | about 1 500 000 | the scene gzips to 1 484 043 |
| a bake of one head, work folder as U22's stands (`king7_shape.blend` 28 459 677, `king7_baked.blend` 28 972 153, start scene 6 467 752, logs) | 66 311 866 | |
| Blender's `.blend1` backups when the bake saves over files that exist | up to about 64 000 000 more | none in a fresh folder |
| raw maps of the bake | 9 550 287 | |
| the nine files, rewritten in place | 22 630 565 | plus two kept copies (U22's, V21's): 45 261 130 |
| `dist` of one build | 397 810 862 | removed and built again before each still |
| six films 2720x1530 and their kept copies | about 72 000 000 | 5.75 to 6.12 MB each (U22's three) |
| **the proof's own new bytes, worst case** | **about 680 000 000** | sum of the rows above without the first two |
| the still tool's own check, `work.freeDiskGb` | 10 GB asked free | `config/showcase.json`; under it the tool prints SHORT |

A fresh worker also holds: the working tree 1 283 575 498 bytes (without `.git`, `node_modules`, `out`, `.tools`, `dist`),
`node_modules` 230 755 455, Blender 4.5.17 1 166 324 553, and git's objects (here 8 396 488 075 for every branch and all history;
how small a shallow clone of the two branches is: UNKNOWN). So: **15 GB free asked on a worker**; that is what `goldproofW.sh check` asks.

Memory: this machine has 7 957 MB, no swap, 4 CPUs. Peak of the U22 bake by Blender's own count: 1 139.82 MB; of the light bake:
308.89 MB. Peak of a film still (headless Chromium with the software GL renderer SwiftShader): UNKNOWN, the tool does not log it.
Time on this machine (U22, pass U, from the chain's and the stills' own time lines): bake chain 5.5 minutes (20:37:45 to 20:43:15);
three films with their builds 16.5 minutes (20:43:15 to 20:59:46). Six films and one bake: about 40 minutes.

**RAM volume: not proposed.** `/dev/shm` here is tmpfs, limit 4 171 915 264 bytes, all free. Every byte written there is taken from
the same 7.9 GB the bake and the still's browser need, there is no swap, and its contents are gone when the machine restarts,
so it is no place for a sole copy. The proof's worst 0.68 GB of files plus the bake's 1.14 GB peak would likely fit in numbers, but
the still's peak is UNKNOWN and I do not treat RAM as safe. Nothing was written to it and no film is started there without your word.
**No separate worker exists on my side.** I propose none; the package below is for the worker you supply.

## 4. The transfer package (fresh copies; originals untouched)

Folder `out/work/king7_W/transfer/king7_V21_goldproof_handoff/` (git-ignored), and the same as one file
`out/work/king7_W/transfer/king7_V21_goldproof_handoff.tar.gz`. Full sha256 and bytes of every file: `MANIFEST.txt` in it and in the mail.

- `scene/king7_U18.blend`: the exact U18 starting scene (copy; sha256 checked equal after copying).
- `env/`: `build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` (pass J's base lines), `xb_U18.txt`, `xs_U18.txt`, `xs_V21.txt`,
  `xb_U22.txt`, `xs_U22.txt`, `xf_U22.txt`.
- `scripts/goldproofW.sh`, `scripts/rgateW.sh`, `scripts/layoutV.sh` (also on the scripts branch under `rule16/passW/`, `rule16/passV/`).
- `REVISIONS.txt`, `RECIPE.md`.

The built scene is NOT pushed to any branch, and nothing of this goes to `main`.

## 5. Short recipe for the worker (NOT run here)

1. Clone to `/home/user/workspace/dte` (the pipeline scripts use that fixed path; a link of that name will do); check out
   `agent/king7-rule16-to-bar` at `388df58a56f67853fc156feaa79c49516d8d9561`; `npm ci`; Blender 4.5.17 LTS at `.tools/blender-4.5.17-linux-x64/blender`.
2. Lay the scripts out from the scripts branch (revision in `REVISIONS.txt` and in the mail):
   `git fetch origin agent/king7-mpfb; git show <rev>:pipeline/blender/gallery/kings/king7/rule16/passV/layoutV.sh > /tmp/layoutV.sh; bash /tmp/layoutV.sh <rev>`
3. Unpack the package to `out/work/king7_W/transfer/`. Then, one step after another (each stops on a fault; every Blender job and
   every still goes through the one gate `rgateW.sh`, two slots; the script runs them one at a time):
   - `out/work/king7_W/goldproofW.sh check`: scene's sha256 and bytes, the nine files and `src`, `world`, `config` equal to `388df58a`, 15 GB free.
   - `... u22films`: front, gallery (`gallery.look`), close of U22 as committed. It prints for each whether its sha256 EQUALS pass U's
     original or it is a RECONSTRUCTION. (The originals were drawn by SwiftShader with a fixed seed, 16 samples; whether another
     machine gives the same bytes is UNKNOWN. The tool's sidecar `.json` also gives the sha256 of the decoded pixels.)
   - `... bake`: keeps a copy of U22's nine files, opens a COPY of the scene, bakes with `bake_envI.txt` + `xs_V21.txt`, head mask and
     maps' finish with `finish_envI.txt` + `xf_U22.txt` (U22's material words unchanged: `K7_T_BLOCK_DESAT=0.35 K7_T_UARM_DESAT=0.40`),
     light bake, triangle count mended; keeps a copy of V21's nine files and their sha256.
   - `... v21films`: the same three views of V21. New films; no original of them exists.
   - `... restore`: U22's nine files back, checked equal to `388df58a`.
4. Cameras: `gallery.king7.front`, `gallery.look`, `gallery.king7.close` as defined in `src/core/engine.ts` at the asset commit;
   tier film; 2720x1530. Room, lights, `surface.ts`, placement (`world/layout.json`), other kings: as committed, not touched.
5. Recorded tone, by code on the six films (tools on the scripts branch; usage in each file's head): `rule16/passR/goldlabR.py`
   (face, arms, chest boxes on a front film against T-E: L*, chroma, hue at the 10th/50th/90th percentile), `rule16/passR/bandrows.py`,
   `rule16/passS/goldS.py` (boxes on the hall's view). Pictures side by side, unmarked: U22 left, V21 right, per view.
6. Nothing baked on the worker is committed until you say so. A V21 bake is a new state, not U22; U22's films made again there are
   reconstructions unless their sha256 equals the originals'.

What the proof cannot be until run: whether V21's eye, mouth and ear hold in gold and room light is UNKNOWN; whether U22's finish
words suit the V head is UNKNOWN. The front/hall gold compromise is not changed by any of this.
