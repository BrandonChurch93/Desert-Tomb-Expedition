#!/usr/bin/env python3
# Job 494xa, job 5: prints the split of a steady frame per area from split runs (DTE_SPLIT=query).
# Usage: split_table.py <result.json> [...]. Columns: steady frames | frame gap median | script time median and p95 |
# GPU time median and p95 (timer query, summed over the frame) | draw calls | triangles (medians of a steady frame).
import json, sys
ORDER = ['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']
for p in sys.argv[1:]:
    d = json.load(open(p)); s = d['summary']
    print(f"== {d['label']} | {s['size']['width']}x{s['size']['height']} | {(s.get('gl') or {}).get('unmaskedRenderer')} | wall {d['wall_s']} s | exit {d['exit']} | page {d.get('page_code')} | timer query {s.get('splitInfo')} | answers {s.get('gpuAnswers')}")
    rows = s['split']['presenting'] or s['split']['notPresenting']
    for ph in ('walk', 'escape'):
        for r in sorted([r for r in rows if r['phase'] == ph], key=lambda r: ORDER.index(r['area']) if ph == 'walk' else -ORDER.index(r['area'])):
            print(f"  {ph:6} {r['name'][:26]:26} | steady {r['framesSteady']:5} of {r['framesAll']:5} | gap {r['gapMedianMs']:6} | script {r['scriptMedianMs']:6} p95 {r['scriptP95Ms']:6} | GPU {r['gpuMedianMs']} p95 {r['gpuP95Ms']} ({r['gpuFrames']}) | draws {r['drawCallsMedian']} max {r['drawCallsMax']} | tris {r['trianglesMedian']:,.0f} max {r['trianglesMax']:,}")
