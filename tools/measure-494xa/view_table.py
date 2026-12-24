#!/usr/bin/env python3
# Job 494xa, Orders No. 3 job 4: one row per standing-view run made with seeded-view.mjs. Reads summary.view (the
# steady frames between the marks view_start and view_end), the VIEW_JSON line of the drive, and the GPU's own busy
# share (nvidia-smi, gpu_util = [epoch ms, busy %, ...]) inside the same window.
# Usage: view_table.py "<name>=<result.json>" [...]
import json, sys
print('| Run | Play mode | Wall torches lit | Pacing | Steady frames in the hold | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles | Wait for the deferred loads | Wall |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for a in sys.argv[1:]:
    name, p = a.split('=', 1); d = json.load(open(p)); s = d['summary']; v = (s.get('view') or [{}])[0]
    vj = {}
    for l in str(d['log']).splitlines():
        if 'VIEW_JSON' in l: vj = json.loads(l[l.index('{'):])
    m = {x['label']: x['t'] for x in s.get('marks') or []}; org = s.get('pageTimeOrigin'); busy = '-'
    if org and 'view_start' in m and 'view_end' in m:
        b = [u[1] for u in d.get('gpu_util') or [] if org + m['view_start'] <= u[0] <= org + m['view_end']]
        if b: busy = f"{sum(b) / len(b):.0f} % ({len(b)} reads)"
    pace = 'unpaced, emulator clear off' if 'DTE_UNCAPPED=1' in (d.get('env') or '') else "paced by the browser, emulator clear on"
    h = vj.get('atHold') or {}
    print(f"| {name} | {vj.get('kind', '?')} | {h.get('torchesLit', '?')} | {pace} | {v.get('framesSteady')} | {v.get('gapMedianMs')} / {v.get('gapP95Ms')} | {v.get('scriptMedianMs')} / {v.get('scriptP95Ms')} | {v.get('gpuMedianMs')} / {v.get('gpuP95Ms')} | {busy} | {v.get('drawCallsMedian')} | {v.get('trianglesMedian'):,} | {vj.get('loadWaitS', 0):.1f} s | {d['wall_s']} s |")
