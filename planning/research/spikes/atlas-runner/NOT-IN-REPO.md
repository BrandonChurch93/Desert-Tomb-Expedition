# Files of this tool that are not in the repo

- schemas/*.openapi.json: the request and response formats saved from World Labs' public reference pages. They are World Labs' text, so they are not copied into a public repo. Fetch them again with `python3 extract_schemas.py` (free, no key). `schemas/INDEX.json` lists the page addresses and when they were read. The tool stops with a plain message if they are missing.
- docs_cache/: copies of the World Labs documentation pages that were read. Same reason. The addresses are in RESULTS.md.
- Sample splat files (*.spz) and every picture made from them: no licence is stated for the World Labs sample kitchen, so the splat is test material only and pictures made from it stay off this public repo. They are kept on the manager's machine as test evidence.
- runs/score_kitchen_proof/sheet.jpg: the score sheet of the proof run, 4144x1686: the Gallery of Kings picture, the kitchen drawn from an invented camera, the two at half strength each, the kitchen from 1 m to the right and from 2 m forward. Kept outside the repo. It was in this repo until Dec 2, 2026 and is still in its history. score.json, cameras.json and render_log.json of the run are here.
- runs/score_kitchen_selfcheck/sheet.jpg: the same sheet with the proof run's own render given as the picture (mean difference 0.00). Kept outside the repo, likewise. Its score.json, cameras.json and render_log.json are here.
- runs/dryrun/ apart from its log, plan and sheet: every other file there is rebuilt by `bash dryrun.sh` in about 20 seconds.
- runs/rt1/ is kept in the Desert repo only, because it holds a copy of a Desert picture.
- __pycache__ folders.
