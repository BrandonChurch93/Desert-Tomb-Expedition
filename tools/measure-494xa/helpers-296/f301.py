import json, sys, re
# Order 301: short figures of one walk from p296.txt-like result json. Usage: f301.py <result.json>
d = json.load(open(sys.argv[1]))
def find(o, key, depth=0):
    if isinstance(o, dict):
        if key in o: return o[key]
        for v in o.values():
            r = find(v, key, depth + 1)
            if r is not None: return r
    return None
for k in ('walkByArea', 'escapeByArea'):
    t = find(d, k) or {}
    for a, v in sorted(t.items(), key=lambda x: int(x[0]) if str(x[0]).isdigit() else 99):
        if v.get('over250', 0) or v.get('worstMs', 0) > 200:
            print(k, a, v.get('name'), 'frames', v.get('frames'), 'over250', v.get('over250'), 'over500', v.get('over500'), 'over1000', v.get('over1000'), 'worst', v.get('worstMs'), 'median', v.get('medianMs'), 'p95', v.get('p95Ms'))
