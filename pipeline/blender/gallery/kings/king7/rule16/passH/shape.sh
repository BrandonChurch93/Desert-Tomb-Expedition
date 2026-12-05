#!/bin/bash
# displace-only pass of the bake: writes $W/king7_shape.blend (no export into public/)
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend
env K7_OUT=$PWD/$W K7_UV_ONLY=1 $(cat out/work/king7_H/bake_envH.txt) $B -b $W/king7.blend --python $P/bake_king7.py > $W/shape.log 2>&1
grep -n "UV only\|Error\|Traceback\|depth drawn" $W/shape.log | cut -c1-200; echo SHAPE-END
