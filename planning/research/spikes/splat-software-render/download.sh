#!/usr/bin/env bash
# Downloads the public sample splat files used by the test into ./splats
set -e
mkdir -p splats && cd splats
dl() { [ -f "$2" ] || curl -fL --retry 2 -o "$2" "$1"; }
# World Labs Marble example exports (docs.worldlabs.ai/marble/export/specs)
dl https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_500k.spz kitchen_500k.spz
dl https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_2m.spz kitchen_2m.spz
dl https://wlt-ai-cdn.art/example_exports/narrow_european_cobblestone_lane/narrow_european_cobblestone_lane_2m.spz lane_2m.spz
# Spark examples (github.com/sparkjsdev/spark examples/assets.json)
dl https://sparkjs.dev/assets/splats/snow-street.spz snow-street.spz
ls -l
