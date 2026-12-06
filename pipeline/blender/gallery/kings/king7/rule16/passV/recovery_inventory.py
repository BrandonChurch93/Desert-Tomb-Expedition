"""pass V: READ-ONLY recovery inventory (reads the disk and git; writes one report file; deletes, moves and renders nothing).
Evidence used: still logs (one per film still taken: view, tag, time), chain outputs (BUILD-END: a built scene was kept under the
tag), the files in place, every PNG under out/work/king7_*/attach (the copies mailed to the lead), the two branches' histories.
usage: recovery_inventory.py > report.md"""
import glob, hashlib, os, re, subprocess, time, datetime
os.chdir('/home/user/workspace/dte')
def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True).stdout
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def mst(t): return (datetime.datetime.utcfromtimestamp(t) - datetime.timedelta(hours=7)).strftime('%b %d %H:%M')
# 1. films taken (still logs)
films = {}
for p in glob.glob('out/work/king7_*/still-*.log') + glob.glob('out/work/king7_*/logs/still-*.log'):
    m = re.match(r'still-(gallery\.[a-z0-9.]+)-(.+)\.log$', os.path.basename(p))
    if m: films.setdefault((m.group(2), m.group(1)), []).append(p)
def logsha(paths):
    """the still tool writes 'file sha256 <hex>' at the end of a good run; a failed run ends otherwise"""
    for p in paths:
        m = re.findall(r'file sha256 ([0-9a-f]{64})', open(p, errors='ignore').read())
        if m: return m[-1]
    return None
# every PNG under out/work by sha256 (read only)
allpng = {}
for p in glob.glob('out/work/**/*.png', recursive=True):
    if os.path.getsize(p) >= 1_000_000: allpng.setdefault(sha(p), []).append(p)
# 2. PNGs in place (kept stills) and attach copies
place = {}
for p in glob.glob('out/work/king7_*/gallery.*.png'):
    m = re.match(r'(gallery\.[a-z0-9.]+?)\.([A-Za-z0-9_]+)\.png$', os.path.basename(p))
    if m: place.setdefault((m.group(2), m.group(1)), []).append(p)
att = {}
for p in glob.glob('out/work/king7_*/attach/**/*.png', recursive=True): att.setdefault(sha(p), []).append(p)
# 3. branches
alog = [l.split(' ', 2) for l in sh("git log agent/king7-rule16-to-bar --format='%h %ct %s' -- public/assets/gallery/kings/king7").splitlines()]
stree = sh('git ls-tree -r --name-only agent/king7-mpfb').splitlines()
def envfiles(tag): return [f for f in stree if re.search(r'/x[bsf]_%s\.txt$' % re.escape(tag), f)]
def first_commit(path):
    o = sh(f"git log agent/king7-mpfb --diff-filter=A --format='%h' -- '{path}'").split(); return o[-1] if o else '?'
def asset_commit(tag, t):
    named = [a for a in alog if re.search(r'(chain|try|assets) %s\b' % re.escape(tag), a[2])]
    if named: return 'asset commit naming the tag: `%s`' % named[0][0]
    after = [a for a in alog if int(a[1]) >= t]; before = [a for a in alog if int(a[1]) < t]
    return 'no asset commit names the tag; nearest asset commits: before `%s` (%s), after `%s` (%s)' % (before[0][0] if before else '-', mst(int(before[0][1])) if before else '-', after[-1][0] if after else '-', mst(int(after[-1][1])) if after else '-')
