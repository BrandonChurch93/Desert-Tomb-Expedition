# Files of this tool that are not in the repo

- schemas/*.openapi.json: the request and response formats saved from World Labs' public reference pages. They are World Labs' text, so they are not copied into a public repo. Fetch them again with `python3 extract_schemas.py` (free, no key). `schemas/INDEX.json` lists the page addresses and when they were read. The tool stops with a plain message if they are missing.
- docs_cache/: copies of the World Labs documentation pages that were read. Same reason. The addresses are in RESULTS.md.
- Sample splat files (*.spz) and full-size renders of them: the sample kitchen's reuse licence is unchecked, so the splat is test material only and stays off the repo. The small sheets made from it are kept as evidence of the tests.
- runs/dryrun/ apart from its log, plan and sheet: every other file there is rebuilt by `bash dryrun.sh` in about 20 seconds.
- runs/rt1/ is kept in the Desert repo only, because it holds a copy of a Desert picture.
- __pycache__ folders.
