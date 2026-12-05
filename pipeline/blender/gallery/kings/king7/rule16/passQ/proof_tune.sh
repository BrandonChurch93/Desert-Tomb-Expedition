#!/bin/bash
# pass Q, the ruling's proof: for every slot but right_1, the tune key and the shader text that applyKingSatinGold makes are equal
# between the file as it stood before pass Q (git: $1, default origin/main) and the file as it stands now. This code has no
# uniforms of its own: every number of a tune is written into the shader's text, so equal text = equal numbers.
cd /home/user/workspace/dte; D=out/work/king7_Q/proof; REF=${1:-origin/main}
mkdir -p $D/before/world/gallery/kings $D/before/world/gallery
git show $REF:src/world/gallery/kings/surface.ts | sed "s#'../lighting'#'$PWD/src/world/gallery/lighting'#" > $D/surface_before.ts
npx esbuild $D/surface_before.ts --bundle --format=esm --platform=node --outfile=$D/before.mjs --log-level=error --loader:.json=json
npx esbuild src/world/gallery/kings/surface.ts --bundle --format=esm --platform=node --outfile=$D/after.mjs --log-level=error --loader:.json=json
node out/work/king7_Q/proof_tune.mjs $REF
