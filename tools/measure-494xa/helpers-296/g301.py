import json, sys, gzip, base64
# Order 301: every frame over 250 ms of one result: time, length, own work, mark before it, and whether a still was taken within 1.5 s before. Usage: g301.py <result.json>
d = json.load(open(sys.argv[1]))
rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
if isinstance(rows, dict): print('keys', list(rows.keys())[:10]); rows = rows.get('rows') or rows.get('frames')
marks = d['summary'].get('marks') or []
print('rows', len(rows), 'first', rows[0], '| marks', len(marks), marks[:2])
def mark_before(t):
    m = None
    for x in marks:
        tt = x.get('tMs', x.get('t')) if isinstance(x, dict) else x[0]
        if tt is not None and tt <= t: m = x
    return m
for r in rows:
    if r[1] > 250:
        print(round(r[0] / 1000, 2), 's dt', r[1], 'marker', r[2], 'work', r[3] if len(r) > 3 else None, 'rest', r[4:8], '| mark', json.dumps(mark_before(r[0]))[:120])
