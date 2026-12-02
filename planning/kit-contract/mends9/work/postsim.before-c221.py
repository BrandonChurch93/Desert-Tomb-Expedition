#!/usr/bin/env python3
# Post-simulation: does every mend's NEW stand in a kit folder, and is no OLD left? usage: postsim.py <folder holding S/ and D/>
# With NOFIX=1 the manager's fixes (data_zz_manager.py) are left out, to see what the writers' own mends do to each other.
import sys, pathlib, os
HERE = pathlib.Path(__file__).resolve().parent
folder = pathlib.Path(sys.argv[1])
sys.argv = ['engine.py', 'none']
src = (HERE / 'engine.py').read_text(encoding='utf-8').split("if __name__ == '__main__':")[0]
exec(src)
bad = 0
T9 = (HERE / 'T9.txt').read_text().strip() if (HERE / 'T9.txt').exists() else '{T9}'
for k in KITS:
    for m in M:
        if k not in m['kits']: continue
        if m['file'].endswith('.json'): continue   # config9b and config9c rewrite the config after the mends
        t = (folder / k / m['file']).read_text(encoding='utf-8')
        new = m['new'].replace('{T9}', T9) if '{T9}' not in t else m['new']
        if t.count(new) < m['count']:
            bad += 1; print('BAD new', k, m['n'], m['entry'], m['file'], t.count(new), m['count'], repr(m['new'][:70]))
        if m['old'] not in m['new'] and t.count(m['old']):
            bad += 1; print('BAD old stands', k, m['n'], m['entry'], m['file'], repr(m['old'][:70]))
    if not os.environ.get('NOFIX'):
        for (entry, file, kits, old, new, *rest) in FIXES:
            if k not in kits: continue
            cnt = rest[0] if rest else 1
            t = (folder / k / file).read_text(encoding='utf-8')
            if t.count(new) != cnt: bad += 1; print('BAD fix new', k, entry, file, t.count(new), repr(new[:70]))
            if old not in new and t.count(old): bad += 1; print('BAD fix old stands', k, entry, file, repr(old[:70]))
print('POSTSIM:', len(M), 'mends,', bad, 'bad')
