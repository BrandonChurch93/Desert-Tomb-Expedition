#!/bin/sh
# Plumbing tests with the thinned files (one splat in ten). One job at a time: software rendering uses every core.
cd "$(dirname "$0")/.."
export SMALL=1 SETTLE=60
node tests/stats.test.mjs > evidence/stats-test.log 2>&1
STAGE_SECONDS=3 W=640 H=360 TAG=flat-thinned node tests/run-flat.mjs > evidence/flat-thinned.log 2>&1
STAGE_SECONDS=3 W=640 H=320 TAG=vr-thinned node tests/run-vr.mjs > evidence/vr-thinned.log 2>&1
node tests/run-frame.mjs > evidence/frame.log 2>&1
STAGES=S4 STAGE_SECONDS=45 TAG=look-thinned node tests/look.mjs > evidence/look-thinned-S4.log 2>&1
