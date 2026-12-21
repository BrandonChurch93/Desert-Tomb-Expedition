# Job 7: the restarted world against a fresh page that never played, both idled to the same tick.
import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
print('played', a['w']); print('fresh ', b['w'])
print('loads equal:', a['loads'] == b['loads'])
sa, sb = json.loads(a['state']), json.loads(b['state'])
def walk(x, y, path, out):
    if type(x) != type(y): out.append((path, x, y)); return
    if isinstance(x, dict):
        for k in sorted(set(x) | set(y)):
            if k not in x or k not in y: out.append((path + '.' + k, x.get(k, '<none>'), y.get(k, '<none>')))
            else: walk(x[k], y[k], path + '.' + k, out)
    elif isinstance(x, list):
        if len(x) != len(y): out.append((path + '[len]', len(x), len(y))); return
        for i, (p, q) in enumerate(zip(x, y)): walk(p, q, f'{path}[{i}]', out)
    elif x != y: out.append((path, x, y))
out = []; walk(sa, sb, 'state', out)
print('walk state: fields that differ:', len(out))
for o in out[:60]: print('  ', str(o)[:230])
da, db = a['digest'], b['digest']
only_a = sorted(set(da) - set(db)); only_b = sorted(set(db) - set(da))
both = sorted(set(da) & set(db)); diff = [k for k in both if da[k] != db[k]]
print('scene objects: played', len(da), 'fresh', len(db), 'in both', len(both), 'equal', len(both) - len(diff), 'differ', len(diff), 'only played', len(only_a), 'only fresh', len(only_b))
for k in only_a[:40]: print('  only played:', k[-110:], '|', da[k][:60])
for k in only_b[:40]: print('  only fresh :', k[-110:], '|', db[k][:60])
lim = int(sys.argv[3]) if len(sys.argv) > 3 else 80
for k in diff[:lim]:
    x, y = da[k].split(','), db[k].split(',')
    idx = [i for i in range(max(len(x), len(y))) if (x[i] if i < len(x) else None) != (y[i] if i < len(y) else None)]
    print('  differ:', k[-100:], '| fields', idx[:8], '| played', [x[i] if i < len(x) else None for i in idx[:8]], '| fresh', [y[i] if i < len(y) else None for i in idx[:8]])
