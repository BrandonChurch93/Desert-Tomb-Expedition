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
             "its still alone", "the escape's clock",
             # fifth round
             "at a slow walk", "more slowly than the layout's speeds", "changes the state in one way only",
             'with "Model Test" as its group', "(`hands.items`, `messages.neededLater`)",
             "A thing with no place to ride comes back on the ground",
             # fifth round, follow-up
             "holds his text", "holds no text"]
GONE = {'swamp': ["129.9", "202.5", "267", "362", "6:02", "36.3", "125 s", "2.2 m before", "f2c49e45",
                  "the idol on the ground in front of the walker"],
        'desert': ["the side room", "gone or is pale", "5 m long, 6 m wide", "carried in the hand to the burial", "once the torches down the hall",
                   "-71.0", "the mask on the ground in front of the walker", "for where he is",
                   "he came into that room by", "other hand, lit if it was lit", "to the other hand"]}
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
        for m in re.finditer(r'\bC(4[1-9]|[5-9][0-9])\b', t):
            ctx = t[max(0, m.start()-40): m.end()+40].replace('\n', ' ')
            if p.name == 'cues.json' or 'cue' in ctx.lower(): continue
            P(f'contract id {m.group(0)} in {p.relative_to(kd)}: ...{ctx}...')

    # 10 fifth round: the walker's body, the unreachable places, what comes back to the hand
    if cfg['walk'].get('bodyWidthM') != 0.4: P('walk.bodyWidthM is', cfg['walk'].get('bodyWidthM'), 'expected 0.4')
    wk = list(cfg['walk'].keys())
    if 'bodyWidthM' in wk and wk.index('bodyWidthM') != wk.index('eyeHeightM') + 1: P('walk.bodyWidthM does not follow walk.eyeHeightM')
    if 'bodyWidthM' not in str(cfg['walk'].get('note', '')): P('walk.note does not tell bodyWidthM')
    msg = cfg['messages']
    want_un = {'swamp': "in the deep pool of the flooded room past its kerb, in the water beside the boardwalk or the causeway away from the path, behind a shut door, under the water of the escape",
               'desert': "down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape"}[name]
    if msg.get('unreachable') != want_un: P('messages.unreachable is:', msg.get('unreachable'))
    if want_un not in str(msg.get('note', '')): P('messages.note does not carry the words of messages.unreachable')
    later = {x['thing']: x for x in msg.get('neededLater', [])}
    carried = 'idol' if name == 'swamp' else 'mask'
    if not str(later.get(carried, {}).get('returnsTo', '')).startswith("the walker's hand"): P('messages.neededLater', carried, 'returnsTo:', later.get(carried, {}).get('returnsTo'))
    if name == 'desert':
        if later.get('brush', {}).get('returnsTo') != 'the belt' or later.get('brush', {}).get('dropped') != 'Pick up your brush.': P('messages.neededLater has no brush as ruled:', later.get('brush'))
    if name == 'swamp':
        if later.get('disc', {}).get('returnsTo') != 'on the ground in front of the walker, within reach': P('the stone disc returnsTo changed:', later.get('disc'))
        if '2 s at the round door, 3 s getting into the boat' not in cfg['walk'].get('measuredNote', ''): P('walk.measuredNote does not say what the 11 s of stops are')
    esc_phrase = 'under the water of the escape' if name == 'swamp' else 'under the sand of the escape'
    for rel in ('kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md'):
        if esc_phrase not in (kd/rel).read_text(errors='replace'): P(f'"{esc_phrase}" is not in {rel}')
    for rel in ('kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md'):
        if '`walk.bodyWidthM`' not in (kd/rel).read_text(errors='replace'): P('`walk.bodyWidthM` is not cited in', rel)
    # 11 a point printed in a kit file or the config is a point of the layout (or a ruled one)
    layout = json.load(open(kd/'world'/'layout.json'))
    TRI = r'\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]'
    pts = set()
    def walk_pts(o):
        if isinstance(o, list):
            if len(o) == 3 and all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in o):
                pts.add(tuple(round(float(x), 3) for x in o))
            for x in o: walk_pts(x)
        elif isinstance(o, dict):
            for v in o.values(): walk_pts(v)
        elif isinstance(o, str):
            for m in re.finditer(TRI, o): pts.add(tuple(round(float(g), 3) for g in m.groups()))
    walk_pts(layout)
    RULED_PTS = {'swamp': set(), 'desert': {(0.0, -3.5, -70.0)}}[name]  # the key room's point in the escape (the manager's ruling)
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for m in re.finditer(TRI, t):
            tr = tuple(round(float(g), 3) for g in m.groups())
            if tr not in pts and tr not in RULED_PTS:
                P(f'point {list(tr)} in {p.relative_to(kd)}:{t.count(chr(10), 0, m.start()) + 1} is not a point of world/layout.json')
    # 12 Desert: each point of the escape lies in or on the edge of the room it is named for
    if name == 'desert':
        room = {'the burial chamber': 'burial', 'the gallery': 'gallery', 'the key room': 'keyroom', 'the bridge room': 'bridge', 'the hall of pillars': 'pillars', 'the ramp': 'ramp'}
        box = {a.get('unit'): a.get('bounds') for a in layout['areas']}
        seen = 0
        for c in cfg['danger']['causes']:
            w = c.get('what', '')
            if not w.startswith('the rising sand in the escape: '): continue
            rn = w.split(': ', 1)[1]
            m = re.match(TRI, c.get('setBackTo', ''))
            if rn not in room or not m: P('escape cause not read:', w, c.get('setBackTo')); continue
            pt = [float(g) for g in m.groups()]; b = box[room[rn]]; seen += 1
            if not all(b['min'][i] - 0.001 <= pt[i] <= b['max'][i] + 0.001 for i in range(3)):
                P('escape point', pt, 'of', rn, 'lies outside its room', b)
        if seen != 6: P('escape causes with a point:', seen, 'expected 6')
    # 13 a view or a cue named in a kit file exists
    cues = json.load(open(kd/'sound'/'cues.json'))
    cue_ids = set()
    def walk_ids(o):
        if isinstance(o, dict):
            if isinstance(o.get('id'), str): cue_ids.add(o['id'])
            for v in o.values(): walk_ids(v)
        elif isinstance(o, list):
            for x in o: walk_ids(x)
    walk_ids(cues)
    groups = ''.join(sorted({x[0] for x in cue_ids}))
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for m in re.finditer(r'(?<![A-Za-z0-9-])([' + groups + r'])(\d{2})(?![A-Za-z0-9])', t):
            if m.group(0) not in cue_ids and m.group(0) not in ids:
                P(f'cue {m.group(0)} in {p.relative_to(kd)}:{t.count(chr(10), 0, m.start()) + 1} is not in sound/cues.json')
        if p.suffix != '.md': continue
        for m in re.finditer(r'`([a-z0-9]+)\.(test|walker|look|film)`', t):
            if m.group(1) in top: continue
            if m.group(1) + '.' + m.group(2) not in cfg['views']:
                P(f'view {m.group(0)} in {p.relative_to(kd)}:{t.count(chr(10), 0, m.start()) + 1} is not in views')
    # 14 fifth round, follow-up: the prompt text's test, the torch, the escape's short form, the small places
    film = cfg['film']
    if film.get('promptText') != 'asked at the rough cut': P('film.promptText changed:', film.get('promptText'))
    if 'no longer reads "asked at the rough cut"' not in str(film.get('promptNote', '')): P('film.promptNote does not tell the test of film.promptText')
    R = lambda rel: (kd/rel).read_text(errors='replace')
    if R('kit/08-BUILD-ORDER.md').count('no longer reads "asked at the rough cut"') < 2 or 'still reads "asked at the rough cut"' not in R('kit/08-BUILD-ORDER.md'):
        P('kit/08-BUILD-ORDER.md does not tell the test of film.promptText in Phase 6 and Phase 7')
    if 'turns back through a doorway' not in R('kit/08-BUILD-ORDER.md'): P('kit/08-BUILD-ORDER.md, Phase 4: no list that turns back through a doorway')
    terms = 'quotes the terms for what it makes'
    if terms not in str(cfg['method'].get('sceneryNote', '')): P('method.sceneryNote does not carry the terms sentences')
    if terms not in R('kit/03-METHOD.md'): P('kit/03-METHOD.md does not carry the terms sentences for scenery')
    if "in the licence's own words, and it is yours to decide" not in R('kit/10-KICKOFF.md'): P('kit/10-KICKOFF.md does not carry the licence sentence')
    if 'shown or used' not in R('kit/01-BRIEF.md'): P('kit/01-BRIEF.md does not carry the licence clause')
    row5 = [l for l in R('kit/PROGRESS.md').splitlines() if l.startswith('| 5 |')]
    if len(row5) != 1 or 'owed' not in row5[0] or '`not reached`' not in row5[0]: P('kit/PROGRESS.md, Phase 5 row does not say owed / not reached')
    if 'in whatever phase' not in R('kit/12-SOUND.md'): P('kit/12-SOUND.md, 5. Spending does not say when the block of stop 2 comes after Phase 5')
    ejv = [l for l in R('kit/09-QA-GAUNTLET.md').splitlines() if l.startswith('- Every judged view')]
    if len(ejv) != 1 or 'look targets' not in ejv[0]: P('kit/09-QA-GAUNTLET.md, "Every judged view" does not carry the look-targets clause')
    if name == 'swamp':
        if 'The door shuts behind him once he is through.' not in cfg['danger']['note']: P('danger.note: the round door sentence is not split')
        if ', and shuts behind him once he is through. It never opens again' in cfg['danger']['note']: P('danger.note: the old round door sentence is still there')
    if name == 'desert':
        torch = [x for x in cfg['messages']['items'] if x.get('thing') == 'torch']
        want_t = "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit"
        if len(torch) != 1 or torch[0].get('returnsTo') != want_t: P('the torch returnsTo is:', torch and torch[0].get('returnsTo'))
        want_d = 'Each room of the escape is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus.'
        if want_d not in cfg['danger']['note']: P('danger.note does not carry the new sentence on the rooms of the escape')
        short = 'the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`'
        for rel in ('kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/PROGRESS.md', 'kit/12-SOUND.md'):
            if short not in R(rel): P('the short form of the escape\'s cause is not in', rel)
print('PROBLEMS:', problems)
