#!/bin/bash
# Job 494xa, ruling 538wt (measure only): ONE send to the cloud T4, of up to four runs of the Treasury crossing drive
# (16 wall torches lit, Treasury visit with the jewel, controllers, both eyes, 320x180, hardware drawing).
# The software headset (iwer, Quest 3 emulated); not a physical Quest; a T4 is not the chip of a Quest 3.
# Each run carries its own limit. If a call brings no call id, its text is printed and nothing more is sent.
# The same drive and switches as pair-494yp.sh; only the overlay (which build) differs per run.
#   t4-send.sh "<label>=<overlay or tree>[=<limit s>[=steady|steady+sweep|steady+fl0|crossing+fl0]]" ...        (at most 4)
# A run marked "steady" (ruling 538wz item 3) is the same walk at 3360x1760 with the frame cap off and the GPU timer
# query on, standing still for 15 s at the camp (torch not lit, then lit), in the Tomb Front court facing the door, at
# the top of the Entry Ramp and inside the Treasury (hold_table.py reads it). It is not a crossing row.
#   then: fetch-many.sh <timeout> '<label regex>' and crossing_rows.py for the tables
cd "$(dirname "$0")/../.." || exit 1
T=tools/measure-494xa; W=out/work/494xa
DRIVE=tools/emulator-full-playthrough-494tc-walltorches.generated.mjs
SWITCHES="DTE_CAUSE=1,DTE_DRIVE_TREASURY=1,DTE_DRIVE_JEWEL=1,DTE_DRIVE_END_AFTER_TREASURY=1"
STEADY="DTE_SIZE=3360x1760,DTE_UNCAPPED=1,DTE_SPLIT=query,DTE_NO_FRAME_CLEAR=1,DTE_GPU_UTIL=1,DTE_DRIVE_HOLDS=15,DTE_DRIVE_TREASURY=1,DTE_DRIVE_JEWEL=1,DTE_DRIVE_TREASURY_HOLD=15,DTE_DRIVE_END_AFTER_TREASURY=1"
# "steady+sweep" (ruling 538xg items 5 and 6): the steady run, and after it on the same machine sweep-view.mjs: the view
# from the Gallery's entry door facing north, each thing that is drawn though not in view hidden in turn.
SWEEP="DTE_THEN=tools/measure-494xa/sweep-view.mjs,DTE_VIEW_S=15,DTE_SWEEP_S=2.5"
# "steady+fl0" and "crossing+fl0" (ruling 538xi item 3, both states of Hands' re-cut): the run as it is (the page's
# default: one fixed light count of 14), and after it on the same machine the same drive again with ?fixedLights=0 in
# the page's address (the 125th's per-room counts). The second part is returned under "then".
FL0="DTE_THEN=$DRIVE,DTE_THEN_KEEP=1,DTE_THEN_QUERY=fixedLights=0"
# <overlay> may also name a whole tree made by build-tree.sh (overlays/<name>.sha256 beside the tar): then dist/ on the
# T4 is made equal, file for file, to the dist/ of a real checkout and checked there by sha256 (DTE_TREE).
[ $# -ge 1 ] && [ $# -le 4 ] || { echo "usage: t4-send.sh \"<label>=<overlay>[=<limit s>[=steady]]\" ... (1 to 4 runs)"; exit 2; }
for a in "$@"; do
  IFS== read -r label overlay limit kind <<< "$a"
  [ -s "$W/overlays/$overlay.tar" ] || { echo "no overlay $overlay; nothing sent for $label and after"; exit 2; }
  [ -e "$W/gpu/$label.json" ] || grep -q "^- $label: call fc-" $W/NOTES.md && { echo "$label was sent before; nothing sent for it and after"; exit 2; }
done
for a in "$@"; do
  IFS== read -r label overlay limit kind <<< "$a"
  sw="$SWITCHES"; [ "$kind" = steady ] && sw="$STEADY"; [ "$kind" = steady+sweep ] && sw="$STEADY,$SWEEP"
  [ "$kind" = steady+fl0 ] && sw="$STEADY,$FL0"; [ "$kind" = crossing+fl0 ] && sw="$SWITCHES,$FL0"
  build="DTE_OVERLAY=$overlay"; [ -s "$W/overlays/$overlay.sha256" ] && build="DTE_TREE=$overlay"
  bash $T/submit.sh "$label" "$DRIVE" controller "DTE_DRAW=gl-egl,$sw,$build" "${limit:-2400}"
  if ! grep -q "fc-[0-9A-Z]" "$W/gpu/submit-$label.log"; then echo "REFUSED OR NO CALL ID for $label; nothing more sent. The text:"; cat "$W/gpu/submit-$label.log"; exit 3; fi
done
