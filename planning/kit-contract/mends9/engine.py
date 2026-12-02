#!/usr/bin/env python3
# Ninth round: exact, counted replacements on both kit drafts, drafted by each file's own writer.
# usage: [ONLY=data_<owner>.py] engine.py pre | sweep | apply | post | lists
#   pre    counts every OLD text; writes nothing
#   sweep  applies the mends in memory only and prints what still stands of the round's watch words in the files the data touch or own
#   apply  writes; post checks; lists writes one list of changes for each owner
import sys, os, json, subprocess, pathlib, re
HERE = pathlib.Path(__file__).resolve().parent
ROOT = pathlib.Path('<manager's machine>/repos')
KITS = {'S': ROOT / 'Swamp-Temple-Expedition/planning/kit-draft',
        'D': ROOT / 'Desert-Tomb-Expedition/planning/kit-draft'}
OWNER = {'config/showcase.json': 'kit_config_writer', 'kit/02-SUBJECT.md': 'kit_subject_writer',
         'kit/03-METHOD.md': 'kit_method_writer', 'kit/05-ARCHITECTURE.md': 'kit_architecture_writer',
         'kit/07-QUALITY-BAR.md': 'kit_quality_writer', 'kit/09-QA-GAUNTLET.md': 'kit_quality_writer',
         'kit/08-BUILD-ORDER.md': 'kit_build_order_writer', 'kit/00-README.md': 'kit_core_writer',
         'kit/10-KICKOFF.md': 'kit_core_writer', 'kit/PROGRESS.md': 'kit_core_writer',
         'kit/01-BRIEF.md': 'kit_brief_writer', 'kit/12-SOUND.md': 'kit_sound_writer',
         'AGENTS.md': 'kit_agents_writer', 'kit/04-LOOK.md': 'kit_look_writer',
         'kit/06-ASSETS.md': 'kit_look_writer', 'kit/addenda/README.md': 'kit_core_writer', 'README.md': 'manager'}
M = []
def add(entry, file, kits, old, new, count=1):
    assert file in OWNER, file
    assert old != new
    M.append(dict(n=len(M) + 1, entry=entry, file=file, kits=kits, old=old, new=new, count=count, owner=OWNER[file]))
def addafter(entry, file, kits, anchor, added, count=1, sep=' '):
    add(entry, file, kits, anchor, anchor + sep + added, count)

ONLY = os.environ.get('ONLY')
for _f in sorted(HERE.glob('data_*.py')):
    if ONLY and _f.name != ONLY: continue
    exec(open(_f, encoding='utf-8').read())

def stamp(mode):
    f = HERE / 'T9.txt'
    if mode == 'apply' and not f.exists():
        t = subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()
        f.write_text(t)
    return f.read_text().strip() if f.exists() else '{T9}'

def run(mode):
    T8 = stamp(mode)
    bad = 0; log = []
    for k, root in KITS.items():
        cache = {}
        for m in M:
            if k not in m['kits']: continue
            p = root / m['file']
            if m['file'] not in cache: cache[m['file']] = p.read_text(encoding='utf-8')
            t = cache[m['file']]
            old = m['old']; new = m['new'].replace('{T9}', T8)
            if m['file'].endswith('.json'):
                for s, nm in ((new, 'new'),):
                    added = s
                    # what the mend adds must hold no double quote, backslash or backtick
                    if old in s: added = s.replace(old, '')
                    if any(c in added for c in '"\\`'):
                        print(f'BAD {k} #{m["n"]} {m["entry"]} {m["file"]}: the added config text holds a quote, a backslash or a backtick'); bad += 1
            if mode in ('pre', 'apply'):
                c = t.count(old)
                if c != m['count']:
                    bad += 1
                    print(f'BAD {k} #{m["n"]} {m["entry"]} {m["file"]}: old found {c} times, expected {m["count"]}: {old[:110]!r}')
                    # help: where does the start of it stand
                    head = old[:40]
                    for i, line in enumerate(t.split('\n'), 1):
                        if head in line: print(f'      its first 40 letters stand in line {i}')
                    continue
                lines = [t.count('\n', 0, mm.start()) + 1 for mm in re.finditer(re.escape(old), t)]
                cache[m['file']] = t.replace(old, new)
                log.append(dict(n=m['n'], kit=k, entry=m['entry'], file=m['file'], lines_before=lines))
            elif mode == 'post':
                c_new = t.count(new)
                if c_new < m['count']:
                    bad += 1; print(f'BAD {k} #{m["n"]} {m["entry"]} {m["file"]}: new found {c_new} times, expected {m["count"]}: {new[:110]!r}')
                if old not in new and t.count(old):
                    bad += 1; print(f'BAD {k} #{m["n"]} {m["entry"]} {m["file"]}: old still stands {t.count(old)} times: {old[:110]!r}')
        if mode in ('pre', 'apply'):
            for rel, t in cache.items():
                if rel.endswith('.json'):
                    try: json.loads(t)
                    except Exception as e:
                        bad += 1; print(f'BAD {k} {rel}: not JSON after the mends: {e}')
        if mode == 'apply' and not bad:
            for rel, t in cache.items():
                (root / rel).write_text(t, encoding='utf-8')
    if mode == 'apply' and not bad:
        (HERE / 'applied.json').write_text(json.dumps(log, indent=1))
    print(f'{mode.upper()}: {len(M)} mends, {bad} bad, T9={T8}')
    return bad

WATCH = ['pending', 'keysPending', 'last look', 'draft', 'hold', 'Not set yet', 'Not picked yet', 'no number', 'none yet', '<FILL', 'proposal', 'proposed',
         'open', 'slot', 'rows 2 and on follow', 'no row waits', 'waits on Brandon', 'Review stop 2', 'stop 2', 'Phase 5', 'five keys', 'five slots', 'audio/sfx/source', 'public/audio/sfx',
         'audio/music/source', 'Ask before final render', 'has not given', 'his to give', 'his to pick', 'is asked before', 'first pass', 'only key', 'not final', 'not yet']
def sweep():
    own = ONLY[5:-3] if ONLY else None
    files = sorted({m['file'] for m in M} | {f for f, o in OWNER.items() if o == own})
    for k, root in KITS.items():
        for rel in files:
            t = (root / rel).read_text(encoding='utf-8')
            for m in M:
                if k in m['kits'] and m['file'] == rel and t.count(m['old']) == m['count']: t = t.replace(m['old'], m['new'])
            for i, line in enumerate(t.split('\n'), 1):
                low = line.lower()
                hits = [w for w in WATCH if w.lower() in low]
                for w in hits:
                    j = low.index(w.lower()); s = max(0, j - 110); e = min(len(line), j + len(w) + 110)
                    print(f'{k} {rel}:{i} [{w}] ...{line[s:e]}...')
    print(f'SWEEP: {len(files)} files a kit; mends applied in memory only, nothing written')

def lists():
    T8 = stamp('lists')
    by = {}
    for m in M: by.setdefault(m['owner'], []).append(m)
    for owner, ms in by.items():
        L = [f"# Ninth round: what changed in your files ({owner})", '',
             'Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.',
             f'Clones: `{KITS["S"]}` and `{KITS["D"]}`.', '',
             'OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.', '']
        for m in ms:
            L.append(f'## Change {m["n"]} ({m["entry"]}): `{m["file"]}`, kits {", ".join(m["kits"])}, {m["count"]} place{"s" if m["count"] != 1 else ""} a kit')
            L.append(''); L.append('OLD:'); L.append(''); L.append('```'); L.append(m['old']); L.append('```'); L.append('')
            L.append('NEW:'); L.append(''); L.append('```'); L.append(m['new'].replace('{T9}', T8)); L.append('```'); L.append('')
        (HERE / 'lists' / f'{owner}.md').write_text('\n'.join(L), encoding='utf-8')
        print(owner, len(ms))

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'lists': lists()
    elif mode == 'sweep': sweep()
    else: sys.exit(1 if run(mode) else 0)
