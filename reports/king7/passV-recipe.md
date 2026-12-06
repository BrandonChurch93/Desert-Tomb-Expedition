# King 7, pass V: recipe for this king alone (script-only and asset recipe; U and V inputs)

State: in work; rows stay `stand-in`. Nothing here was rendered as film in pass V (the lead's disk: no film). Everything below is
reproducible from two branches and one tool folder. Anything made again from it is a **reconstruction**; it is a recovered
original only where its sha256 equals the one on record (`reports/king7/passV-recovery-inventory.md`).

## 1. Revisions (MEASURED at 22:00 MST, Dec 5 2026)

- Assets: branch `agent/king7-rule16-to-bar`, commit `388df58a` (remote equals local; untouched in pass V). It holds the films'
  state of pass U: chain **U22**; the head in those films is clay take **U16**. Nine files under
  `public/assets/gallery/kings/king7/`, sha256 as they stand in that commit and in the working tree:

      fd24f76043924bd44474043bdef4ef5cadc4cd19911b408ce1de3f8fc8c0bc9f  king7.glb
      cffd6a05a21e61d795a4c5413b16d16de73271d7c43cb42562693d0c7e67d1c2  king7_albedo.png
      b9ea713b4ed2844211173d2f73122327896f24febf18a81dabf0920d56f12aae  king7_fires_left2.json
      f167c7e36c1c2ab9156798c19623f527ac0dac02d667ca9f7e805f078e2a41f1  king7_fires_left2.png
      999f877a9bf60315edc68400a27f6c24156c868a6445a188a9f9c699b467fc9d  king7_fires_right2.json
      d36e2fcaaa31f180f2b7667b42bb12005e0fb2053bbda8cc2b945e47121be219  king7_fires_right2.png
      85147ce81791146f09208f434b152e8cf2f3b56de03d6357147bd6e5a0d0dcc7  king7_normal.png
      c38252f178a68be538973216d70e4c79235cfcfcf97f27a25a376d4896bd82a2  king7_orm.png
      a655b5eecf1bff71602632ac64fe620aedf32177c2bfd522bca1f04ec2de7f79  manifest.json

- Scripts: branch `agent/king7-mpfb` (never merged; fast forward only), the commit named in the mail that carries this file.
  In it: `pipeline/blender/gallery/kings/king7/` = `build_king7.py`, `bake_king7.py` (with the pass V fields, all off by
  default), `bake_king7_light.py`, the sheets' `*.json`, `generated/` (the sheets' pictures and their recipe); `rule16/` =
  `finish_maps.py`, `headmask.py`, `glbio.py`; `rule16/pass<X>/` = each pass's tools and env files; `reports/king7/`.
- Tool: Blender 4.5.17 linux-x64 with the MPFB v2.0.18 extension (its bundled CC0 base; provenance as in `ASSETS.md` and
  `CREDITS.md`, neither touched). The scripts call it as `.tools/blender-4.5.17-linux-x64/blender`.
- Not touched in pass V: `surface.ts`, the room, other kings, placement, `ASSETS.md`, `CREDITS.md`, `parts/PARTS.json`, rows.
  Placement (manifest `place`): solesY -2.8, crownTopY 0.7, heightM 3.5, baseThree [3.85, -2.8, -75.4], faces -X.
- Gold compromise front/hall: U22's `K7_T_BLOCK_DESAT=0.35 K7_T_UARM_DESAT=0.40` (file `xf_U22.txt`). Not changed; I ask for
  evidence before changing it.

## 2. Layout on another machine

The scripts use fixed paths under `/home/user/workspace/dte/out/work/`. In a clone at that path (or behind a link of that name):

    git fetch origin agent/king7-mpfb agent/king7-rule16-to-bar
    git checkout agent/king7-rule16-to-bar            # the nine files at 388df58a
    git show origin/agent/king7-mpfb:pipeline/blender/gallery/kings/king7/rule16/passV/layoutV.sh > /tmp/layoutV.sh
    DRY=1 bash /tmp/layoutV.sh origin/agent/king7-mpfb   # lists 466 mappings, writes nothing
    bash /tmp/layoutV.sh origin/agent/king7-mpfb         # writes them; keeps any file that exists; deletes nothing

