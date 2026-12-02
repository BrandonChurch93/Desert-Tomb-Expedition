#!/usr/bin/env python3
"""Manager's cross-kit checks on both planning/kit-draft trees. Read-only."""
import json, re, hashlib, sys, os, subprocess
from pathlib import Path
ROOT = Path(os.environ.get('KIT_REPOS', '/home/user' + '/workspace/repos'))  # the folder that holds both clones
PROJ = {'swamp': ROOT/'Swamp-Temple-Expedition', 'desert': ROOT/'Desert-Tomb-Expedition'}
SKIP_DIRS = {'world', 'sound', 'shared'}
GONE_BOTH = ["unlabelled", "the first sounds", "no cap set", "match still", "pending his last look in the same way",
             "back where it rides", "holds only that cut", "while the kit is a draft", "below eye height",
             "Review stop 2. programLufs", "settled by Brandon's ear at Review stop 2", "until his pick is in the config",
             "its still alone", "the escape's clock"]
GONE = {'swamp': ["129.9", "202.5", "267", "362", "6:02", "36.3", "125 s", "2.2 m before", "f2c49e45"],
        'desert': ["the side room", "gone or is pale", "5 m long, 6 m wide", "carried in the hand to the burial", "once the torches down the hall"]}
EXPECT_SHA = {'swamp': {'world/layout.json': 'c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486',
                        'sound/cues.json': 'a25d3f274bb58f01dba3d752353277fba0fad7bb566d57b6a369db6a3b7ec863',
                        'world/inventory.json': '03a2ea5bc6fa2c2f2db6b4d9678fa3ca787db45f5d0ca63bdcb7be19bfeb0e80'},
              'desert': {'world/layout.json': 'b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8',
                         'sound/cues.json': '392e86441589e1c8b1881448f2273332fdb6e69208bc665206aa95f0ad35aabc',
                         'world/inventory.json': '53bbcc174196d2c7ab114cdcab0e50098744aca8314b6b51e99f62b05f21d5b2'}}
problems = 0
def P(*a):
    global problems; problems += 1; print('  PROBLEM:', *a)
def files(kd):
    for p in sorted(kd.rglob('*')):
        if p.is_file() and not (set(p.relative_to(kd).parts[:-1]) & SKIP_DIRS):
            yield p
def get(c, dotted):
    cur = c
    for part in dotted.split('.'):
        m = re.fullmatch(r'(\w+)\[(\d+)\]', part)
        if m:
            cur = cur[m.group(1)][int(m.group(2))]
        elif isinstance(cur, dict) and part in cur:
            cur = cur[part]
        elif isinstance(cur, list):
            hit = [x for x in cur if isinstance(x, dict) and x.get('id') == part]
            if not hit: raise KeyError(dotted)
            cur = hit[0]
        else:
            raise KeyError(dotted)
    return cur
