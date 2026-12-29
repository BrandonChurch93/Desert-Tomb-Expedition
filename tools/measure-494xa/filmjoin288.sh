#!/bin/bash
# Job 494xa, LIST 288: sends the join of take 288 (base take 249b, pieces 6 and 29 new) ONCE with the film's tools carry named through DTE_APP_TOOLS (no swap of app-tools.tar, so a walk's swap may stay open).
D=/home/user/workspace/dte; W=$D/out/work/494xa; name=film27c; label=film-288-join
cd "$D" || exit 1
[ -s "$W/overlays/$name.tar" ] && [ -s "$W/rw-$name/app-tools-$name.tar" ] || { echo "STOP: no build $name"; exit 1; }
[ "$(sha256sum $W/overlays/film-preview-197.sh | cut -c1-16)" = 42891f8b93279e10 ] || { echo "STOP: wrapper is not the mailed one"; exit 1; }
[ -e "$W/gpu/submit-$label.log" ] && { echo "SKIP $label: already sent once (never a second copy)"; exit 1; }
echo "carry $(sha256sum $W/rw-$name/app-tools-$name.tar | cut -c1-16)"
DTE_APP_TOOLS="$W/rw-$name/app-tools-$name.tar" timeout 400 tools/measure-494xa/submit-film.sh join "$label" "$name" 3300 "--local-disk --take-id=288 --base-take=/results/film-preview-249b --base-skip=6,29 --join-flags=--mixed-code --cap-small-mb=45"
echo "SENT $(TZ=America/Denver date '+%-I:%M:%S %p %Z') $label: $(grep -o 'fc-[0-9A-Z]*' "$W/gpu/submit-$label.log" | head -1) $(grep -o 'ap-[0-9A-Za-z]*' "$W/gpu/submit-$label.log" | tail -1)"
