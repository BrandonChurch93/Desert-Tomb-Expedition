# King 7: recovery inventory (read-only), made Dec 05 21:32 MST

Made by `out/work/king7_V/recovery_inventory.py` (scripts branch: `pipeline/blender/gallery/kings/king7/rule16/passV/`). It reads the disk and git and writes this file; it deletes, moves and renders nothing. Everything below is MEASURED by that script at the time above unless marked STATED or UNKNOWN.

Words: an **original** is the file the still tool wrote, kept under its tag. A **sent copy** is a file under an `attach/` folder (a copy mailed to the lead). A **reconstruction** is anything made again later; it is not a recovered original unless its sha256 equals the original's, and for the missing originals below no sha256 was ever written down (UNKNOWN), so equality cannot be shown for them.

## 1. Film stills: counts

- still logs (tag, view): 165. Runs that ended well (the log ends with the file's sha256): 158. Runs that failed (no picture was made): 7: G1 gallery.look, G2 gallery.look, I4 gallery.king7.look, I4 gallery.king7.test, K3 gallery.look, L1 gallery.look, P2 gallery.king7.front.
- of the 158 good films: a file with the same sha256 as the log's is on this disk for 105 (in place outside `attach/`: 104; only as a sent copy under `attach/`: 1); **no file with those bytes on this disk: 53**.
- film stills tracked on a branch (`agent/king7-rule16-to-bar`, `agent/king7-mpfb`): 0. Stills are git-ignored work files; the branches hold the assets and the scripts, not the pictures.
- sent copies (PNG under `out/work/king7_*/attach/`): 360 files, 343 distinct by sha256. In the lead's prior deliveries: whatever of these was attached to a mail; this script cannot see the lead's side (UNKNOWN from here), it sees the copies kept here.

## 2. Good films with their bytes on this disk (sha256 from the still log = sha256 of the file found)

| tag | view | sha256 by the still log (first 16) | file in place | sent copy with equal bytes |
|---|---|---|---|---|
| A | gallery.king7.close | `68bf2847a2601906` | `out/work/king7_goon/gallery.king7.close.A.png` | - |
| A | gallery.look | `31aaf02750dc41e1` | `out/work/king7_goon/gallery.look.A.png` | - |
| A | gallery.test | `587eb8df87cb4cea` | `out/work/king7_goon/gallery.test.A.png` | - |
| B | gallery.king7.close | `22db6337f92df117` | `out/work/king7_goon/gallery.king7.close.B.png` | - |
| B | gallery.look | `215689c04b6857ca` | `out/work/king7_goon/gallery.look.B.png` | - |
| B | gallery.test | `1b29871614a6c247` | `out/work/king7_goon/gallery.test.B.png` | - |
| B1 | gallery.king7.close | `3d58adb64413ed03` | `out/work/king7_L/gallery.king7.close.B1.png` | `out/work/king7_O/attach/final/king7_O_close_film_2720x1530.png` |
| B1 | gallery.king7.front | `963a67eb528690fa` | `out/work/king7_L/gallery.king7.front.B1.png` | `out/work/king7_O/attach/final/king7_O_front_film_2720x1530.png` |
| B1 | gallery.look | `af103d02cfb1d4ae` | `out/work/king7_L/gallery.look.B1.png` | `out/work/king7_O/attach/final/king7_O_look_film_2720x1530.png` |
| C | gallery.king7.close | `485df6bc8527259b` | `out/work/king7_goon/gallery.king7.close.C.png` | `out/work/king7_goon/attach/king7_C_gallery.king7.close.film.2720x1530.png` |
| C | gallery.look | `b42b54e59618e4dd` | `out/work/king7_goon/gallery.look.C.png` | `out/work/king7_goon/attach/king7_C_gallery.look.film.2720x1530.png` |
| C | gallery.test | `3e19da42da153e3a` | `out/work/king7_goon/gallery.test.C.png` | `out/work/king7_goon/attach/king7_C_gallery.test.film.2720x1530.png` |
| D | gallery.king7.close | `822b28cf66000733` | `out/work/king7_goon/gallery.king7.close.D.png` | - |
| E | gallery.king7.close | `3b71a2cd6b8dd467` | `out/work/king7_goon/gallery.king7.close.E.png` | - |
| E | gallery.look | `f98c5305a56cc12c` | `out/work/king7_goon/gallery.look.E.png` | - |
| E | gallery.test | `568fca149f31b489` | `out/work/king7_goon/gallery.test.E.png` | - |
| F | gallery.king7.close | `e8302645fa9f7354` | `out/work/king7_goon/gallery.king7.close.F.png` | `out/work/king7_goon/attach/king7_F_gallery.king7.close.film.2720x1530.png` |
| F | gallery.look | `c28f25b6fef69329` | `out/work/king7_goon/gallery.look.F.png` | `out/work/king7_goon/attach/king7_F_gallery.look.film.2720x1530.png` |
| F | gallery.test | `51c045dfd37e439d` | `out/work/king7_goon/gallery.test.F.png` | `out/work/king7_goon/attach/king7_F_gallery.test.film.2720x1530.png` |
| G1 | gallery.king7.close | `6c6d790a1c0ef12e` | `out/work/king7_G/gallery.king7.close.G1.png` | - |
| G2 | gallery.king7.close | `5f8303991e7d0551` | `out/work/king7_G/gallery.king7.close.G2.png` | - |
| G2a | gallery.king7.close | `0f9ab47078bcf65b` | `out/work/king7_G/gallery.king7.close.G2a.png` | - |
| G3 | gallery.king7.close | `40767739a9ba35ca` | `out/work/king7_G/gallery.king7.close.G3.png` | `out/work/king7_G/attach/king7_G_gallery.king7.close.film.2720x1530.png` |
| G3 | gallery.look | `b5164605b1923ae8` | `out/work/king7_G/gallery.look.G3.png` | `out/work/king7_G/attach/king7_G_gallery.look.film.2720x1530.png` |
| G3 | gallery.test | `86e9c59ab185e4a9` | `out/work/king7_G/gallery.test.G3.png` | `out/work/king7_G/attach/king7_G_gallery.test.film.2720x1530.png` |
| G4 | gallery.king7.close | `72a7c97e3b3de9db` | `out/work/king7_G/gallery.king7.close.G4.png` | - |
| G4 | gallery.look | `2665f4330c32cd67` | `out/work/king7_G/gallery.look.G4.png` | `out/work/king7_G/attach/king7_G4_gallery.look.film.2720x1530.png` |
| G4 | gallery.test | `a80ba55552c76256` | `out/work/king7_G/gallery.test.G4.png` | `out/work/king7_G/attach/king7_G4_gallery.test.film.2720x1530.png` |
| G4b | gallery.king7.close | `68534b2b301cdf32` | **gone** | `out/work/king7_G/attach/king7_G4_gallery.king7.close.film.2720x1530.png` |
| G5 | gallery.king7.close | `a588c68d4e22ab2b` | `out/work/king7_G/gallery.king7.close.G5.png` | - |
| H1 | gallery.king7.close | `b6b40800b0890ee5` | `out/work/king7_H/gallery.king7.close.H1.png` | - |
| H1 | gallery.look | `f90c41e702378d9c` | `out/work/king7_H/gallery.look.H1.png` | - |
| H1 | gallery.test | `76e60f577f806bd8` | `out/work/king7_H/gallery.test.H1.png` | - |
| H2 | gallery.king7.close | `cd01c7bec3889a26` | `out/work/king7_H/gallery.king7.close.H2.png` | - |
| H3 | gallery.king7.close | `9b1fdfd7d36cf235` | `out/work/king7_H/gallery.king7.close.H3.png` | - |
| H4 | gallery.king7.close | `cb3abbdbaf070c08` | `out/work/king7_H/kept_gallery.king7.close.film.2720x1530.png` | - |
| H4 | gallery.look | `e50d16e081adfeb2` | `out/work/king7_H/kept_gallery.look.film.2720x1530.png` | - |
| H4 | gallery.test | `527bce5a4b0d6ba5` | `out/work/king7_H/gallery.test.H4.png` | - |
| H5 | gallery.king7.close | `67bb9ce1a96c160c` | `out/work/king7_H/gallery.king7.close.H5.png` | `out/work/king7_H/attach/king7_H5_gallery.king7.close.film.2720x1530.png` |
| H5 | gallery.look | `eea366b336379ac4` | `out/work/king7_H/gallery.look.H5.png` | `out/work/king7_H/attach/king7_H5_gallery.look.film.2720x1530.png` |
| H5 | gallery.test | `dddd64081b1b8653` | `out/work/king7_H/gallery.test.H5.png` | `out/work/king7_H/attach/king7_H5_gallery.test.film.2720x1530.png` |
| I1 | gallery.king7.close | `39913e41c4043c70` | `out/work/king7_I/gallery.king7.close.I1.png` | - |
| I2 | gallery.king7.close | `5e11f1fd2d8605b4` | `out/work/king7_I/gallery.king7.close.I2.png` | - |
| I3 | gallery.king7.close | `d5bfe5730ca27008` | `out/work/king7_I/gallery.king7.close.I3.png` | - |
| I4 | gallery.king7.close | `1f4ec63290ac40f3` | `out/work/king7_I/gallery.king7.close.I4.png` | `out/work/king7_I/attach/gallery.king7.close.film.2720x1530.png` |
| I4 | gallery.look | `1e8583db7137cf75` | `out/work/king7_I/gallery.look.I4.png` | `out/work/king7_I/attach/gallery.look.film.2720x1530.png` |
| I4 | gallery.test | `1c530f35773fe637` | `out/work/king7_I/kept_I4_gallery.test.film.2720x1530.png` | `out/work/king7_I/attach/gallery.test.film.2720x1530.png` |
| J2 | gallery.king7.close | `4cb6885a4f592bfd` | `out/work/king7_J/gallery.king7.close.J2.png` | `out/work/king7_J/attach/k7J_film_close_J2_face_hands_robe.png` |
| J3 | gallery.king7.close | `3778eeffc3f23d04` | `out/work/king7_J/gallery.king7.close.J3.png` | - |
| J3 | gallery.look | `1ae64e1b26c78653` | `out/work/king7_J/gallery.look.J3.png` | - |
| J3 | gallery.test | `f06f76833b3f1dd5` | `out/work/king7_J/gallery.test.J3.png` | - |
| J4 | gallery.king7.close | `ea73c29dbc6e8dd2` | `out/work/king7_J/gallery.king7.close.J4.png` | `out/work/king7_J/attach/k7J_film_gallery.king7.close.png` |
| J4 | gallery.look | `3a576f168b0b8b5c` | `out/work/king7_J/gallery.look.J4.png` | `out/work/king7_J/attach/k7J_film_gallery.look.png` |
| J4 | gallery.test | `28f77c63d410ae65` | `out/work/king7_J/gallery.test.J4.png` | `out/work/king7_J/attach/k7J_film_gallery.test.png` |
| K1 | gallery.king7.close | `4379191c5137c049` | `out/work/king7_J/gallery.king7.close.K1.png` | - |
| K2 | gallery.king7.close | `6b71b99817d67f26` | `out/work/king7_J/gallery.king7.close.K2.png` | - |
| K3 | gallery.king7.close | `a579d637a899b045` | `out/work/king7_J/gallery.king7.close.K3.png` | - |
| K4 | gallery.king7.close | `f258225e23d38bea` | `out/work/king7_J/gallery.king7.close.K4.png` | - |
| K4 | gallery.look | `2d4c303d2b1f0a06` | `out/work/king7_J/gallery.look.K4.png` | - |
| K4 | gallery.test | `c12c0d4dc31d4b9b` | `out/work/king7_J/gallery.test.K4.png` | - |
| K5 | gallery.look | `78b28fb324a3ec68` | `out/work/king7_J/gallery.look.K5.png` | `out/work/king7_K/attach/k7K_final_gallery.look.film.2720x1530.png` |
| K5 | gallery.test | `9b899c4b71406322` | `out/work/king7_J/gallery.test.K5.png` | `out/work/king7_K/attach/k7K_final_gallery.test.film.2720x1530.png` |
| K5b | gallery.king7.close | `eee09fc4f267936a` | `out/work/king7_J/gallery.king7.close.K5.png` | `out/work/king7_K/attach/k7K_final_gallery.king7.close.film.2720x1530.png` |
| L1 | gallery.king7.close | `6d7853e9f3bb53c8` | `out/work/king7_J/gallery.king7.close.L1.png` | - |
| L2 | gallery.king7.close | `83f360d45ecb65bb` | `out/work/king7_J/gallery.king7.close.L2.png` | - |
| L2 | gallery.look | `c5c4fc4194ca7d04` | `out/work/king7_J/gallery.look.L2.png` | - |
| L3 | gallery.king7.close | `fb559a0c5900f2a2` | `out/work/king7_J/gallery.king7.close.L3.png` | - |
| L3 | gallery.king7.front | `2ddf9e03f6db9bfe` | `out/work/king7_L/gallery.king7.front.L3.png` | `out/work/king7_L/attach/gallery.king7.front.film.2720x1530.passL.png` |
| L3 | gallery.look | `77b0a693c7008290` | `out/work/king7_L/gallery.look.L3.png` | `out/work/king7_L/attach/gallery.look.film.2720x1530.passL.png` |
| L3 | gallery.test | `2239aef5695474e3` | `out/work/king7_L/gallery.test.L3.png` | `out/work/king7_L/attach/gallery.test.film.2720x1530.passL.png` |
| M4 | gallery.king7.close | `d1e69f6bc41c8ead` | `out/work/king7_L/gallery.king7.close.M4.png` | `out/work/king7_M/attach/final/gallery.king7.close.film.2720x1530.png` |
| M4 | gallery.king7.front | `5b86ca7c0f2ca6be` | `out/work/king7_L/gallery.king7.front.M4.png` | `out/work/king7_M/attach/final/gallery.king7.front.film.2720x1530.png` |
| M4 | gallery.look | `563126714989f650` | `out/work/king7_L/gallery.look.M4.png` | `out/work/king7_M/attach/final/gallery.look.film.2720x1530.png` |
| M4 | gallery.test | `f92c7ede923c3686` | `out/work/king7_L/gallery.test.M4.png` | `out/work/king7_M/attach/final/gallery.test.film.2720x1530.png` |
| N2 | gallery.king7.front | `dceb47b18db1b9a6` | `out/work/king7_N/front.N2.png` | - |
| N2 | gallery.look | `81541460b66c00de` | `out/work/king7_N/look.N2.png` | - |
| N3 | gallery.king7.front | `6fba86dda46f36e5` | `out/work/king7_N/front.N3.png` | - |
| N3 | gallery.look | `3fee72933fc4f554` | `out/work/king7_N/look.N3.png` | - |
| N4 | gallery.king7.front | `0babbeec4d18907a` | `out/work/king7_N/front.N4.png` | - |
| N4 | gallery.look | `6907a13d3cb13cf4` | `out/work/king7_N/look.N4.png` | - |
| N5 | gallery.king7.front | `e216266cfb90c9f3` | `out/work/king7_N/front.N5.png` | `out/work/king7_N/attach/final/king7-passN-front-film-2720x1530.png` |
| N5 | gallery.look | `edcd4b41270ff259` | `out/work/king7_N/look.N5.png` | `out/work/king7_N/attach/final/king7-passN-look-film-2720x1530.png` |
| P3 | gallery.king7.close | `6f5a3cb02d5d11e5` | `out/work/king7_L/gallery.king7.close.P3.png` | `out/work/king7_P/attach/final/king7_P_close_film_2720x1530.png` |
| P3 | gallery.king7.front | `e05dff37b7e385ff` | `out/work/king7_L/gallery.king7.front.P3.png` | `out/work/king7_P/attach/final/king7_P_front_film_2720x1530.png` |
| P3 | gallery.look | `ef264bfe1b2be94c` | `out/work/king7_L/gallery.look.P3.png` | `out/work/king7_P/attach/final/king7_P_look_film_2720x1530.png` |
| QB0 | gallery.king7.front | `992ea23557e346a7` | `out/work/king7_L/gallery.king7.front.QB0.png` | - |
| QB0 | gallery.look | `81ad1cf3ca4d93a0` | `out/work/king7_L/gallery.look.QB0.png` | - |
| QF2 | gallery.king7.close | `ce36a21f7330f0b8` | `out/work/king7_L/gallery.king7.close.QF2.png` | `out/work/king7_Q/attach/final/king7_Q_close_film_2720x1530.png` |
| QF2 | gallery.king7.front | `d83603f1f0f4045f` | `out/work/king7_L/gallery.king7.front.QF2.png` | `out/work/king7_Q/attach/final/king7_Q_front_film_2720x1530.png` |
| QF2 | gallery.look | `953c4ea823b07701` | `out/work/king7_L/gallery.look.QF2.png` | `out/work/king7_Q/attach/final/king7_Q_look_film_2720x1530.png` |
| RG | gallery.king7.close | `9c0125375cdff649` | `out/work/king7_L/gallery.king7.close.RG.png` | `out/work/king7_R/attach/final/king7_R_close_film_2720x1530.png` |
| RG | gallery.king7.front | `c672eb47be824b31` | `out/work/king7_L/gallery.king7.front.RG.png` | `out/work/king7_R/attach/final/king7_R_front_film_2720x1530.png` |
| RG | gallery.look | `5fe5b8469e2fd66f` | `out/work/king7_L/gallery.look.RG.png` | `out/work/king7_R/attach/final/king7_R_look_film_2720x1530.png` |
| S14 | gallery.king7.close | `6b13ec0a2e1b25c4` | `out/work/king7_L/gallery.king7.close.S14.png` | `out/work/king7_S/attach/final/king7_S_close_film_2720x1530.png` |
| S14 | gallery.king7.front | `f8cf6fdef03bf4ca` | `out/work/king7_L/gallery.king7.front.S14.png` | `out/work/king7_S/attach/final/king7_S_front_film_2720x1530.png` |
| S14 | gallery.look | `ed083c037c9e05b0` | `out/work/king7_L/gallery.look.S14.png` | `out/work/king7_S/attach/final/king7_S_look_film_2720x1530.png` |
| T31 | gallery.king7.close | `67d4caaa79db7a12` | `out/work/king7_L/gallery.king7.close.T31.png` | `out/work/king7_T/attach/final/king7_T_close_film_2720x1530.png` |
| T31 | gallery.king7.front | `bd52b3dd6ea51acf` | `out/work/king7_L/gallery.king7.front.T31.png` | `out/work/king7_T/attach/final/king7_T_front_film_2720x1530.png` |
| T31 | gallery.look | `e407d032bdd47e48` | `out/work/king7_L/gallery.look.T31.png` | `out/work/king7_T/attach/final/king7_T_look_film_2720x1530.png` |
| U20 | gallery.king7.front | `66c5cff1beed5fdf` | `out/work/king7_L/gallery.king7.front.U20.png` | - |
| U20 | gallery.look | `b511d9511816a3dc` | `out/work/king7_L/gallery.look.U20.png` | - |
| U21 | gallery.king7.front | `712830c83b58a949` | `out/work/king7_L/gallery.king7.front.U21.png` | - |
| U22 | gallery.king7.close | `d7332dd7eea6264d` | `out/work/king7_L/gallery.king7.close.U22.png` | `out/work/king7_U/attach/final/king7_U_close_film_2720x1530.png` |
| U22 | gallery.king7.front | `93849b6fd3a22668` | `out/work/king7_L/gallery.king7.front.U22.png` | `out/work/king7_U/attach/final/king7_U_front_film_2720x1530.png` |
| U22 | gallery.look | `3a6a134a6b746cb3` | `out/work/king7_L/gallery.look.U22.png` | `out/work/king7_U/attach/final/king7_U_look_film_2720x1530.png` |

Originals in place whose bytes no still log names (kept under a tag by hand, or the log is gone): `out/work/king7_L/gallery.king7.close.L3.png`, `out/work/king7_goon/gallery.look.base.png`, `out/work/king7_goon/gallery.test.base.png`.

## 3. Good films with no file of those bytes on this disk (truly no copy here)

The still log proves the film was made, when, and gives the sha256 of the file. A file made again is a **reconstruction**; it is the recovered original only if its sha256 equals the one in this table. An attach file whose name bears the tag is a crop, a pair or a clay sheet of that hour, not the whole film. Rows naming an asset commit can be made again from committed assets (check out that commit, build, still); the others need the chain run again from the scripts branch first.

| tag | view | taken (MST, by the log) | sha256 of the lost file (by the log) | attach file whose name bears the tag (crop, pair or sheet) | to make a reconstruction: assets | env files on the scripts branch (first commit holding them) |
|---|---|---|---|---|---|---|
| F1 | gallery.king7.front | Dec 05 06:00 | `536cd7c3a7e1dfb97d89d84a3d56cd29dfd23e4f60ebe07802dace113a9f13f6` | none | no asset commit names the tag; nearest asset commits: before `69d44f10` (Dec 05 05:04), after `b0a72471` (Dec 05 06:07) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| F2 | gallery.king7.front | Dec 05 06:05 | `223eec3a2663e68181e00174b95a1a7a657fc8798420eae9fa91aade23df8b99` | none | no asset commit names the tag; nearest asset commits: before `69d44f10` (Dec 05 05:04), after `b0a72471` (Dec 05 06:07) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| K5 | gallery.king7.close | Dec 04 23:59 | `de613e33f169360747c6ede74e9a5164be165d0524f753c6dbf4503340fdd984` | `out/work/king7_K/attach/_K5_close_small.png` | no asset commit names the tag; nearest asset commits: before `4c548af4` (Dec 04 23:52), after `23843430` (Dec 05 00:04) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| M1 | gallery.king7.front | Dec 05 02:22 | `bd67c9c36486e2c6f75014e74ef1f4ee5e2cb391be193af2aef2e8e847cdd2b1` | `out/work/king7_M/attach/_M1_front_crop.png` | asset commit naming the tag: `aa0ab490` | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| M2 | gallery.king7.front | Dec 05 02:31 | `8626f12a0d75075508e33450f837f7e7efe8f7b45e6686dd17b6d2a31765fe75` | `out/work/king7_M/attach/_M2_front_crop.png` | asset commit naming the tag: `680362cc` | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| M3 | gallery.king7.front | Dec 05 02:46 | `90707776bd30e71f3736e99732ea219195e2887a4aadf99930a94589d6a01879` | `out/work/king7_M/attach/_M3_frontcmp.png` | asset commit naming the tag: `bb9b8c84` | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| O1 | gallery.king7.front | Dec 05 05:54 | `70276405eed73da528fa745f4e225f4d41d75bf87ac3e0cf695e12f8834848f5` | none | no asset commit names the tag; nearest asset commits: before `69d44f10` (Dec 05 05:04), after `b0a72471` (Dec 05 06:07) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| OF | gallery.king7.close | Dec 05 06:11 | `9ce99f5e2f1ff746998dfab6e6ac161b33d9824651702b377672e4064a7372ad` | none | no asset commit names the tag; nearest asset commits: before `b0a72471` (Dec 05 06:07), after `ea62859f` (Dec 05 06:32) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| OF | gallery.look | Dec 05 06:15 | `728c2dc6808852f8b8ab2668b436622bd122614450d6993cc1911d7dfed98ea7` | none | no asset commit names the tag; nearest asset commits: before `b0a72471` (Dec 05 06:07), after `ea62859f` (Dec 05 06:32) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| P1 | gallery.king7.close | Dec 05 07:25 | `18b7f38a4ee303b0538191e181edf11e5daaf818a51bcc35449b6917f3e2ec05` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| P1 | gallery.king7.front | Dec 05 07:23 | `29e3b7ca1d06439c8d4eed36e682b50713648409ff558f511b84bf6ac0fe2fd2` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| P1 | gallery.look | Dec 05 07:29 | `221f3e39a1f3c0a1a06a13fbc625be20ea70bb23daffd2276942c23c4df3131d` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE1 | gallery.king7.front | Dec 05 08:22 | `b670d4c6ced0a78fc6c78f7d9f3e88ba33fa9522ae0415465ffea62aa75a261a` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE2 | gallery.king7.front | Dec 05 08:27 | `0950e4778927814f476deaaf89fe9e7e9c177f17e8f28aaf25ede7939eed4632` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE3 | gallery.king7.front | Dec 05 08:34 | `e03fa0dffedea5720be64d8ca2ab819031132f4efab5f71afac1df4adf551cf7` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE4 | gallery.king7.close | Dec 05 08:41 | `1af7a8049261d1825e36f329b8d2a2af21a91c257f74cdd39d2c43bf88a0a9eb` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE4 | gallery.king7.front | Dec 05 08:39 | `6e3ae905302c0792ad1e0ef0c31fa4451d9513432a1f0c13309797de0e53434d` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QE5 | gallery.king7.front | Dec 05 08:46 | `15d7e6512d53bf9d23565edd9af64f211b56e737c564491382fd0d48513cc547` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QF1 | gallery.king7.close | Dec 05 08:56 | `5a91b013437a00277823816e60d03f8751721f68ca7cc85a676641424d1e3832` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QF1 | gallery.king7.front | Dec 05 08:52 | `b32209781491f3a7d290cb0a0d0a97e466ebe59ec4b9de015a147ccc16f0f429` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QTA | gallery.look | Dec 05 09:05 | `6840c8ab30cc1f743b94e8d4899da0c35f9b60723f4d68f728502e99548a24c6` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| QX1 | gallery.king7.front | Dec 05 09:01 | `457b8a376c0f5ff53905b28d1582d35f7cf2cc28e1c44412807edafbff3d9e66` | none | no asset commit names the tag; nearest asset commits: before `422754fb` (Dec 05 08:01), after `23630515` (Dec 05 09:29) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R1 | gallery.king7.close | Dec 05 07:33 | `c19b9308239c2ac50cc51c0d967e6ca01b832b42246018521a3642a4cae12302` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R10 | gallery.king7.front | Dec 05 10:29 | `9232568fe51605d63a1057622bf9c8cb96508d5ccb1d0d1749141d9bb5c977ee` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R11 | gallery.king7.front | Dec 05 10:32 | `061ed2bfd2033e2120926778bc1d0f645d09218b8028d70e89a11d821d260e1c` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R12 | gallery.king7.front | Dec 05 10:44 | `47ff33e5c6552fe507248d0e60fa22b54c143a71183ddbf9f90348f1bde70d94` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R5 | gallery.king7.front | Dec 05 10:04 | `07845daf545320f057208577ade9bd53305180b305c01f9140910d8f3af98af7` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R6 | gallery.king7.front | Dec 05 10:11 | `d228e423b265cc15e0f1ba5576ecb42dac236af10681d0fda4bdb21b8b23fa2a` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R7 | gallery.king7.front | Dec 05 10:16 | `5ac87ccd2e3515650ed3d0cc89d8316f975d3c98699cc7cdd70236879e1052ee` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R8 | gallery.king7.front | Dec 05 10:20 | `a9bc70388234a9177d9eeaf51733c001106d618f45e3c33ef4574e628091b56c` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| R9 | gallery.king7.front | Dec 05 10:24 | `1ba70340ef01def6d55f70987b9e91636af834f62a934d3314422842a018cad0` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| RF | gallery.king7.close | Dec 05 10:38 | `0c4396855348c481f16170cb3f61f4626e0a4b512240b4540331b4e33f60f193` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| RF | gallery.king7.front | Dec 05 10:35 | `a0827e52986a22a60028c3c338de25f8526e885a8702d02bfbaa29e52d120f8e` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| RF | gallery.look | Dec 05 10:41 | `234a7722e472a05cd10add3298e932534a43dd1e11a76c3bfd8d037beb195caf` | none | no asset commit names the tag; nearest asset commits: before `23630515` (Dec 05 09:29), after `abd368e6` (Dec 05 10:57) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S1 | gallery.look | Dec 05 11:13 | `9f5279965b8b017af04adee598349910ef1a8d0554ee9c2fc67359607bf88acd` | none | no asset commit names the tag; nearest asset commits: before `abd368e6` (Dec 05 10:57), after `05f083df` (Dec 05 11:53) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S10 | gallery.king7.front | Dec 05 11:46 | `9d43f1a6eefa57be0f8df1082f0dd3e95cc8949e9120f1a5c7a67ecf1a269abb` | none | no asset commit names the tag; nearest asset commits: before `abd368e6` (Dec 05 10:57), after `05f083df` (Dec 05 11:53) | `xb_S10.txt` (`2f2a18b0`), `xf_S10.txt` (`2f2a18b0`), `xs_S10.txt` (`2f2a18b0`) |
| S11 | gallery.king7.front | Dec 05 11:56 | `ea08f9520c6463bda6dfef6266271eadd489013bb18fd2591701e96b80bc9fbf` | `out/work/king7_S/attach/second/clay_head_S11_TE_front_threequarter.png` | no asset commit names the tag; nearest asset commits: before `05f083df` (Dec 05 11:53), after `c1a6e29e` (Dec 05 12:17) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S13 | gallery.king7.close | Dec 05 12:07 | `b16e1158da1b291c0891138b5e6a141982faf7977029ae68fc520a50809d8073` | none | no asset commit names the tag; nearest asset commits: before `05f083df` (Dec 05 11:53), after `c1a6e29e` (Dec 05 12:17) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S13 | gallery.king7.front | Dec 05 12:04 | `8db2e5f22514393808851742f8b4cbd4dd81e43d5c378c1831eec0d0d98ac006` | none | no asset commit names the tag; nearest asset commits: before `05f083df` (Dec 05 11:53), after `c1a6e29e` (Dec 05 12:17) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S13 | gallery.look | Dec 05 12:13 | `dc2d2d3d100f1329f02266d393a1989939e50931628e3b41197fc51e03302a01` | none | no asset commit names the tag; nearest asset commits: before `05f083df` (Dec 05 11:53), after `c1a6e29e` (Dec 05 12:17) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S2 | gallery.king7.close | Dec 05 11:19 | `fe04804c1ee1ecc0a9a813dbe67f2948a5b0f3aeb1191ae8f0201daf0b40fffd` | none | no asset commit names the tag; nearest asset commits: before `abd368e6` (Dec 05 10:57), after `05f083df` (Dec 05 11:53) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S2 | gallery.king7.front | Dec 05 11:37 | `33dd9203540da3ddc5057ddbc1619616cd0ef4db8863b727db9ce22f968a6e5b` | none | no asset commit names the tag; nearest asset commits: before `abd368e6` (Dec 05 10:57), after `05f083df` (Dec 05 11:53) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| S8 | gallery.king7.front | Dec 05 11:40 | `0f99f67ebd7e94ef2e218caa78743dbfffc49fbf9405ee60d2eb9e686509bc62` | none | no asset commit names the tag; nearest asset commits: before `abd368e6` (Dec 05 10:57), after `05f083df` (Dec 05 11:53) | `xf_S8.txt` (`ce946c0c`) |
| T1 | gallery.king7.front | Dec 05 06:40 | `d8de2a29269026910ffeb66d3dd1bb0b5e5fc77140d07a009ca9b63865db1567` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | `xb_T1.txt` (`9b567620`), `xs_T1.txt` (`9b567620`) |
| T1 | gallery.look | Dec 05 06:46 | `d3767ecd29fcf09ea395297059c4710167de3f1e948c3590dcec4c7999cdbf81` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | `xb_T1.txt` (`9b567620`), `xs_T1.txt` (`9b567620`) |
| T1b | gallery.look | Dec 05 06:52 | `7a6ddf6ab4b8d99fb2e06b30590e92b7be6fc5a5a8f02fba75857d1c79ce278a` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time) |
| T2 | gallery.king7.front | Dec 05 06:56 | `aefea945849e63588513b74b98a44ad46375bbb052f3b20809d9f455bb7c2ba7` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | `xb_T2.txt` (`9b567620`), `xs_T2.txt` (`9b567620`) |
| T20 | gallery.king7.front | Dec 05 13:43 | `943801b8261aaae7b0552cbdff507ca27febea03d32e9bd49bff198a4f6be018` | none | no asset commit names the tag; nearest asset commits: before `c1a6e29e` (Dec 05 12:17), after `417cabcd` (Dec 05 14:21) | `xb_T20.txt` (`00ed63be`), `xf_T20.txt` (`00ed63be`), `xs_T20.txt` (`00ed63be`) |
| T20 | gallery.look | Dec 05 13:50 | `39a9e2173ebc86a270097132338369425c2e01d84dabab751c87fa81096be821` | none | no asset commit names the tag; nearest asset commits: before `c1a6e29e` (Dec 05 12:17), after `417cabcd` (Dec 05 14:21) | `xb_T20.txt` (`00ed63be`), `xf_T20.txt` (`00ed63be`), `xs_T20.txt` (`00ed63be`) |
| T3 | gallery.king7.front | Dec 05 07:02 | `5c54d8213b6dfb60256097269660b006d660e3341bd520da032a223ff870adef` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | `xb_T3.txt` (`9b567620`), `xs_T3.txt` (`9b567620`) |
| T30 | gallery.king7.front | Dec 05 14:02 | `8ce3fda93d86e97f3f311aa26d58154681b6d61bdb028ac95f29e1d3bc220b3a` | none | no asset commit names the tag; nearest asset commits: before `c1a6e29e` (Dec 05 12:17), after `417cabcd` (Dec 05 14:21) | `xb_T30.txt` (`592f4d95`), `xf_T30.txt` (`592f4d95`), `xs_T30.txt` (`592f4d95`) |
| T30 | gallery.look | Dec 05 14:06 | `a291f7df4bd839c6e6ec5ceda2ab7b28069ab7cc12a32a651d4b657704d03a0e` | none | no asset commit names the tag; nearest asset commits: before `c1a6e29e` (Dec 05 12:17), after `417cabcd` (Dec 05 14:21) | `xb_T30.txt` (`592f4d95`), `xf_T30.txt` (`592f4d95`), `xs_T30.txt` (`592f4d95`) |
| T4 | gallery.king7.front | Dec 05 07:11 | `fb66e4e1ebc0559084a3aeca96be4e6512d0c35e5110b26f2cd3c0118902bf5f` | none | no asset commit names the tag; nearest asset commits: before `ea62859f` (Dec 05 06:32), after `422754fb` (Dec 05 08:01) | `xb_T4.txt` (`9b567620`), `xs_T4.txt` (`9b567620`) |

