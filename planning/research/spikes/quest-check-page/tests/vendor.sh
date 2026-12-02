#!/usr/bin/env bash
# Copies the built library files from node_modules into site/vendor (run after npm install).
set -euo pipefail
cd "$(dirname "$0")/.."
V=site/vendor
mkdir -p "$V"
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js "$V/"
mkdir -p "$V/addons/postprocessing"
cp node_modules/three/examples/jsm/postprocessing/Pass.js "$V/addons/postprocessing/"   # Spark imports this one add-on file
cp node_modules/three/LICENSE "$V/LICENSE-three.txt"
cp node_modules/@sparkjsdev/spark/dist/spark.module.js "$V/"
cp node_modules/@sparkjsdev/spark/LICENSE "$V/LICENSE-spark.txt"
node -e '
const t=require("./node_modules/three/package.json").version, s=require("./node_modules/@sparkjsdev/spark/package.json").version;
require("fs").writeFileSync("site/vendor/versions.js", `// Written by tests/vendor.sh\nexport const THREE_VERSION = "${t}";\nexport const SPARK_VERSION = "${s}";\n`);
' --input-type=commonjs
ls -la "$V"
