#!/bin/bash
# pass V chain for king 7 alone (NOT run on the lead's disk in pass V: it is the recipe for a machine with room).
# build -> kept blend copy -> full bake -> head mask, maps' finish -> light -> manifest's triangle count from the glb. No still.
# Every Blender job goes through the ONE two-slot gate rgate.sh (flock; refuses under 400 MB free).
# It WRITES the nine files under public/assets/gallery/kings/king7/ (the state before is kept in git: asset commit 388df58a).
# usage: chainV.sh <tag> [<folder with xb_<tag>.txt xs_<tag>.txt xf_<tag>.txt>]   (default folder out/work/king7_V)
#   build env  = out/work/king7_J/build_envI.txt  + xb_<tag>.txt
#   bake env   = out/work/king7_J/bake_envI.txt   + xs_<tag>.txt
#   finish env = out/work/king7_J/finish_envI.txt + xf_<tag>.txt
# The films' state of pass U (asset commit 388df58a): tag U22 with folder out/work/king7_U (xb_U22, xs_U22, xf_U22).
# The clay-only head U18: xb_U18 + xs_U18 (out/work/king7_U). A pass V clay take: xb_U18 + out/work/king7_V/xs_<take>.txt.
cd /home/user/workspace/dte; set -u
T=$1; X=${2:-out/work/king7_V}
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B="out/work/king7_V/rgate.sh .tools/blender-4.5.17-linux-x64/blender"
W=out/work/king7_r16_t3/blend; I=out/work/king7_J; K=public/assets/gallery/kings/king7
for f in $X/xb_$T.txt $X/xs_$T.txt; do [ -f $f ] || { echo MISSING $f; exit 2; }; done
free=$(df -B1M --output=avail . | tail -1); [ "$free" -ge ${CHAIN_MIN_MB:-2000} ] || { echo "REFUSED: $free MB free, the chain wants ${CHAIN_MIN_MB:-2000}"; exit 76; }
mkdir -p $W out/work/king7_r16_t3/raw
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $(cat $X/xb_$T.txt) $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
cp $W/king7.blend $I/king7_$T.blend; echo BUILD-END $(TZ=America/Boise date +%H:%M:%S)
env K7_OUT=$PWD/$W $(cat $I/bake_envI.txt) $(cat $X/xs_$T.txt) $B -b $I/king7_$T.blend --python $P/bake_king7.py > $W/bake.log 2>&1
echo BAKE-END $(TZ=America/Boise date +%H:%M:%S)
grep -q "exported" $W/bake.log || { echo BAKE-FAILED; exit 1; }
cp $K/king7_albedo.png $K/king7_orm.png $K/king7_normal.png out/work/king7_r16_t3/raw/
XF="$(cat $X/xf_$T.txt 2>/dev/null)"
env $(cat $I/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $W/headmask.log 2>&1; echo HEADMASK $? $(TZ=America/Boise date +%H:%M:%S)
env $(cat $I/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
$B -b $W/king7_baked.blend --python $P/bake_king7_light.py > $W/light.log 2>&1; echo LIGHT $? $(TZ=America/Boise date +%H:%M:%S)
python3 out/work/king7_S/mend_tris.py; echo MEND $? $(TZ=America/Boise date +%H:%M:%S)
mkdir -p $I/${T}_pub; cp $K/* $I/${T}_pub/; (cd $K && sha256sum *) > $X/pub_sha_$T.txt
echo CHAIN-END nostill $T $(TZ=America/Boise date +%H:%M:%S)