## 4. Sent copies whose bytes equal no original in place

These are the copies in the lead's hands (and here under `attach/`) of pictures whose original under its tag is gone or was never kept under a tag (pairs, clay sheets, crops, earlier passes). Only 2720x1530 film-size files of 3 MB and more are listed one by one; the rest are counted.

| sent copy | bytes | sha256 (first 16) |
|---|---|---|
| `out/work/king7_G/attach/king7_G4_close_beside_T-E.png` | 7140498 | `546c49bfd9e776d2` |
| `out/work/king7_G/attach/king7_G4_look_beside_LOOK.png` | 5693865 | `438473c22dc41e12` |
| `out/work/king7_G/attach/king7_G4_test_beside_S08.png` | 5686657 | `be42bb6c86584681` |
| `out/work/king7_G/attach/king7_G_close_beside_T-E.png` | 7142247 | `91b7fd38a945602b` |
| `out/work/king7_G/attach/king7_G_look_beside_LOOK.png` | 5693654 | `9512d0da7d0ce03f` |
| `out/work/king7_G/attach/king7_G_test_beside_S08.png` | 5686429 | `8728cdedbf6b3b1c` |
| `out/work/king7_H/attach/king7_H5_close_beside_T-E.png` | 7102104 | `3a814070c00fe7c5` |
| `out/work/king7_H/attach/king7_H5_look_beside_LOOK.png` | 5689858 | `949e0e808efcffdc` |
| `out/work/king7_H/attach/king7_H5_test_beside_S08.png` | 5682307 | `ca2268f37995451f` |
| `out/work/king7_I/attach/king7_I_clay_final_TE_level_close_look.png` | 3900611 | `0abbba9d2ffe6062` |
| `out/work/king7_I/attach/king7_I_film_close_TE_passH_I4.png` | 3252921 | `1658a7b5c32e5124` |
| `out/work/king7_J/attach/_J2.png` | 3210355 | `6e0288cb4d88c299` |
| `out/work/king7_J/attach/_J3.png` | 3208685 | `afb300cef90d24e5` |
| `out/work/king7_J/attach/_J4.png` | 3206855 | `71fdaf39767c8fe8` |
| `out/work/king7_J/attach/_J4lt.png` | 3161236 | `6a93128850e3f61f` |
| `out/work/king7_J/attach/_facetex.png` | 3070829 | `3781c86ba85e7853` |
| `out/work/king7_L/attach/Lf_front_TE_film.png` | 3164033 | `1d7f896136663467` |
| `out/work/king7_L/attach/gallery.king7.close.film.2720x1530.passL.png` | 6017670 | `50a4c0c28181feda` |
| `out/work/king7_M/attach/M4_film_front_pair.png` | 3158605 | `04edbeee0c6aeffb` |
| `out/work/king7_M/attach/_M1_frontcmp.png` | 3159609 | `d01ac460d2dd1b53` |
| `out/work/king7_M/attach/_M2_frontcmp.png` | 4482234 | `03ee7e47398c14c0` |
| `out/work/king7_M/attach/_M3_frontcmp.png` | 3158151 | `4dd7a24d6cd41a0a` |
| `out/work/king7_N/attach/final/king7-passN-pair-TE-beside-front-film.png` | 3160908 | `643a7d43bfa755fd` |
| `out/work/king7_N/attach/first/N4_clay_whole_three_TE_N4_passM.png` | 3112242 | `b68ae3f0ed480681` |
| `out/work/king7_O/attach/final/king7_O_front_clay_2720x1530.png` | 3970108 | `6c505dd163a18851` |
| `out/work/king7_O/attach/final/king7_O_head_fists_clay_2720x1530.png` | 4095014 | `3009b4f0cc5be340` |
| `out/work/king7_O/attach/final/king7_O_pair_front_TE_left_film_right.png` | 3159668 | `47798d3c2148d431` |
| `out/work/king7_O/attach/final/king7_O_pair_head_fists_TE_left_film_right.png` | 3289394 | `260fbdf8d28e3bc1` |
| `out/work/king7_O/attach/mid/king7-passO-mid-clay-front-2720x1530.png` | 3970882 | `423f00978ba6672e` |
| `out/work/king7_P/attach/clay1/king7_P_clay_front.png` | 3969856 | `36bba2dfa43e01dd` |
| `out/work/king7_P/attach/final/king7_P_front_clay_2720x1530.png` | 3968346 | `fbfeb83e96fcedd1` |
| `out/work/king7_P/attach/final/king7_P_pair_front_TE_left_film_right.png` | 3162965 | `fd9204755de9ba01` |
| `out/work/king7_Q/attach/clay1/king7_Q_clay_front_2720x1530.png` | 4021082 | `552a395b73cd1717` |
| `out/work/king7_Q/attach/final/king7_Q_front_clay_2720x1530.png` | 4020645 | `e67aeacaaeb007f6` |
| `out/work/king7_R/attach/final/king7_R_front_clay_2720x1530.png` | 4020428 | `b683a2b9156bc346` |
| `out/work/king7_R/attach/first/king7_R_front_clay_arms_2720x1530.png` | 4020583 | `1c56089423a871f1` |
| `out/work/king7_S/attach/final/king7_S_pair_TE_front_2720x1530.png` | 3059028 | `a19fdb4c2ce20420` |
| `out/work/king7_T/attach/final/king7_T_pair_TE_front_2720x1530.png` | 3059828 | `e9b61f5a89be1011` |
| `out/work/king7_U/attach/final/king7_U_pair_TE_front_2720x1530.png` | 3053563 | `7b920572ddc5f5fd` |
| `out/work/king7_goon/attach/king7_C_close_beside_T-E.png` | 7142017 | `a7aaf2ab786ca291` |
| `out/work/king7_goon/attach/king7_C_look_beside_LOOK.png` | 5690081 | `76d178f71a25209d` |
| `out/work/king7_goon/attach/king7_C_test_beside_S08.png` | 5684384 | `93d0f8cbc4a53b5d` |
| `out/work/king7_goon/attach/king7_F_close_beside_T-E.png` | 7142014 | `4c26c5ca60d60c53` |
| `out/work/king7_goon/attach/king7_F_look_beside_LOOK.png` | 5692787 | `716df312c3e338c8` |
| `out/work/king7_goon/attach/king7_F_test_beside_S08.png` | 5687284 | `b6c3e15397ba4cbe` |
| `out/work/king7_r16/attach/king7_r16_t1_close.png` | 5306316 | `3b0da80f8065875c` |
| `out/work/king7_r16/attach/king7_r16_t1_gallery_test.png` | 5452278 | `5391d283e90d92dc` |
| `out/work/king7_r16/attach/king7_r16_t2_close.png` | 5352589 | `c22dc6de25d25585` |
| `out/work/king7_r16_t3/attach/king7_r16_t3_close.png` | 5327835 | `5b75e357db730e06` |
| `out/work/king7_r16_t4/attach/king7_r16_t4_close.png` | 5337647 | `7dfb4efc1552658f` |
| `out/work/king7_r16_t5/attach/king7_r16_t5_close.png` | 5341950 | `1d0221993d9286e6` |