print('# King 7: recovery inventory (read-only), made %s MST' % mst(time.time()))
print()
print('Made by `out/work/king7_V/recovery_inventory.py` (scripts branch: `pipeline/blender/gallery/kings/king7/rule16/passV/`). It reads the disk and git and writes this file; it deletes, moves and renders nothing. Everything below is MEASURED by that script at the time above unless marked STATED or UNKNOWN.')
print()
print('Words: an **original** is the file the still tool wrote, kept under its tag. A **sent copy** is a file under an `attach/` folder (a copy mailed to the lead). A **reconstruction** is anything made again later; it is not a recovered original unless its sha256 equals the original\'s, and for the missing originals below no sha256 was ever written down (UNKNOWN), so equality cannot be shown for them.')
print()
good = {k: logsha(v) for k, v in films.items()}
ok = {k: h for k, h in good.items() if h}; failed = sorted(k for k, h in good.items() if not h)
inplace_same = {k: [p for p in allpng.get(h, []) if '/attach/' not in p] for k, h in ok.items()}
sent_same = {k: [p for p in allpng.get(h, []) if '/attach/' in p] for k, h in ok.items()}
nocopy = sorted(k for k in ok if not allpng.get(ok[k]))
onlysent = sorted(k for k in ok if not inplace_same[k] and sent_same[k])
tracked = [f for br in ('agent/king7-rule16-to-bar', 'agent/king7-mpfb') for f in sh(f'git ls-tree -r --name-only {br}').splitlines() if re.search(r'gallery\.[a-z0-9.]+\.(film\.)?[A-Za-z0-9_.]*png$', f)]
print('## 1. Film stills: counts')
print()
print(f'- still logs (tag, view): {len(films)}. Runs that ended well (the log ends with the file\'s sha256): {len(ok)}. Runs that failed (no picture was made): {len(failed)}: ' + ', '.join(f'{t} {v}' for t, v in failed) + '.')
print(f'- of the {len(ok)} good films: a file with the same sha256 as the log\'s is on this disk for {len(ok) - len(nocopy)} (in place outside `attach/`: {sum(1 for k in ok if inplace_same[k])}; only as a sent copy under `attach/`: {len(onlysent)}); **no file with those bytes on this disk: {len(nocopy)}**.')
print(f'- film stills tracked on a branch (`agent/king7-rule16-to-bar`, `agent/king7-mpfb`): {len(tracked)}. Stills are git-ignored work files; the branches hold the assets and the scripts, not the pictures.')
print(f'- sent copies (PNG under `out/work/king7_*/attach/`): {sum(len(v) for v in att.values())} files, {len(att)} distinct by sha256. In the lead\'s prior deliveries: whatever of these was attached to a mail; this script cannot see the lead\'s side (UNKNOWN from here), it sees the copies kept here.')
print()
print('## 2. Good films with their bytes on this disk (sha256 from the still log = sha256 of the file found)')
print()
print('| tag | view | sha256 by the still log (first 16) | file in place | sent copy with equal bytes |'); print('|---|---|---|---|---|')
insha = set()
for k in sorted(ok):
    if k in nocopy: continue
    insha.add(ok[k])
    print(f'| {k[0]} | {k[1]} | `{ok[k][:16]}` | {("`" + inplace_same[k][0] + "`") if inplace_same[k] else "**gone**"} | {("`" + sent_same[k][0] + "`") if sent_same[k] else "-"} |')
print()
print('Originals in place whose bytes no still log names (kept under a tag by hand, or the log is gone): ' + (', '.join('`%s`' % p for k in sorted(place) for p in place[k] if sha(p) not in set(ok.values())) or 'none') + '.')
print()
print('## 3. Good films with no file of those bytes on this disk (truly no copy here)')
print()
print('The still log proves the film was made, when, and gives the sha256 of the file. A file made again is a **reconstruction**; it is the recovered original only if its sha256 equals the one in this table. An attach file whose name bears the tag is a crop, a pair or a clay sheet of that hour, not the whole film. Rows naming an asset commit can be made again from committed assets (check out that commit, build, still); the others need the chain run again from the scripts branch first.')
print()
print('| tag | view | taken (MST, by the log) | sha256 of the lost file (by the log) | attach file whose name bears the tag (crop, pair or sheet) | to make a reconstruction: assets | env files on the scripts branch (first commit holding them) |'); print('|---|---|---|---|---|---|---|')
allatt = [p for v in att.values() for p in v]
for (tag, view) in nocopy:
    logs = films[(tag, view)]; t = int(os.path.getmtime(logs[0]))
    byname = [p for p in allatt if re.search(r'[_.\-]%s[_.\-]' % re.escape(tag), os.path.basename(p))]
    ef = envfiles(tag); efs = ', '.join('`%s` (`%s`)' % (os.path.basename(f), first_commit(f)) for f in ef) if ef else 'none under this tag: the env files of that hour (`build_envI.txt`, `bake_envI.txt`, `finish_envI.txt` at the scripts commit of that time)'
    print(f'| {tag} | {view} | {mst(t)} | `{ok[(tag, view)]}` | {("`" + byname[0] + "`") if byname else "none"} | {asset_commit(tag, t)} | {efs} |')
