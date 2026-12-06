# pass V: read-only addendum to the recovery inventory. For every lost film (part 3 of the inventory) it names the scripts-branch
# revision and the asset-branch revision that bracket the film's time, and the revision of the camera file. It reads the inventory
# file and git; it deletes, moves and renders nothing. It appends part 6 to the inventory once (replaces an older part 6).
import re, subprocess, datetime
def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True).stdout
P = 'out/work/king7_U/reports/passV-recovery-inventory.md'
txt = open(P).read()
txt = txt.split('\n## 6. ')[0].rstrip('\n') + '\n'
sec3 = txt.split('\n## 3. ')[1].split('\n## 4. ')[0]
rows = []
for l in sec3.splitlines():
    c = [x.strip() for x in l.split('|')]
    if len(c) > 5 and re.match(r'Dec \d\d \d\d:\d\d', c[3]): rows.append((c[1], c[2], c[3]))
def commits(ref, path=None):
    out = sh("git log --format='%%h %%ct' %s %s" % (ref, ('-- ' + path) if path else ''))
    return [(int(t), h) for h, t in (x.split() for x in out.splitlines())]
def mst(t): return (datetime.datetime.utcfromtimestamp(t) - datetime.timedelta(hours=7)).strftime('%b %d %H:%M')
def stamp(s):  # 'Dec 05 06:00' MST 2026 -> epoch
    d = datetime.datetime.strptime('2026 ' + s, '%Y %b %d %H:%M') + datetime.timedelta(hours=7)
    return int((d - datetime.datetime(1970, 1, 1)).total_seconds())
S = commits('agent/king7-mpfb'); A = commits('agent/king7-rule16-to-bar', 'public/assets/gallery/kings/king7')
E = commits('agent/king7-rule16-to-bar', 'src/core/engine.ts'); L = commits('agent/king7-rule16-to-bar', 'world/layout.json')
def br(cs, t):
    b = [x for x in cs if x[0] <= t]; a = [x for x in cs if x[0] > t]
    f = lambda x: '`%s` (%s)' % (x[1], mst(x[0]))
    return (f(max(b)) if b else 'none', f(min(a)) if a else 'none')
o = ['', '## 6. Lost films: the revisions that bracket each one (addendum, made %s MST)' % mst(int(sh('date +%s'))), '',
     'For each film of part 3: the last commit at or before the film\'s time and the first one after, on the scripts branch '
     '(`agent/king7-mpfb`) and, for the nine asset files, on the asset branch (`agent/king7-rule16-to-bar`). MEASURED from '
     '`git log` committer times against the still log\'s time (to the minute; a film and a commit of the same minute may stand '
     'in either order). What this does NOT show: the scripts and the nine files as they lay in the working tree at the film\'s '
     'minute. Between two pushes I changed scripts and re-baked assets, so a film taken between them was made from a state '
     'that may be neither revision: for those the exact source state is UNKNOWN and a reconstruction from either bracket is '
     'only near. A film whose assets were committed after it unchanged is the one case that can be exact; the inventory '
     'cannot prove which those are, the proof would be a reconstruction whose sha256 equals the log\'s.', '',
     'Camera for every row: the named view in `src/core/engine.ts` (last change on the asset branch: %s) and the placement in '
     '`world/layout.json` (last change: %s). Still command: `npm run still -- --view <view> --tier film --size 2720x1530` '
     'after `rm -rf dist && npm run build` (size STATED for the films since pass L; the size of each lost file is not in '
     'every log: UNKNOWN where the log does not give it).' % (('`%s` (%s)' % (max(E)[1], mst(max(E)[0]))) if E else 'UNKNOWN',
                                                             ('`%s` (%s)' % (max(L)[1], mst(max(L)[0]))) if L else 'UNKNOWN'), '',
     '| tag | view | taken | scripts: last before | scripts: first after | assets: last before | assets: first after |', '|---|---|---|---|---|---|---|']
for tag, view, when in rows:
    t = stamp(when) + 59
    sb, sa = br(S, t); ab, aa = br(A, t)
    o.append('| %s | %s | %s | %s | %s | %s | %s |' % (tag, view, when, sb, sa, ab, aa))
o += ['', 'Rows: %d.' % len(rows), '']
open(P, 'w').write(txt + '\n'.join(o))
print('rows', len(rows), 'scripts commits', len(S), 'asset commits', len(A), 'engine', len(E), 'layout', len(L))