Smaller sent copies not equal to an original in place (clay sheets, pairs, crops): 237.

How a reconstruction of a film still is made (all rows): check out the asset branch at the commit given (or run the chain: `build_king7.py`, `bake_king7.py`, `finish_maps.py`, `bake_king7_light.py` at the scripts commit given, with the env files given, then `mend_tris.py`), then `rm -rf dist && npm run build && npm run dist-check && npm run still -- --view <view> --tier film --size 2720x1530`. The camera is the named view of the table (`gallery.king7.front`, `gallery.king7.close`, `gallery.look`, `gallery.test`, defined in `src/core/engine.ts` at that commit); tier film; size 2720x1530. Inputs besides the nine asset files: the app source of that commit (room, lights, shared surface settings). The file made is a reconstruction.

## 5. Built scenes (`king7_<tag>.blend`)

A built scene is the output of `build_king7.py` before shape, bake and finish (6 to 6.5 MB). Chains whose output shows a kept built scene, by their `.out` file (BUILD-END):

| tag | chain output | built scene now | to rebuild (a reconstruction) |
|---|---|---|---|
| B1 | `out/work/king7_J/chain_B1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| J1 | `out/work/king7_J/J1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| J2 | `out/work/king7_J/J2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| J3 | `out/work/king7_J/J3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| J4 | `out/work/king7_J/J4.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| K1 | `out/work/king7_J/K1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| K2 | `out/work/king7_J/K2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| K3 | `out/work/king7_J/K3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| K4 | `out/work/king7_J/K4.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| L1 | `out/work/king7_J/L1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| L2 | `out/work/king7_J/L2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| L3 | `out/work/king7_J/L3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| M1 | `out/work/king7_J/chain_M1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| M2 | `out/work/king7_J/chain_M2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| M3 | `out/work/king7_J/chain_M3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| M4 | `out/work/king7_J/chain_M4.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| N1 | `out/work/king7_J/chain_N1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| N2 | `out/work/king7_J/chain_N2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| N3 | `out/work/king7_J/chain_N3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| O1 | `out/work/king7_J/chain_O1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| P1 | `out/work/king7_J/chain_P1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| P2 | `out/work/king7_J/chain_P2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| P3 | `out/work/king7_J/chain_P3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| Q1 | `out/work/king7_J/chain_Q1.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| Q2 | `out/work/king7_J/chain_Q2.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| Q3 | `out/work/king7_J/chain_Q3.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| R5 | `out/work/king7_R/chain_R5.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| S11 | `out/work/king7_S/chain_S11.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| S12 | `out/work/king7_S/chain_S12.out` | **missing** | `build_king7.py` with `build_envI.txt` + `xb_S12.txt` (`efe3eb0d`) |
| S13 | `out/work/king7_S/chain_S13.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| S14 | `out/work/king7_S/chain_S14.out` | `out/work/king7_J/king7_S14.blend` (sha256 `c0fdc692423f4d3b`) | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| S7 | `out/work/king7_S/chain_S7.out` | **missing** | `build_king7.py` with `build_envI.txt` as it stood at the scripts commit of that hour |
| T20 | `out/work/king7_T/chain_T20.out` | **missing** | `build_king7.py` with `build_envI.txt` + `xb_T20.txt` (`00ed63be`) |
| T30 | `out/work/king7_T/chain_T30.out` | **missing** | `build_king7.py` with `build_envI.txt` + `xb_T30.txt` (`592f4d95`) |
| T31 | `out/work/king7_T/chain_T31.out` | `out/work/king7_J/king7_T31.blend` (sha256 `9f832582c12b69a0`) | `build_king7.py` with `build_envI.txt` + `xb_T31.txt` (`592f4d95`) |
| U20 | `out/work/king7_U/chain_U20.out` | `out/work/king7_J/king7_U20.blend` (sha256 `9d2617dc5492ab2b`) | `build_king7.py` with `build_envI.txt` + `xb_U20.txt` (`eb85f56b`) |
| U21 | `out/work/king7_U/chain_U21.out` | `out/work/king7_J/king7_U21.blend` (sha256 `b86cec07332c547e`) | `build_king7.py` with `build_envI.txt` + `xb_U21.txt` (`abd5307a`) |
| U22 | `out/work/king7_U/chain_U22.out` | `out/work/king7_J/king7_U22.blend` (sha256 `bca552b19f0e56a3`) | `build_king7.py` with `build_envI.txt` + `xb_U22.txt` (`4da8b6ea`) |

Built scenes in place that no chain output names: `out/work/king7_I/king7_I2.blend`, `out/work/king7_I/king7_I3.blend`, `out/work/king7_I/king7_I4.blend`, `out/work/king7_I/king7_I5.blend`, `out/work/king7_U/king7_U18.blend`, `out/work/king7_U/king7_U7.blend`, `out/work/king7_U/king7_U9.blend`, `out/work/king7_H/king7_h12.blend`, `out/work/king7_H/king7_h15.blend`, `out/work/king7_I/king7_i4.blend`.

UNKNOWN: the exact names of the 31 built scenes I deleted in pass U at about 20:52. I counted them and did not list them. The table above shows by evidence which chain tags once had a kept built scene and have none now; clay-only tries that kept a scene without a chain output cannot be named from the disk.

## 6. Lost films: the revisions that bracket each one (addendum, made Dec 05 22:15 MST)

For each film of part 3: the last commit at or before the film's time and the first one after, on the scripts branch (`agent/king7-mpfb`) and, for the nine asset files, on the asset branch (`agent/king7-rule16-to-bar`). MEASURED from `git log` committer times against the still log's time (to the minute; a film and a commit of the same minute may stand in either order). What this does NOT show: the scripts and the nine files as they lay in the working tree at the film's minute. Between two pushes I changed scripts and re-baked assets, so a film taken between them was made from a state that may be neither revision: for those the exact source state is UNKNOWN and a reconstruction from either bracket is only near. A film whose assets were committed after it unchanged is the one case that can be exact; the inventory cannot prove which those are, the proof would be a reconstruction whose sha256 equals the log's.

Camera for every row: the named view in `src/core/engine.ts` (last change on the asset branch: `72e3bd02` (Dec 05 07:08)) and the placement in `world/layout.json` (last change: `fe980707` (Dec 05 03:51)). Still command: `npm run still -- --view <view> --tier film --size 2720x1530` after `rm -rf dist && npm run build` (size STATED for the films since pass L; the size of each lost file is not in every log: UNKNOWN where the log does not give it).

| tag | view | taken | scripts: last before | scripts: first after | assets: last before | assets: first after |
|---|---|---|---|---|---|---|
| F1 | gallery.king7.front | Dec 05 06:00 | `9df7dec8` (Dec 05 05:58) | `40477092` (Dec 05 06:08) | `69d44f10` (Dec 05 05:04) | `b0a72471` (Dec 05 06:07) |
| F2 | gallery.king7.front | Dec 05 06:05 | `9df7dec8` (Dec 05 05:58) | `40477092` (Dec 05 06:08) | `69d44f10` (Dec 05 05:04) | `b0a72471` (Dec 05 06:07) |
| K5 | gallery.king7.close | Dec 04 23:59 | `71cb7385` (Dec 04 23:53) | `d1226e18` (Dec 05 00:28) | `4c548af4` (Dec 04 23:52) | `23843430` (Dec 05 00:04) |
| M1 | gallery.king7.front | Dec 05 02:22 | `fe03d721` (Dec 05 02:08) | `764a40e0` (Dec 05 02:28) | `aa0ab490` (Dec 05 02:18) | `680362cc` (Dec 05 02:27) |
| M2 | gallery.king7.front | Dec 05 02:31 | `764a40e0` (Dec 05 02:28) | `b7365fd0` (Dec 05 02:41) | `680362cc` (Dec 05 02:27) | `bb9b8c84` (Dec 05 02:41) |
| M3 | gallery.king7.front | Dec 05 02:46 | `b7365fd0` (Dec 05 02:41) | `76d29085` (Dec 05 02:52) | `bb9b8c84` (Dec 05 02:41) | `a5576de1` (Dec 05 02:51) |
| O1 | gallery.king7.front | Dec 05 05:54 | `1c978492` (Dec 05 05:47) | `9df7dec8` (Dec 05 05:58) | `69d44f10` (Dec 05 05:04) | `b0a72471` (Dec 05 06:07) |
| OF | gallery.king7.close | Dec 05 06:11 | `40477092` (Dec 05 06:08) | `142ce6f1` (Dec 05 06:19) | `b0a72471` (Dec 05 06:07) | `ea62859f` (Dec 05 06:32) |
| OF | gallery.look | Dec 05 06:15 | `40477092` (Dec 05 06:08) | `142ce6f1` (Dec 05 06:19) | `b0a72471` (Dec 05 06:07) | `ea62859f` (Dec 05 06:32) |
| P1 | gallery.king7.close | Dec 05 07:25 | `4795b082` (Dec 05 07:14) | `300acf91` (Dec 05 07:30) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| P1 | gallery.king7.front | Dec 05 07:23 | `4795b082` (Dec 05 07:14) | `300acf91` (Dec 05 07:30) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| P1 | gallery.look | Dec 05 07:29 | `4795b082` (Dec 05 07:14) | `300acf91` (Dec 05 07:30) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| QE1 | gallery.king7.front | Dec 05 08:22 | `ea17aaba` (Dec 05 08:02) | `da35ad3b` (Dec 05 08:27) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QE2 | gallery.king7.front | Dec 05 08:27 | `da35ad3b` (Dec 05 08:27) | `b1067e6d` (Dec 05 08:40) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QE3 | gallery.king7.front | Dec 05 08:34 | `da35ad3b` (Dec 05 08:27) | `b1067e6d` (Dec 05 08:40) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QE4 | gallery.king7.close | Dec 05 08:41 | `b1067e6d` (Dec 05 08:40) | `c3581abc` (Dec 05 08:59) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QE4 | gallery.king7.front | Dec 05 08:39 | `da35ad3b` (Dec 05 08:27) | `b1067e6d` (Dec 05 08:40) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QE5 | gallery.king7.front | Dec 05 08:46 | `b1067e6d` (Dec 05 08:40) | `c3581abc` (Dec 05 08:59) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QF1 | gallery.king7.close | Dec 05 08:56 | `b1067e6d` (Dec 05 08:40) | `c3581abc` (Dec 05 08:59) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QF1 | gallery.king7.front | Dec 05 08:52 | `b1067e6d` (Dec 05 08:40) | `c3581abc` (Dec 05 08:59) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QTA | gallery.look | Dec 05 09:05 | `c3581abc` (Dec 05 08:59) | `c9519b22` (Dec 05 09:11) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| QX1 | gallery.king7.front | Dec 05 09:01 | `c3581abc` (Dec 05 08:59) | `c9519b22` (Dec 05 09:11) | `422754fb` (Dec 05 08:01) | `23630515` (Dec 05 09:29) |
| R1 | gallery.king7.close | Dec 05 07:33 | `300acf91` (Dec 05 07:30) | `074d2607` (Dec 05 07:39) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| R10 | gallery.king7.front | Dec 05 10:29 | `858d705f` (Dec 05 10:25) | `ac5cf103` (Dec 05 10:33) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R11 | gallery.king7.front | Dec 05 10:32 | `858d705f` (Dec 05 10:25) | `ac5cf103` (Dec 05 10:33) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R12 | gallery.king7.front | Dec 05 10:44 | `ac5cf103` (Dec 05 10:33) | `99357abb` (Dec 05 10:45) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R5 | gallery.king7.front | Dec 05 10:04 | `d3f5ec59` (Dec 05 09:58) | `89db42b6` (Dec 05 10:06) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R6 | gallery.king7.front | Dec 05 10:11 | `89db42b6` (Dec 05 10:06) | `858d705f` (Dec 05 10:25) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R7 | gallery.king7.front | Dec 05 10:16 | `89db42b6` (Dec 05 10:06) | `858d705f` (Dec 05 10:25) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R8 | gallery.king7.front | Dec 05 10:20 | `89db42b6` (Dec 05 10:06) | `858d705f` (Dec 05 10:25) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| R9 | gallery.king7.front | Dec 05 10:24 | `89db42b6` (Dec 05 10:06) | `858d705f` (Dec 05 10:25) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| RF | gallery.king7.close | Dec 05 10:38 | `ac5cf103` (Dec 05 10:33) | `99357abb` (Dec 05 10:45) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| RF | gallery.king7.front | Dec 05 10:35 | `ac5cf103` (Dec 05 10:33) | `99357abb` (Dec 05 10:45) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| RF | gallery.look | Dec 05 10:41 | `ac5cf103` (Dec 05 10:33) | `99357abb` (Dec 05 10:45) | `23630515` (Dec 05 09:29) | `abd368e6` (Dec 05 10:57) |
| S1 | gallery.look | Dec 05 11:13 | `992aa31a` (Dec 05 10:57) | `5287affe` (Dec 05 11:29) | `abd368e6` (Dec 05 10:57) | `05f083df` (Dec 05 11:53) |
| S10 | gallery.king7.front | Dec 05 11:46 | `ce946c0c` (Dec 05 11:38) | `2f2a18b0` (Dec 05 11:47) | `abd368e6` (Dec 05 10:57) | `05f083df` (Dec 05 11:53) |
| S11 | gallery.king7.front | Dec 05 11:56 | `2f2a18b0` (Dec 05 11:47) | `efe3eb0d` (Dec 05 12:04) | `05f083df` (Dec 05 11:53) | `c1a6e29e` (Dec 05 12:17) |
| S13 | gallery.king7.close | Dec 05 12:07 | `efe3eb0d` (Dec 05 12:04) | `171112e1` (Dec 05 12:27) | `05f083df` (Dec 05 11:53) | `c1a6e29e` (Dec 05 12:17) |
| S13 | gallery.king7.front | Dec 05 12:04 | `efe3eb0d` (Dec 05 12:04) | `171112e1` (Dec 05 12:27) | `05f083df` (Dec 05 11:53) | `c1a6e29e` (Dec 05 12:17) |
| S13 | gallery.look | Dec 05 12:13 | `efe3eb0d` (Dec 05 12:04) | `171112e1` (Dec 05 12:27) | `05f083df` (Dec 05 11:53) | `c1a6e29e` (Dec 05 12:17) |
| S2 | gallery.king7.close | Dec 05 11:19 | `992aa31a` (Dec 05 10:57) | `5287affe` (Dec 05 11:29) | `abd368e6` (Dec 05 10:57) | `05f083df` (Dec 05 11:53) |
| S2 | gallery.king7.front | Dec 05 11:37 | `5287affe` (Dec 05 11:29) | `ce946c0c` (Dec 05 11:38) | `abd368e6` (Dec 05 10:57) | `05f083df` (Dec 05 11:53) |
| S8 | gallery.king7.front | Dec 05 11:40 | `ce946c0c` (Dec 05 11:38) | `2f2a18b0` (Dec 05 11:47) | `abd368e6` (Dec 05 10:57) | `05f083df` (Dec 05 11:53) |
| T1 | gallery.king7.front | Dec 05 06:40 | `a73ad9c6` (Dec 05 06:33) | `6bce9f77` (Dec 05 06:44) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| T1 | gallery.look | Dec 05 06:46 | `6bce9f77` (Dec 05 06:44) | `9c940b04` (Dec 05 06:58) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| T1b | gallery.look | Dec 05 06:52 | `6bce9f77` (Dec 05 06:44) | `9c940b04` (Dec 05 06:58) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| T2 | gallery.king7.front | Dec 05 06:56 | `6bce9f77` (Dec 05 06:44) | `9c940b04` (Dec 05 06:58) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| T20 | gallery.king7.front | Dec 05 13:43 | `00ed63be` (Dec 05 13:35) | `592f4d95` (Dec 05 14:25) | `c1a6e29e` (Dec 05 12:17) | `417cabcd` (Dec 05 14:21) |
| T20 | gallery.look | Dec 05 13:50 | `00ed63be` (Dec 05 13:35) | `592f4d95` (Dec 05 14:25) | `c1a6e29e` (Dec 05 12:17) | `417cabcd` (Dec 05 14:21) |
| T3 | gallery.king7.front | Dec 05 07:02 | `9c940b04` (Dec 05 06:58) | `c33906e6` (Dec 05 07:08) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |
| T30 | gallery.king7.front | Dec 05 14:02 | `00ed63be` (Dec 05 13:35) | `592f4d95` (Dec 05 14:25) | `c1a6e29e` (Dec 05 12:17) | `417cabcd` (Dec 05 14:21) |
| T30 | gallery.look | Dec 05 14:06 | `00ed63be` (Dec 05 13:35) | `592f4d95` (Dec 05 14:25) | `c1a6e29e` (Dec 05 12:17) | `417cabcd` (Dec 05 14:21) |
| T4 | gallery.king7.front | Dec 05 07:11 | `c33906e6` (Dec 05 07:08) | `4795b082` (Dec 05 07:14) | `ea62859f` (Dec 05 06:32) | `422754fb` (Dec 05 08:01) |

Rows: 53.
