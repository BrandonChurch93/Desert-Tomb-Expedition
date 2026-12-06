| Asked (round 33 brief, 9:46 AM MT) | Done | Where |
|---|---|---|
| Save the brief word for word under `out/work/`, re-read it whole after a memory cut | Saved before anything else; re-read whole after the cut at 10:05 | `out/work/king1/brief-king1-33-round33.md` (git-ignored) |
| Never draw a grid, cells, numbers, rulers or lines on a picture or render; measure from `world/layout.json` and the scene by code; compare side by side, unmarked | Nothing drawn on any picture; all measures by code from the model through each still's own camera; proofs are whole native frames side by side with a plain gap | `seen33.py`, `hide33.py`, `meas33.py`, `cells33.py` in `round33-logs/` |
| Isolate the far hand at the rod | By geometry: what the unforced eye sees of the far hand's own pieces, what hides the rest, where the eye stands in the hand's own frame; then on the stills | notes below, `r33_seen_sweep.json`, `F3_seen.json`, `r33_fist*.json` |
| Correct the form if it still disappears when passing or turning | It did (best R32). One candidate F: the far hand only, laid anew by `handbuild_king1.py` with three new parameters; steps F1, F2 kept as failures | `pipeline/kings/king1/handbuild_king1.py`, `F1_*`, `F2_*`, `F3_*` logs |
| Preserve the near hand and face | Near hand, face and every point outside the far hand's box equal to best R32's shape (4272 of 39166 points differ, all in that box); near-hand map texels differing 0 | `F3_graft.log`, `F3M2_eq_to_WH3eM2.json`, `r33_maps_TdFd.json` |
| Compare unchanged installed R25, best R32 and the one new candidate from the same unforced player-eye views | Four views (passing p1, p2; turning t1, t2), film tier, 1360 x 765, one camera script for all three states | proof ref, `cams33.mjs`, `still_*.json` |
| Keep failed clay and gold views | R32's far hand as it fails; F under its sheet where it still recedes; F under the untreated sheet; clay for all three | proof ref, notes |
| Use the approved DS K1 and `kit/04-LOOK.md` | Both read (read only) and referred to in the notes | notes |
| No acceptance or change to main, no Blender script on main | Nothing installed; own branch only; numpy tools, no `bpy` import | gates section |
| 120 minutes; checkpoint own branch every 20; return what exists at limit | Checkpoints mailed 10:01, 10:17 and after | commits list |
| No audio, full film, deployment or references edits | None | - |
| Check staged names/bytes; fetch/merge before push; no rebase/force; co-author line once | Every commit through `gitpush33.sh` (staged list with bytes logged; main fetched alone and merged if moved; plain push) | `r33_staged.log` |
