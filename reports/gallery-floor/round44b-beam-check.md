# Beam-Only Matched Installation Check (`e149f3fd` vs `70abc357`)

- Timestamp: `09:00 PM MST`
- Exact trees verified in disposable worktree `/tmp/r44b-beam-check` (removed immediately after capture), zero overrides, default `gallery.look` six-lit state, `--tier film` (2720x1530, 16 samples):
  - **Baseline (`e149f3fd`)**:
    - `npm run build`: PASS (`20.4 s`, code `b2ff4664019c`)
    - `npm run dist-check`: PASS (378 files, 401,203,928 bytes, 0 forbidden strings, 0 disallowed hosts)
    - Capture (`gallery.look.film.2720x1530.png`): `178.73 s` (load `7.06 s`), code `b2ff4664019cd0d5c4bd713f3e9b26c30173b5b93ba2265e7aef1b03a93ba7c1`
    - Unmarked copy: `out/work/gallery_weathering_r44b/attach/beam_check_before_e149f3fd.png`
      - file sha256: `592710d0b492eaab53fe9ad9ba6e75bde02866e6df57f16dba8e6e5ceccb8401`
      - pixels sha256: `6940d177318cf66e97ed1057af4996f70c07fb203a462b8f8206ca09442f806f`
  - **Candidate (`70abc357`)**:
    - `npm run build`: PASS (`20.9 s`, code `f1aa9e946049`)
    - `npm run dist-check`: PASS (378 files, 399,240,257 bytes, 0 forbidden strings, 0 disallowed hosts)
    - Capture (`gallery.look.film.2720x1530.png`): `177.26 s` (load `7.50 s`), code `f1aa9e946049eff69d06c67ece0c51b98bc0274666b7e84804386cd486431103`
    - Unmarked copy: `out/work/gallery_weathering_r44b/attach/beam_check_candidate_70abc357.png`
      - file sha256: `b726e76ca784849463db770b941dbe0d8e69d264d1ce241d169c50a04a441893`
      - pixels sha256: `70e3f1f50da7990d7e22c78f1108767bf0ed4823a653a92cef6954fc2ebea7ae`
  - **Overhead stone comparison (native scale `x=460..2260, y=0..560`, `e149f3fd` left vs `70abc357` right)**:
    - Unmarked copy: `out/work/gallery_weathering_r44b/attach/beam_check_overhead_e149f3fd_vs_70abc357.png`
      - file sha256: `ea9accdd36e06a10054e84af85950e2dc9ef7a165df1c4f534b5d1ccc3a753e4`

## Visual Result (Actual Trees)
- Left (`e149f3fd`): flat smooth soffit and blue-bordered inner beam faces.
- Right (`70abc357`): carved 43B coffered stone beam with stepped inner architrave/cornice; blue stripes removed, though the new red panels repeat and draw more attention than in `LOOK`. All other scene inputs (stars, pillars, murals, lights, kings, floor, placements) were unchanged, though not all other image pixels were bit-identical: at max RGB difference >= 8, 346,574 of 354,743 changed pixels lie in the top 560 rows, and 2,385 also change in the lower half (cause not isolated). (Note: our ongoing 44B branch further darkens and removes the reddish glow and repeated panel boxes from the beams so they retreat into shadow like `LOOK`.)
