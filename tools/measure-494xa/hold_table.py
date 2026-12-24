#!/usr/bin/env python3
# Job 494xa, Orders No. 3 job 9: one row per standing hold in a split run (DTE_SPLIT=query). A hold is either one of
# the holds of a drive made with DTE_DRIVE_HOLDS (make-torch-drive.mjs; summary.holds, between the marks
# hold_start:<name> and hold_end:<name>) or the one hold of seeded-view.mjs (summary.view, marks view_start, view_end).
# fps = frames drawn in the hold / seconds of the hold (the mean; in an unpaced run the median gap alone would flatter,
# because the page can hand over frames faster than the GPU finishes them for a while). GPU time is the timer query's.
# These are a T4's figures in a software headset session, not a Quest's.
# Usage: hold_table.py "<name>=<result.json>" [...]
import json, sys, re
print('| Run | Hold | Game state, carried torch | Frames in the hold | Seconds | fps (mean) | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
for a in sys.argv[1:]:
    name, p = a.split('=', 1); d = json.load(open(p)); s = d['summary']; holds = dict(s.get('holds') or {})
    marks = {x['label']: x['t'] for x in s.get('marks') or []}; org = s.get('pageTimeOrigin')
    logs = {}; vj = {}
    for l in str(d['log']).splitlines():
        m = re.search(r'hold_494xa_(\w+) \| \w+ \| (.*)', l)
        if m: logs[m.group(1)] = m.group(2)
        if 'VIEW_JSON' in l: vj = json.loads(l[l.index('{'):])
    if s.get('view'): holds['view'] = s['view']
    for h, rows in holds.items():
        v = max(rows, key=lambda r: r.get('framesAll') or 0) if rows else {}
        t0 = marks.get('view_start' if h == 'view' else 'hold_start:' + h); t1 = marks.get('view_end' if h == 'view' else 'hold_end:' + h)
        n = sum(r.get('framesAll') or 0 for r in rows); sec = (t1 - t0) / 1000 if t0 is not None and t1 is not None else None
        if h == 'view':
            ah = vj.get('atHold') or {}; what = f"`{ah.get('state', '?')}`, not lit (fresh page, placed at {vj.get('at')})"
        else:
            lg = logs.get(h, ''); st = re.search(r'state=(\S+)', lg); lit = re.search(r'torchLit=(\S+)', lg)
            what = f"`{st.group(1) if st else '?'}`, {'lit' if lit and lit.group(1) == 'true' else 'not lit' if lit else '?'}"
        busy = '-'
        if org and sec:
            b = [u[1] for u in d.get('gpu_util') or [] if org + t0 <= u[0] <= org + t1]
            if b: busy = f"{sum(b) / len(b):.0f} % ({len(b)} reads)"
        print(f"| {name} | {h} | {what} | {n} | {sec and round(sec, 1)} | {round(n / sec, 1) if sec else '-'} | {v.get('gapMedianMs')} / {v.get('gapP95Ms')} | {v.get('scriptMedianMs')} / {v.get('scriptP95Ms')} | {v.get('gpuMedianMs')} / {v.get('gpuP95Ms')} | {busy} | {v.get('drawCallsMedian')} | {v.get('trianglesMedian')} |")
    if not holds: print(f"| {name} | no hold in this run | | | | | | | | | | |")