for name, repo in PROJ.items():
    kd = repo/'planning'/'kit-draft'
    print(f'=== {name}: {kd}')
    # 1 JSON validity
    for p in kd.rglob('*.json'):
        try: json.load(open(p))
        except Exception as e: P('bad JSON', p.relative_to(kd), e)
    cfg = json.load(open(kd/'config'/'showcase.json'))
    # 2 hashes
    for rel, want in EXPECT_SHA[name].items():
        got = hashlib.sha256((kd/rel).read_bytes()).hexdigest()
        if got != want: P('sha256 of', rel, 'is', got[:16], 'expected', want[:16])
    raw_cfg = (kd/'config'/'showcase.json').read_text()
    for rel, want in EXPECT_SHA[name].items():
        if rel.startswith('world/') and want not in raw_cfg: P('config does not carry sha256 of', rel)
    pn = 'Swamp Temple Expedition' if name == 'swamp' else 'Desert Tomb Expedition'
    for rel, src in [('world/layout.json', f'planning/{pn} - World Layout.json'), ('world/inventory.json', f'planning/{pn} - World Inventory.json'), ('sound/cues.json', f'planning/{pn} - Sound Cues.json')]:
        a, b = kd/rel, repo/src
        if not b.exists(): P('planning source missing:', src)
        elif a.read_bytes() != b.read_bytes(): P('kit copy differs from planning source:', rel, 'vs', src)
    # 3 gone words
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for w in GONE_BOTH + GONE[name]:
            for m in re.finditer(re.escape(w), t):
                line = t.count('\n', 0, m.start()) + 1
                ctx = t[max(0, m.start()-50): m.end()+50].replace('\n', ' ')
                # a figure inside a hex hash is not the figure
                if re.fullmatch(r'[0-9.:]+', w) and re.search(r'[0-9a-f]{12,}', t[max(0, m.start()-64): m.end()+64]) and re.search(r'[0-9a-f]', t[m.start()-1:m.start()]) and re.search(r'[0-9a-f]', t[m.end():m.end()+1]):
                    continue
                P(f'"{w}" in {p.relative_to(kd)}:{line}: ...{ctx}...')
    # 4 slots
    slots = {}
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        n = p.read_text(errors='replace').count('<FILL')
        if n: slots[str(p.relative_to(kd))] = n
    want = {'README.md': 2, 'config/showcase.json': 5, 'kit/10-KICKOFF.md': 4, 'kit/CLOCK.json': 1}
    if slots != want: P('slots are', slots, 'expected', want)
    else: print('  slots ok:', slots)
    for k in ['quality.hours', 'review.words', 'keysPendingWords', 'film.finalResolution', 'elevenlabs.cap']:
        try:
            v = get(cfg, k)
            if '<FILL' not in json.dumps(v): P('slot', k, 'is not a <FILL: ', str(v)[:80])
        except KeyError: P('slot key missing', k)
    # 5 config keys cited in md files exist
    top = set(cfg.keys())
    missing = {}
    for p in files(kd):
        if p.suffix != '.md': continue
        t = p.read_text(errors='replace')
        for m in re.finditer(r'`([a-zA-Z]+(?:\.[A-Za-z0-9_\[\]-]+)+)`', t):
            key = m.group(1)
            first = key.split('.')[0]
            if first not in top: continue
            if key in cfg['views']: continue
            try: get(cfg, key)
            except (KeyError, IndexError, TypeError):
                missing.setdefault(key, set()).add(str(p.relative_to(kd)))
    for k, fs in sorted(missing.items()): P('config key cited but absent:', k, 'in', sorted(fs))
    # 6 views with beside none have lookTargets in keys/keysPending
    ids = set()
    for kk in ('keys', 'keysPending'):
        v = cfg.get(kk)
        if isinstance(v, list): ids |= {x.get('id') for x in v if isinstance(x, dict)}
        elif isinstance(v, dict): ids |= set(v.keys())
    for vn, v in cfg['views'].items():
        if isinstance(v, dict) and v.get('beside') == 'none':
            lt = v.get('lookTargets')
            if not lt: P('view', vn, 'has no lookTargets')
            elif set(lt) - ids: P('view', vn, 'lookTargets not in keys/keysPending:', set(lt) - ids)
        elif isinstance(v, dict) and 'beside' in v and v['beside'] not in ids and v['beside'] != 'none':
            P('view', vn, 'beside', v['beside'], 'is not a key or pending key')
    # 7 elevenlabs words keys
    e = cfg['elevenlabs']
    if not str(e.get('soundModelWords', '')).startswith('Not picked yet.'): P('elevenlabs.soundModelWords:', e.get('soundModelWords'))
    if not str(e.get('capWords', '')).startswith('Not set yet.'): P('elevenlabs.capWords:', e.get('capWords'))
    if not str(cfg['quality'].get('pickedOn', '')).startswith('Not picked yet.'): P('quality.pickedOn:', cfg['quality'].get('pickedOn'))
    # 8 planning paths cited exist in the clone
    cited = {}
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for m in re.finditer(r'`((?:planning|references)/[^`]+)`', t):
            cited.setdefault(m.group(1), set()).add(str(p.relative_to(kd)))
    for c, fs in sorted(cited.items()):
        path = c.rstrip('/').rstrip('.').rstrip(',')
        if any(ch in path for ch in '<>*{'): continue
        if path in ('references/approved', 'references/approved/MANIFEST.sha256', 'references/cache', 'references/working'): continue  # made on his words or by the build
        if not (repo/path).exists(): P('cited path missing in clone:', c, 'in', sorted(fs)[:3])
    print('  cited planning/references paths:', len(cited))
    # 9 sandbox paths, private things
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for w in ['/home/user' + '/workspace', 'custom-cred:', 'brandon.church@', 'CONTRACT-CHANGES', 'KIT-DESIGN', 'FIX-LIST']:
            if w in t: P(f'"{w}" in {p.relative_to(kd)}')
        for m in re.finditer(r'\bC(4[1-9]|[5-7][0-9])\b', t):
            ctx = t[max(0, m.start()-40): m.end()+40].replace('\n', ' ')
            if p.name == 'cues.json' or 'cue' in ctx.lower(): continue
            P(f'contract id {m.group(0)} in {p.relative_to(kd)}: ...{ctx}...')
print('PROBLEMS:', problems)
