#!/bin/bash
# chain_w1f.sh: win-back 1, FINAL build (code 1cb7702338f7): pictures, walk, 30-draw timing, gates, then a read-only
# look at what each air card costs near the door. One browser job at a time. Served from /dev/shm (option C).
cd /home/user/workspace/dte
Q=/dev/shm/q3
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_base dist_t5 dist_w1; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_base=9ea7a636ef1b dist_t5=f04d41cc4388 dist_w1=1cb7702338f7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
rm -rf $Q/w1h $Q/w1walk3 $Q/w1w
LEGS="head=$Q/dist_t5|trial=$Q/dist_w1|head2=$Q/dist_t5" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w1h $Q/dist_w1 > $Q/w1h.log 2>&1; echo "pics rc $? $(T)"
node out/work/q3/t/walk.mjs $Q/w1walk3 head=$Q/dist_t5 trial=$Q/dist_w1 head2=$Q/dist_t5 > $Q/w1walk3.log 2>&1; echo "walk rc $? $(T)"
LEGS="base=$Q/dist_base|trial=$Q/dist_w1|head=$Q/dist_t5|trial=$Q/dist_w1|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w1w $Q/dist_w1 > $Q/w1w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w1 dist
npm run typecheck > out/work/q3/w1_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w1_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w1_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "GATES_DONE free $(F) MB $(T) builds: $(C)"
SETS='fans2=^gallery_air_fan_[a-z]+_2$|fans_all=^gallery_air_fan_|floordust=^gallery_rolling_floor_dust_|banks=^gallery_floor_dust_bank_|veils=^gallery_shaped_haze_veil_|motes=^gallery_lit_air_motes$|embers=^gallery_near_field_embers$|sparks=^gallery_torch_sparks$|fires=^gallery_true_torch_fires$|litair=^gallery_lit_air_and_dust$|mist=^gallery_floor_mist_|billow=^gallery_floor_billow_|fireair=^gallery_fire_and_air$' DRAWS=10 node out/work/q3/t/hide.mjs $Q/dist_w1 > $Q/hide_near.log 2>&1; echo "hide rc $? $(T)"
echo "CHAIN_DONE free / $(F) MB $(T)"
