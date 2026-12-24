#!/bin/bash
# Job 494yp (measure only): the first Treasury approach on Hands' 494yf (ed9c8ad7) against the 123rd (c06888d3),
# same drive, same conditions, each once, in the software headset (iwer, Quest 3 emulated, both eyes, controllers).
# Not a physical Quest. Nothing under src/ is touched; the builds are made beside the clone and never merged.
#
#   pair-494yp.sh build            builds both commits with the private sound store (audio/private at 8929a36) as
#                                  overlays yp-123 and yp-494yf and prints the code of each build
#   pair-494yp.sh local [tag]      software drawing on this machine, one run after the other, 2,400 s limit each
#   pair-494yp.sh t4 [tag]         the same pair on a cloud T4 (hardware drawing), 2,400 s limit each; only when
#                                  the lead has said the GPU may be called
#   pair-494yp.sh table [tag]      the tables of the pair from the result files (local folders, or T4 json if there)
#
# The drive, the switches and the overlays are the same for local and t4; only DTE_DRAW and the machine differ.
cd "$(dirname "$0")/../.." || exit 1
T=tools/measure-494xa; W=out/work/494xa
C123=c06888d3c977a4108dc9359ea08a414bb18f2911
CYF=ed9c8ad7c1e65513ad6e4c61276f4b790dbf4f23
DRIVE=tools/emulator-full-playthrough-494tc-walltorches.generated.mjs
SWITCHES="DTE_CAUSE=1 DTE_DRIVE_TREASURY=1 DTE_DRIVE_JEWEL=1 DTE_DRIVE_END_AFTER_TREASURY=1"
LIMIT=2400
mode="${1:-}"; tag="${2:-1}"
case "$mode" in
  build)
    bash $T/build-overlay.sh $C123 yp-123 > $W/build-yp-123.log 2>&1; grep -E 'sound store|built dist|sound packs|codeHash|files in' $W/build-yp-123.log
    bash $T/build-overlay.sh $CYF yp-494yf > $W/build-yp-494yf.log 2>&1; grep -E 'sound store|built dist|sound packs|codeHash|files in' $W/build-yp-494yf.log
    ;;
  local)
    [ -f "$DRIVE" ] || node $T/make-torch-drive.mjs
    for b in 123 494yf; do
      label="sw-yp-$b-controller-320-$tag"
      bash $T/local-overlay.sh yp-$b
      echo "$label start $(TZ=America/Denver date '+%-I:%M:%S %p %Z'), limit $LIMIT s"
      env DTE_DRAW=software $SWITCHES timeout $LIMIT node $T/run-with-probe.mjs "$label" "$DRIVE" controller > "$W/$label.log" 2>&1
      echo "$label end $(TZ=America/Denver date '+%-I:%M:%S %p %Z'), exit $?"
    done
    bash $T/local-overlay.sh 121
    ;;
  t4)
    # One try only (ruling 538wq): if the first call brings no call id, its text is printed and nothing more is sent.
    for b in 123 494yf; do
      label="gpu-yp-$b-controller-320-$tag"
      bash $T/submit.sh "$label" "$DRIVE" controller "DTE_DRAW=gl-egl,${SWITCHES// /,},DTE_OVERLAY=yp-$b" $LIMIT
      if ! grep -q "fc-[0-9A-Z]" "$W/gpu/submit-$label.log"; then echo "REFUSED OR NO CALL ID for $label; nothing more sent. The text:"; cat "$W/gpu/submit-$label.log"; exit 3; fi
    done
    ;;
  table)
    legs=(); for b in 123 494yf; do
      if [ -s "$W/gpu/gpu-yp-$b-controller-320-$tag.json" ]; then legs+=("$b (T4)=$W/gpu/gpu-yp-$b-controller-320-$tag.json"); else legs+=("$b (software)=$W/sw-yp-$b-controller-320-$tag"); fi
    done
    python3 $T/crossing_table.py 100000 --legs "${legs[@]}"
    python3 $T/light_count.py --names $W/gpu/gpu-494xw-use-tc-treasury-setback-320-x1.json "${legs[@]}"
    ;;
  *) echo "usage: pair-494yp.sh build | local [tag] | t4 [tag] | table [tag]"; exit 2;;
esac