MEASURED here by the dry run against this disk: 465 files mapped; every one that exists here equals the branch's blob except
`bake_king7.py` at the time of the check (the pass V code, pushed with this file); 2 files of pass I are on the branch and not on
this disk (`king7_I/chainH.sh`, `king7_I/shape.sh`; when they left the disk: UNKNOWN; the branch has them).
Blender with MPFB must stand at `.tools/blender-4.5.17-linux-x64/` (not in git; 1.3 GB).

## 3. Inputs (env files; each is a line of `NAME=value` words; later words win)

| state | build env | bake env | finish env |
|---|---|---|---|
| films of pass U (assets `388df58a`), chain U22, head = U16 | `passJ/build_envI.txt` + `passU/xb_U22.txt` | `passJ/bake_envI.txt` + `passU/xs_U22.txt` (equal to `xs_U16.txt`, MEASURED by diff) | `passJ/finish_envI.txt` + `passU/xf_U22.txt` |
| clay U18 (clay-only; better dome, wider chin) | `passJ/build_envI.txt` + `passU/xb_U18.txt` (adds `K7_DOME_K=0.78 K7_U_DOME_P=0.75`) | `passJ/bake_envI.txt` + `passU/xs_U18.txt` (U16's + `K7_FJ_NARROW_J=-0.03 K7_FJ_NARROW_C=-0.01`) | none made (never baked) |
| a pass V clay take `<take>` | as U18 | `passJ/bake_envI.txt` + `passV/xs_<take>.txt` (U18's line + the pass V words) | none made (never baked) |

The built scene of U18 on this disk: `out/work/king7_U/king7_U18.blend`, sha256
`ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`, 6 467 752 bytes (not in git; `build_king7.py` with the build
env above makes it again: a reconstruction).

## 4. One gate for render processes

`passV/rgate.sh <command>`: the command runs only while it holds one of two lock files (flock) in `out/work/king7_V/gate/`; a
third waits (900 s, then exit 75); under 400 MB free it is refused (exit 76); takes and releases go to `gate/gate.log`. Every
Blender job of pass V went through it (`iterV.sh`, `chainV.sh`).

## 5. Clay (the same camera as every clay sheet since pass I)

    WD=out/work/king7_V/wa BLEND=out/work/king7_U/king7_U18.blend \
      XS="$(cat out/work/king7_U/xs_U18.txt) <pass V words>" out/work/king7_V/iterV.sh <take> Gqp

It runs the shape stage of the bake only (`K7_UV_ONLY=1`), then `passJ/clay.py` (grey clay, Cycles 48 samples, views G front,
q three-quarter, p profile; cameras and lights are in that file), then the measures by code. Out: `out/work/king7_J/<take>_{G,q,p}.png`,
`<take>_verts.npz`, `out/work/king7_U/head_<take>.txt`, `out/work/king7_V/xs_<take>.txt`. About 3 minutes; about 12 MB.
Sheet for sending: `python3 out/work/king7_V/mkpairV.py U18 <take> <out.png>` (T-E's head, U18 above, the take below; unmarked).
Measures: `passV/eyecheck.py`, `eyevis.py`, `lidloop.py`, `passU/headU.py`, `across.py`, `passT/caprows.py`.

## 6. Chain to the nine files (NOT run in pass V; for a machine with room)

    out/work/king7_V/chainV.sh U22 out/work/king7_U      # the films' state again: a reconstruction of 388df58a's files
    out/work/king7_V/chainV.sh <tag> <folder>            # needs <folder>/xb_<tag>.txt, xs_<tag>.txt, [xf_<tag>.txt]

build -> kept scene copy -> full bake -> head mask and the maps' finish -> light -> the manifest's triangle count from the glb
(`passS/mend_tris.py`). It writes the nine files in the working tree (the state before is `388df58a`) and
`<folder>/pub_sha_<tag>.txt`. It refuses under 2000 MB free. For a pass V head in gold: copy `passU/xb_U18.txt` to
`xb_<tag>.txt`, the take's `xs_<take>.txt` to `xs_<tag>.txt`, `passU/xf_U22.txt` to `xf_<tag>.txt`.
**I have not committed and will not commit pass V assets unless the lead says so: U18 and the V takes are clay-only.**

## 7. Films (only on an isolated machine with room; the still tool warns under 10 GB free)

    rm -rf dist && npm run build && npm run dist-check
    npm run still -- --view gallery.king7.front --tier film --size 2720x1530
    npm run still -- --view gallery.look        --tier film --size 2720x1530
    npm run still -- --view gallery.king7.close --tier film --size 2720x1530

One render at a time (the still tool is itself a render process: run it through `rgate.sh` too). Cameras: the three named
views in `src/core/engine.ts`. The still tool writes `out/work/stills/<view>.film.2720x1530.png` and its log ends with the
file's sha256. Pass U's three films on record (U22): front `93849b6fd3a22668...`, close `d7332dd7eea6264d...`, look
`3a6a134a6b746cb3...` (full values in the recovery inventory; files in place in `out/work/king7_L/`).

## 8. Gates (as measured on U22 in pass U; not run again in pass V, the assets did not change)

- `npx tsc --noEmit`: 0.
- `npm test` ALONE: 550 of 551; red: `tools/still-fresh.test.mjs` (pushed as it is; nothing mended there).
- `bash out/work/king7_Q/proof_tune.sh origin/main`: 0.

## 9. The pass V take chosen for the return: V21 (clay-only; added 22:15 MST)

- Bake env of V21: `passJ/bake_envI.txt` + `rule16/passV/xs_V21.txt` (on this disk `out/work/king7_V/xs_V21.txt`). It is U18's line plus
  these words (later words win): `K7_T_SLIT=0 K7_T_LIDMOUND=0 K7_T_BAG=0 K7_T_LOWLID=0 K7_FJ_LID=0 K7_FJ_BAG=0 K7_Q_EYE_FWD=0`
  (the older stacked eye parts off), `K7_O_EYE_A=0.0125 K7_O_EYE_B=0.0048 K7_O_EYE_LID=0.0004` (the eye's outline),
  `K7_V_EYE=0.0050 K7_V_EYE_LOW=0.60 K7_V_EYE_BALL=0.0003 K7_V_EYE_EDGE=0.60 K7_V_EYE_FLAT=0.5` (one eye plane),
  `K7_V_EYE_BAG=1 K7_V_EYE_BAG_R=0.003 K7_V_EYE_BAG_OFF=0.0003 K7_V_EYE_DEASE=4 K7_V_EYE_DEASE_R=2.0 K7_V_EYE_SHARP=1`
  (the base's eye pocket pressed flat behind the skin, depth eased, fold edges sharp),
  `K7_V_MOUTH_FADE=0.009 K7_V_MOUTH_EASE=10` (mouth corners), `K7_V_EAR_THIN=0.7 K7_V_CONCHA_SOFT=1` (ear).
- Build env of V21: as U18 (`passJ/build_envI.txt` + `passU/xb_U18.txt`); V21 was shaped from the built scene of U18 named in part 3.
- Every pass V field is off by default in `bake_king7.py`: with none of the words set, the script gives what it gave before pass V
  (STATED from the code: each block is behind its own word; not proven by a rebake in pass V, no bake was run).
- All takes' lines: `rule16/passV/xs_V1.txt` to `xs_V24.txt`.
- Clay of one take again (through the gate; about 3 minutes; writes `out/work/king7_J/<take>_{G,q,p}.png` and `out/work/king7_U/head_<take>.txt`):
  `WD=out/work/king7_V/wa BLEND=out/work/king7_U/king7_U18.blend XS="$(cat out/work/king7_V/xs_V21.txt)" out/work/king7_V/iterV.sh V21r Gqp`
  A clay made again is a reconstruction; V21's own three views have these sha256 (MEASURED, see `passV-final.md`).
- Measuring tools (read the saved vertices, no Blender): `eyecheck.py <take>` (depth rows through the eye), `eyevis.py <take>`
  (samples showing a back; depth steps), `earcheck.py U18 <take>`, `mouthcheck.py U18 <take>`, `lidloop.py`. Picture sheets, unmarked:
  `mkpairV.py U18 <take> <out.png>` (T-E left, U18 above, the take below, 2720x1530), `lookV.py`, `eyesV.py` (enlarged crops).
- To carry V21 to the nine files on a machine with room: `TAG=V21b XB="$(cat …/passU/xb_U18.txt)" XS="$(cat …/passV/xs_V21.txt)" XF="$(cat …/passU/xf_U22.txt)" chainV.sh`
  (read `chainV.sh`'s head for its words; NOT run here; whether U22's finish words `K7_T_BLOCK_DESAT=0.35 K7_T_UARM_DESAT=0.40`
  suit the V head is UNKNOWN, no gold test of it was made).
