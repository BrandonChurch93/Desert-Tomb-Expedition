#!/bin/bash
# Job 494xa, ruling 538wt (measure only): ONE send to the cloud T4, of up to four runs of the Treasury crossing drive
# (16 wall torches lit, Treasury visit with the jewel, controllers, both eyes, 320x180, hardware drawing).
# The software headset (iwer, Quest 3 emulated); not a physical Quest; a T4 is not the chip of a Quest 3.
# Each run carries its own limit. If a call brings no call id, its text is printed and nothing more is sent.
# The same drive and switches as pair-494yp.sh; only the overlay (which build) differs per run.
#   t4-send.sh "<label>=<overlay>[=<limit s>]" ...        (at most 4)
#   then: fetch-many.sh <timeout> '<label regex>' and crossing_rows.py for the tables
cd "$(dirname "$0")/../.." || exit 1
T=tools/measure-494xa; W=out/work/494xa
DRIVE=tools/emulator-full-playthrough-494tc-walltorches.generated.mjs
SWITCHES="DTE_CAUSE=1,DTE_DRIVE_TREASURY=1,DTE_DRIVE_JEWEL=1,DTE_DRIVE_END_AFTER_TREASURY=1"
[ $# -ge 1 ] && [ $# -le 4 ] || { echo "usage: t4-send.sh \"<label>=<overlay>[=<limit s>]\" ... (1 to 4 runs)"; exit 2; }
for a in "$@"; do
  IFS== read -r label overlay limit <<< "$a"
  [ -s "$W/overlays/$overlay.tar" ] || { echo "no overlay $overlay; nothing sent for $label and after"; exit 2; }
  [ -e "$W/gpu/$label.json" ] || grep -q "^- $label: call fc-" $W/NOTES.md && { echo "$label was sent before; nothing sent for it and after"; exit 2; }
done
for a in "$@"; do
  IFS== read -r label overlay limit <<< "$a"
  bash $T/submit.sh "$label" "$DRIVE" controller "DTE_DRAW=gl-egl,$SWITCHES,DTE_OVERLAY=$overlay" "${limit:-2400}"
  if ! grep -q "fc-[0-9A-Z]" "$W/gpu/submit-$label.log"; then echo "REFUSED OR NO CALL ID for $label; nothing more sent. The text:"; cat "$W/gpu/submit-$label.log"; exit 3; fi
done
