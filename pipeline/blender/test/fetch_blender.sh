#!/usr/bin/env bash
# Fetches the build's Blender (4.5.17 LTS, Linux) into .tools/ and checks its sha256.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
NAME=blender-4.5.17-linux-x64
SHA=b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d
mkdir -p "$REPO/.tools"; cd "$REPO/.tools"
if [ -x "$NAME/blender" ]; then echo "have $NAME"; exit 0; fi
for URL in \
  "https://mirrors.ocf.berkeley.edu/blender/release/Blender4.5/$NAME.tar.xz" \
  "https://ftp.nluug.nl/pub/graphics/blender/release/Blender4.5/$NAME.tar.xz"; do
  if curl -fsSL -o "$NAME.tar.xz" "$URL"; then
    if echo "$SHA  $NAME.tar.xz" | sha256sum -c -; then break; fi
  fi
  rm -f "$NAME.tar.xz"
done
[ -f "$NAME.tar.xz" ] || { echo "could not fetch a Blender whose sha256 matches"; exit 1; }
tar xf "$NAME.tar.xz" && rm "$NAME.tar.xz"
"$NAME/blender" -b --version | head -1
