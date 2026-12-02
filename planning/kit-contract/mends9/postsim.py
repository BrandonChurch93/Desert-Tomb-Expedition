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
FIXES2 = FIXES2 + FIXES3   # the second confirm pass (C225) is checked with the first: a later entry may rewrite words inside an earlier one
HEAD_REWRITTEN = 'and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed.'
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
            # the confirm pass (FIXES2, C221 to C224) rewrote some of these sentences on purpose: the text looked for is the rewritten one
            for (e2, f2, k2, o2, n2) in FIXES2:
                if f2 == file and k in k2 and o2 in new: new = new.replace(o2, n2)
            if new.startswith(HEAD_REWRITTEN):
                # C223 rewrote the head of this C214 sentence together with the words before it; its second sentence must still stand
                new = new[len(HEAD_REWRITTEN):].lstrip()
            if t.count(new) != cnt: bad += 1; print('BAD fix new', k, entry, file, t.count(new), repr(new[:70]))
            if old not in new and t.count(old): bad += 1; print('BAD fix old stands', k, entry, file, repr(old[:70]))
        for i, (entry, file, kits, old, new) in enumerate(FIXES2):
            if k not in kits: continue
            t = (folder / k / file).read_text(encoding='utf-8')
            # a later entry of the same list may rewrite words inside this one
            for (e2, f2, k2, o2, n2) in FIXES2[i + 1:]:
                if f2 == file and k in k2 and o2 in new: new = new.replace(o2, n2)
            if t.count(new) != 1: bad += 1; print('BAD fix2 new', k, entry, file, t.count(new), repr(new[:70]))
            if old not in new and t.count(old): bad += 1; print('BAD fix2 old stands', k, entry, file, repr(old[:70]))
print('POSTSIM:', len(M), 'mends,', bad, 'bad')
