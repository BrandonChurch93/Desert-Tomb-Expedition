# King 7, pass W: final

State: **in work**; rows stay `stand-in`. Written 22:46 MST, Dec 5 2026, on the lead's word of 22:43 ("Send your final … and release
the active builder slot now"). This final ends the pass's 20-minute reports. Sheets 0, paid calls 0. No render, bake, finish, film,
new sculpt, clay picture or asset change was made in pass W. Nothing was deleted. Nothing was written to `main` or `/dev/shm`.

## 1. What stays intact (MEASURED at 22:45)

| thing | where | check |
|---|---|---|
| clay proof of V21 | tag `proof/king7-passV-clay-V21` on origin, tag object `2b14f6032fa962b37e84f657274e2b38b723cc20`, commit `16d2e056d7be9e4004ae2e31097231a4bfb63599` | on origin; 17 of 17 blobs read back equal at 22:20 |
| the three sent clay pictures | `out/work/king7_V/…U18_above_V21_below…png`, `out/work/king7_U/clay_head_V21_TE_…png`, `out/work/king7_V/…eyes_ear_U18_V21_V22_enlarged.png` | sha256 `1366e0df…`, `f30bc7ef…`, `1962350a…` unchanged (full hashes and bytes in `passW-handoff.md` and the tag's MANIFEST) |
| assets | branch `agent/king7-rule16-to-bar` at `388df58a`, local equals origin | the nine files under `public/assets/gallery/kings/king7/` equal `388df58a` |
| T-E key | `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` | sha256 `49a22bd6f613c3037e2b2cd3045fbdf3f38d84245b550260a5883b027fced41f`, equal to `config/showcase.json` |
| U22 films, in place | `out/work/king7_L/` front, look, close | hashes as in `passW-handoff.md`, not touched |
| U18 starting scene | `out/work/king7_U/king7_U18.blend` | sha256 `ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`, 6 467 752 B |
| transfer package | `out/work/king7_W/transfer/king7_V21_goldproof_handoff.tar.gz` | sha256 `6b6ee9ac5edf32f600ad77ee9d6c6a96623f42794802b239437f8f5a21e5c431`, 1 512 196 B (sent 22:26, received by the lead) |
| scripts | branch `agent/king7-mpfb` | fast forward only; head named in the mail |

Figure references kept (the lead, 22:38): T-E under the config keys, `kit/sheets/gallery.md`, `kit/04-LOOK.md`.

## 2. Correction: V21's exact shaped scene exists (MEASURED 22:39)

I wrote earlier that V21's shaped scene no longer existed. It does: `out/work/king7_V/wa/king7_shape.blend1`, sha256
`64ee53c3196f4ba842ab9322b221a37def4fd6aa66ea00ece15375309fbfe107`, 28 997 867 B. Its vertices are bit-equal to
`out/work/king7_J/V21_verts.npz` and the triangle list is equal (`shape_checkW.py`, read only). It carries UV layers `UVMap`
and `UVPattern`, the four material slots, and no images. It is a Blender backup name, so a later shape run into `wa` would
replace it. I gave it a second name by hard link (no bytes, no copy): `out/work/king7_W/keep/king7_shape_V21_exact.blend`
(likewise V22, V23, V24). It was not sent: 29 MB, and the lead said no second copy.

## 3. Gold: nothing made, nothing substituted

- No gold bake on this disk (the lead's word). Free now: 437657600 B.
- The lightweight material diagnostic was not made, because its conditions do not hold (MEASURED):
  - U22's finish is baked: `king7_albedo.png`, `king7_orm.png`, `king7_normal.png` and the two fire light sheets all come out of
    Blender bakes of the shaped figure (`bake_king7.py`, `bake_king7_light.py`). V21 has none; making them is baking.
  - U22's own shaped or baked scene is gone (`out/work/king7_r16_t3/blend/` holds logs only), so whether U22's maps fit V21's
    UVs is UNKNOWN; laying them on would be guessing.
  - The same camera is the engine's: a still needs a fresh `dist` (397 810 862 B) and the still tool asks 10 GB free.
- So V21 in gold: UNKNOWN. No picture was made in its place.

## 4. Worker plan, about 15 GB (not run; the lead transfers the job)

MEASURED by the two idle agents at 22:42 (read only, nothing started there):

| sandbox | free on `/` | memory | Blender 4.5.17 | repo | `node_modules` |
|---|---|---|---|---|---|
| `/root/bake_timer` | 15 582 027 776 B | 7 957 MB, no swap, 4 processors | yes, `.tools/` | `dte` on `agent/bake-test`, clean | none |
| `/root/phase0_machine_tester` | 17 345 781 760 B | 7 957 MB, no swap, 4 processors | no | none (an old test clone only) | none |

`/dev/shm` is RAM on both (4 171 915 264 B); not proposed. Worst need of the proof's own new files, measured here: about 0.68 GB
(bake folder 66 MB, scene backups up to 64 MB, nine files twice 45 MB, `dist` 398 MB, six films with copies 72 MB), bake peak
memory 1 140 MB. The 15 GB is the still tool's 10 GB floor plus room for `npm ci` and Blender.

Steps (all in the package: `RECIPE.md`, `scripts/goldproofW.sh`, `scripts/rgateW.sh`, `scripts/layoutV.sh`, `env/`):
1. Clone at `/home/user/workspace/dte`, check out `agent/king7-rule16-to-bar` at `388df58a`; lay out the scripts from
   `agent/king7-mpfb` at `5df5b6fb9e1c9482348e45f1bdc843dd0429af41` with `layoutV.sh`; `npm ci`; Blender 4.5.17 in `.tools/`.
2. `goldproofW.sh check <scene>`: stops unless the scene's sha256 and bytes, the nine files and the app source equal the logged ones
   and the room is there.
3. `u22films`: U22's three films from the committed nine files; each is printed as EQUAL to pass U's original or as a RECONSTRUCTION.
4. `bake`: U18 scene + `bake_envI` + `xs_V21`, finish `finish_envI` + `xf_U22` unchanged; U22's nine files are copied aside first.
5. `v21films`: the same three cameras (`gallery.king7.front`, `gallery.look`, `gallery.king7.close`), film tier, 2720x1530.
6. `restore`: U22's nine files back, checked against `388df58a`. Tone by `rule16/passR/goldlabR.py`, `passR/bandrows.py`, `passS/goldS.py`.

Not in the package, to hold in mind:
- UNKNOWN on the worker: whether the still tool's browser is there (`playwright-core` 1.65.0; here it lies in `~/.cache/ms-playwright`).
- A check worth adding after the worker's shape step: its shaped vertices against `V21_verts.npz` (sha256
  `39ea5120bb48498db308377f79870872224221b10d73597d1db7ce7699f14148`); only then is the worker's figure V21 and not a reconstruction of it.
- STATED in `kit/PROGRESS.md` (Dec 2): a bake made again on another machine differs in bytes. V21's maps will be baked on the
  worker, U22's were baked here; small tone differences between the two can come from that.
- Times here: bake chain 5.5 min, three films 16.5 min.

## 5. The jagged inner eyelid, by face index (MEASURED; `reports/king7/passW-diagnostic.md`)

- Each eye is three unjoined pieces with open rims: skin (49 edges), an almond-sized piece (100 edges), a ball-sized piece
  (60 edges; scene vertices 1092 to 4370 at the plus y eye, 5852 to 9078 at the minus y eye).
- 89 % of V21's back-showing samples above the eye's middle lie on the ball-sized piece, 10 samples on the skin. Largest patch:
  inner third of the minus y eye (the look view's side), 27.4 mm² three-quarter, 24.8 mm² profile; U18 has 0 there. Triangles
  27667, 6093, 27671, 27669, 6095, 6097, 27685, 6107, 6073, 27681, 27647 of `V21_verts.npz`.
- Every face with its vertex triple: `rule16/passW/xeyelid_V21_faces.txt`. Blender polygon numbers: not read (findable in the
  exact shaped scene of section 2 by vertex triple).

## 6. Numeric preview: which faces to leave out of the pressing (MEASURED by code; no scene, no sculpt, no picture)

Tool `eyelid_whatifW.py`; table `rule16/passW/xwhatif_V21.txt`; face and vertex list `rule16/passW/xwhatif_V21_faces.txt`.
The saved meshes were read only. "Away faces": the 406 triangles (273 vertices, 204 of them on away faces only) of the two
ball-sized pieces (942 triangles, 533 vertices) whose normal points away from the front at U18's places. V21 moved those
vertices 1.0 to 33.4 mm (median 16.5). Areas in mm², whole height of the eye band (0.8730 to 0.8890 H), by third (inner, middle, outer):

| variant | front, plus y | front, minus y | three-quarter, minus y | profile, minus y | sum of five view-eye pairs | newly open | depth changed over 0.5 mm |
|---|---|---|---|---|---|---|---|
| U18 as saved | 0.0, 0.0, 0.3 | 0.0, 0.0, 0.2 | 0.0, 0.0, 40.9 | 0.0, 0.0, 60.3 | 101.8 | | |
| V21 as saved | 0.8, 0.8, 0.2 | 0.8, 4.5, 0.2 | 34.3, 4.5, 19.8 | 26.6, 1.3, 32.7 | 129.2 | 0 | 0 |
| away-face vertices kept at U18's places | 0.1, 0.0, 0.2 | 0.2, 0.0, 0.2 | 13.4, 0.0, 19.8 | 27.0, 0.3, 32.7 | 95.9 | 0 | 62.3 |
| the same, only vertices on away faces only | 0.1, 0.0, 0.2 | 0.2, 0.0, 0.2 | 13.4, 0.0, 19.8 | 27.0, 0.3, 32.7 | 95.9 | 0 | 45.3 |
| away faces taken out of the mesh | 0.1, 0.0, 0.2 | 0.2, 0.0, 0.2 | 0.4, 0.0, 19.8 | 24.2, 2.1, 32.7 | 81.9 | 15.4 | 23.2 |
| every ball face that shows its back at 0, 45 or 90 degrees taken out (822) | 0.2, 0.0, 0.2 | 0.2, 0.0, 0.2 | 0.6, 0.0, 19.8 | 0.4, 0.0, 32.6 | 56.2 | 47.2 | 342.9 |
| whole ball kept at U18's places | 0.0, 0.0, 0.2 | 0.0, 0.0, 0.2 | 161.1, 0.0, 19.8 | 441.2, 21.3, 32.6 | 680.6 | 0 | 1 976.9 |

(The fifth pair, three-quarter plus y, is 0.0, 0.0, 0.0 in U18, 0.0, 0.6, 2.0 in V21 as saved and 0.0, 0.0, 2.0 in every variant but the last, 0.0, 1.5, 2.6.)

What the numbers verify:
- Leaving the 204 vertices that lie on away faces only out of the pressing clears the front view at both eyes (sums 1.7 to
  0.3 and 5.6 to 0.4 mm²), opens nothing, and changes the seen depth over 45.3 mm² only.
- It does not clear the three-quarter inner patch (34.3 to 13.4 mm²) and does nothing for profile (26.6 to 27.0 mm²).
- Taking the 406 away faces out instead clears the three-quarter inner patch (0.4 mm²) but not profile (24.2 mm²), and opens
  15.4 mm² where nothing lies behind. Taking out all 822 clears both (0.6 and 0.4 mm²) but opens 47.2 mm² and changes the
  seen depth over 342.9 mm².
- The outer-third area (19.8 and 32.7 mm²) is on the almond-sized piece, was larger in U18 (40.9 and 60.3), and no variant touches it.

My reading, not a measure: no exclusion from the pressing alone closes the eye in all three views; a future trial should
start with the 204 vertices (list in the file) and then needs a surface behind the inner corner, a build change. Nothing of
this was done; the next step is the lead's after the first gold pictures.

## 7. Not done, and UNKNOWN

- Gold proof of V21: not run. V21 in gold: UNKNOWN.
- U22's maps against V21's UVs: not measured.
- `eyelidW.py` was also run over the saved meshes of 27 takes (U14, U16, U18, V1 to V24); the outputs lie unsummarised in
  `out/work/king7_W/takes/` (git-ignored, not pushed).
- Heartbeat 3 is this final.

## 8. Disclosures

- Blender ran only read-only in pass W, each time through the gate except the first line: `blender --version` outside the gate at
  22:23 (my mistake; no scene); the U18 scene opened at 22:33:08 (stopped on my script's error) and 22:33:36; the four saved shape
  scenes of `out/work/king7_V/wa` and `wb` opened one after another at 22:39. Nothing saved, no picture.
- The first run of `eyelid_facesW.py` judged profile faces at the three-quarter angle; mended at 22:34 before anything was pushed.
- Four hard-link names under `out/work/king7_W/keep/` at 22:41 (no bytes). A check copy of the package in `/tmp/k7untar` (left).
- I asked two idle team agents for read-only measurements at 22:42, before the lead's word to stop asking; both began nothing.
- `git status` shows only the two untracked folders that are never committed.