print()
print('## 4. Sent copies whose bytes equal no original in place')
print()
print('These are the copies in the lead\'s hands (and here under `attach/`) of pictures whose original under its tag is gone or was never kept under a tag (pairs, clay sheets, crops, earlier passes). Only 2720x1530 film-size files of 3 MB and more are listed one by one; the rest are counted.')
print()
print('| sent copy | bytes | sha256 (first 16) |'); print('|---|---|---|')
small = 0
for s, ps in sorted(att.items(), key=lambda kv: kv[1][0]):
    if s in insha: continue
    if os.path.getsize(ps[0]) >= 3_000_000: print(f'| `{ps[0]}` | {os.path.getsize(ps[0])} | `{s[:16]}` |')
    else: small += 1
print(); print(f'Smaller sent copies not equal to an original in place (clay sheets, pairs, crops): {small}.')
print()
print('How a reconstruction of a film still is made (all rows): check out the asset branch at the commit given (or run the chain: `build_king7.py`, `bake_king7.py`, `finish_maps.py`, `bake_king7_light.py` at the scripts commit given, with the env files given, then `mend_tris.py`), then `rm -rf dist && npm run build && npm run dist-check && npm run still -- --view <view> --tier film --size 2720x1530`. The camera is the named view of the table (`gallery.king7.front`, `gallery.king7.close`, `gallery.look`, `gallery.test`, defined in `src/core/engine.ts` at that commit); tier film; size 2720x1530. Inputs besides the nine asset files: the app source of that commit (room, lights, shared surface settings). The file made is a reconstruction.')
print()
print('## 5. Built scenes (`king7_<tag>.blend`)')
print()
built = {}
for p in glob.glob('out/work/king7_*/*.out'):
    try: txt = open(p, errors='ignore').read()
    except Exception: continue
    if 'BUILD-END' in txt:
        tag = re.sub(r'^chain_', '', os.path.basename(p)[:-4]); built[tag] = p
have = {re.sub(r'^king7_', '', os.path.basename(p)[:-6]): p for p in glob.glob('out/work/king7_*/king7_*.blend') if 'shape' not in p}
print('A built scene is the output of `build_king7.py` before shape, bake and finish (6 to 6.5 MB). Chains whose output shows a kept built scene, by their `.out` file (BUILD-END):')
print()
print('| tag | chain output | built scene now | to rebuild (a reconstruction) |'); print('|---|---|---|---|')
for tag in sorted(built):
    ef = [f for f in envfiles(tag) if '/xb_' in f]
    print(f'| {tag} | `{built[tag]}` | {("`" + have[tag] + "` (sha256 `" + sha(have[tag])[:16] + "`)") if tag in have else "**missing**"} | `build_king7.py` with `build_envI.txt`{(" + `" + os.path.basename(ef[0]) + "` (`" + first_commit(ef[0]) + "`)") if ef else " as it stood at the scripts commit of that hour"} |')
print()
print('Built scenes in place that no chain output names: ' + ', '.join('`%s`' % have[t] for t in sorted(have) if t not in built) + '.')
print()
print('UNKNOWN: the exact names of the 31 built scenes I deleted in pass U at about 20:52. I counted them and did not list them. The table above shows by evidence which chain tags once had a kept built scene and have none now; clay-only tries that kept a scene without a chain output cannot be named from the disk.')
