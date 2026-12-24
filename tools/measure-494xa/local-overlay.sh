#!/usr/bin/env bash
# Job 494xa (measure only): lays one candidate's changed dist/ files over the local 121st dist/ (or puts the 121st's
# own page back), the same way job_run.py does on the GPU machine, for runs on this machine. Nothing under src/.
# Usage: tools/measure-494xa/local-overlay.sh <overlay name | 121>
set -euo pipefail
cd "$(dirname "$0")/../.."
BASE=out/work/494xa/base-121
if [ ! -d "$BASE" ]; then mkdir -p "$BASE"; cp dist/index.html dist/build-record.json "$BASE"/; fi
cp "$BASE"/index.html "$BASE"/build-record.json dist/
if [ "${1:-121}" != "121" ]; then tar -C . -xf "out/work/494xa/overlays/$1.tar"; fi
node -e "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,localStamp:j.codeHash}))})"
grep -o 'assets/index-[A-Za-z0-9_-]*\.js' dist/index.html | sort -u
