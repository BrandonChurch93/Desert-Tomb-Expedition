#!/bin/bash
# Order 344: ONE controllers walk (mode main301) on CPU at 320x180 against a prebuilt dist served elsewhere (DTE_URL).
# Run from a folder that holds tools/ (this branch's tools), config/, world/, src/core/config-rules.mjs and node_modules
# (playwright-core, iwer 2.9.2). tools/lib/serve.mjs is replaced by tools/walk-344/serve-stub.mjs so nothing is built.
# Usage: DTE_URL=http://127.0.0.1:<port>/ DTE_OUT=<folder with one sub-folder for stills> tools/walk-344/run-walk-344.sh
set -e
cp tools/walk-344/serve-stub.mjs tools/lib/serve.mjs
node tools/measure-494xa/make-torch-drive.mjs
node tools/measure-494xa/make-places-296.mjs main301
node tools/walk-344/make-walk-344.mjs
exec node tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller
