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
             "holds his text", "holds no text",
             # sixth round
             "doorway going out", "puts that room back", "logged as owed", "logged as `not reached`", "the caption line",
             "put there by the manager's addendum", "after Phase 3 has made the look-sample unit both ways", "sits beside none",
             "turns back through a doorway into the room behind and stops there",
             # seventh round
             "without stopping to look", "walked without stopping", "the shortest a full pass can be", "and that room is as it stood",
             "the sound list with every prompt", "its prompt and its stated cost",
             "Brandon's pick of the model", "pick of the model", "waits for his pick", "wait for his pick", "before his pick", "after he picks", "until he picks",
             "the model he picked", "the model he picks", "He picks the model", "picks the sound model", "picks the model", "picked the sound model", "asks for his pick", "question of his pick",
             "these five as they read", "The four slots a start needs", "Four open lines", "The fifth open line", "The first four",
             "Repo is private:", "there for Brandon to run", "expect it to cost about that many times more",
             "together with the render host", "asked with the resolution", "asks it with the resolution", "the question for the final resolution and the render host",
             "until all are held", "rising water or sand", "(roots, vines, rubble, sand)", "Rooms that break, flood and fill",
             "the kit is a draft and nothing starts from it",
             "Hunyuan", "Tencent", "Meshy", "Tripo", "TRELLIS", "Trellis",
             "builder read", "builder-read", "reviews7", "reports7", "eventh check", "eventh round", "closing read",
             # seventh round, from the reports
             "passed on Brandon's answer",
             # eighth round
             "not a spend of his", "neither a sign-up nor a spend", "`reference-derby` is loaded first", "Load the skill `reference-derby`",
             "`reference-derby` before the working pictures", "finished and posted", "say yes to the room test only", "when he is asked",
             "once for all parked units together", "No paid sound call", "no paid sound call", "no paid call, not even a test", "No paid call is made, not even a test",
             "no paid call is made, not even a test", "no paid call is made, as with the cap", "No paid call was made before the config held", "No paid call is made until the cap",
             "no number no paid call is made", "not a number no paid call is made",
             "numeric cap", "ElevenLabs (every generated sound; `kit/12-SOUND.md`). UNKNOWN: read in Phase 0",
             "what the credits kept for your notes are for", "Does the motion clip look like"]
GONE = {'swamp': ["129.9", "202.5", "267", "362", "6:02", "36.3", "125 s", "2.2 m before", "f2c49e45",
                  "the idol on the ground in front of the walker",
                  # sixth round
                  "half a second", "half second", "one whole swing", "outside the window", "against a wall the starts",
                  "steps in there", "touches a wall or a pier", "goes through its middle",
                  # seventh round
                  "come down the log run on straight lines", "lists on straight lines 0.1 m apart", "with its shafts)", "One hero thing (Hero things): the alligator",
                  "the layout's one sun-shaft point", "the shafts outside are made", "route at walking speed",
                  # eighth round
                  "The far things", "those far things", "far things of", "for near views", "with the round door and the tree (unit", "through the fog, and no nearer",
                  "Does the boardwalk look like"],
        'desert': ["the side room", "gone or is pale", "5 m long, 6 m wide", "carried in the hand to the burial", "once the torches down the hall",
                   "-71.0", "the mask on the ground in front of the walker", "for where he is",
                   "he came into that room by", "other hand, lit if it was lit", "to the other hand",
                   # sixth round
                   "on the gallery side", "what the first hand holds",
                   # seventh round
                   "is not with the walker", "the other five points sit", "then fully lit at", "in shadow, in water",
                   "pillars 1 to 4", "fourth pillars", "where it rides on a walker standing", "shards, bones",
                   # eighth round
                   "is seen in neither", "still in its end bay and not seen", "the scorpion is not shown", "does not show the scorpion",
                   "The scorpion is not in this stop", "Does the gallery of kings look like"]}
EXPECT_SHA = {'swamp': {'world/layout.json': 'c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486',
                        'sound/cues.json': 'c15da6e49d6e6f7a18fd742e9ced17da5ed5707030440f025b7f914899c7b879',
                        'world/inventory.json': '03a2ea5bc6fa2c2f2db6b4d9678fa3ca787db45f5d0ca63bdcb7be19bfeb0e80'},
              'desert': {'world/layout.json': 'b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8',
                         'sound/cues.json': 'cdb39f3e17193760987fa4228f74fba9ced3d60577d54d413a432c446fda3ccf',
                         'world/inventory.json': '53bbcc174196d2c7ab114cdcab0e50098744aca8314b6b51e99f62b05f21d5b2'}}
problems = 0
def P(*a):
    global problems; problems += 1; print('  PROBLEM:', *a)
KIT_TOP = {'AGENTS.md', 'README.md', 'kit', 'config', 'world', 'sound'}
def files(kd):
    for p in sorted(kd.rglob('*')):
        rel = p.relative_to(kd)
        if rel.parts[0] not in KIT_TOP: continue   # at the root of a repo only the kit's own files are read
        if p.is_file() and not (set(rel.parts[:-1]) & SKIP_DIRS):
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
    # the kit's folder: a preview (KIT_PREVIEW=<folder that holds S/ and D/>), the draft folder, or, once the kit is at the root, the repo itself
    if os.environ.get('KIT_PREVIEW'): kd = Path(os.environ['KIT_PREVIEW'])/('S' if name == 'swamp' else 'D')
    elif (repo/'planning'/'kit-draft'/'AGENTS.md').exists(): kd = repo/'planning'/'kit-draft'
    else: kd = repo
    AT_ROOT = (kd == repo)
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
    want = {'README.md': 2, 'config/showcase.json': 6, 'kit/10-KICKOFF.md': 4, 'kit/CLOCK.json': 1}
    if slots != want: P('slots are', slots, 'expected', want)
    else: print('  slots ok:', slots)
    for k in ['hold.liftedWords', 'quality.hours', 'review.words', 'keysPendingWords', 'film.finalResolution', 'elevenlabs.cap']:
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
    if e.get('soundModelWords') != "Brandon has named no model. The first pass is bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum.": P('elevenlabs.soundModelWords:', e.get('soundModelWords'))
    if e.get('soundModel') != 'eleven_text_to_sound_v3': P('elevenlabs.soundModel:', e.get('soundModel'))
    if e.get('heldForNotes') != "Not set yet. The manager sets it with the cap: by the same edit before a build has started, by the same addendum once one has. The manager's proposal in the Sound List (Dec 1, 2026) was 2,000 at a cap of 15,000.": P('elevenlabs.heldForNotes:', e.get('heldForNotes'))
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
        for w in ['/home/user' + '/workspace', 'custom-cred:', 'brandon.' + 'church@', 'CONTRACT-CHANGES', 'KIT-DESIGN', 'FIX-LIST']:
            if w in t: P(f'"{w}" in {p.relative_to(kd)}')
        for m in re.finditer(r'\bC(4[1-9]|[5-9][0-9]|[1-9][0-9][0-9])\b', t):  # every entry number from C41 up; two-digit cue ids are skipped below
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
            # a point the layout names in a note in round brackets counts as a point of the layout
            for m in re.finditer(TRI.replace(r'\[', r'\(').replace(r'\]', r'\)'), o): pts.add(tuple(round(float(g), 3) for g in m.groups()))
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
    if 'For each doorway between two rooms of the escape' not in R('kit/08-BUILD-ORDER.md'): P('kit/08-BUILD-ORDER.md, Phase 4: no list for each doorway between two rooms of the escape')
    terms = 'quotes the terms for what it makes'
    if terms not in str(cfg['method'].get('sceneryNote', '')): P('method.sceneryNote does not carry the terms sentences')
    if terms not in R('kit/03-METHOD.md'): P('kit/03-METHOD.md does not carry the terms sentences for scenery')
    if "in the licence's own words, and it is yours to decide" not in R('kit/10-KICKOFF.md'): P('kit/10-KICKOFF.md does not carry the licence sentence')
    if 'shown or used' not in R('kit/01-BRIEF.md'): P('kit/01-BRIEF.md does not carry the licence clause')
    row5 = [l for l in R('kit/PROGRESS.md').splitlines() if l.startswith('| 5 |')]
    if len(row5) != 1 or 'owed' not in row5[0] or '`not reached`' not in row5[0] or 'Open items' not in row5[0]: P('kit/PROGRESS.md, Phase 5 row does not say owed / not reached / Open items')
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
    # 15 sixth round: the logs, the round door, the escape's point, things that come back, small places
    def need(words, where, label=None):
        for rel in where:
            src = cfg_text if rel == 'config' else R(rel)
            if isinstance(words, str):
                if words not in src: P(f'"{label or words}" is not in {rel}')
            elif not words.search(src): P(f'/{label or words.pattern}/ is not in {rel}')
    def cfg_strings(o, out):
        if isinstance(o, dict):
            for v in o.values(): cfg_strings(v, out)
        elif isinstance(o, list):
            for v in o: cfg_strings(v, out)
        elif isinstance(o, str): out.append(o)
        return out
    cfg_text = '\n'.join(cfg_strings(cfg, []))
    dn = cfg['danger']['note']; mn = cfg['messages']['note']; mln = cfg['messages'].get('neededLaterNote', '')
    md_all = ['kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md']
    # the walker's shape
    if 'round, seen from above' not in cfg['walk'].get('note', ''): P('walk.note does not say the shape is round, seen from above')
    need('round, seen from above', ['kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/05-ARCHITECTURE.md', 'kit/PROGRESS.md'])
    need('It is never drawn in the world; the `colliders` view shows it.', ['kit/PROGRESS.md'])
    if 'It is never drawn.' in R('kit/PROGRESS.md'): P('"It is never drawn." is still in kit/PROGRESS.md')
    # the escape's point
    room_re = re.compile(r"room of (his|the walker's) set-back point")
    if not room_re.search(dn): P('danger.note does not say "the room of his set-back point"')
    need(room_re, md_all)
    if 'point going out' not in dn: P('danger.note does not say when a room counts (its point going out)')
    need('point going out', md_all)
    first = 'the heart' if name == 'swamp' else 'the burial chamber'
    stuff = 'water' if name == 'swamp' else 'sand'
    if f'At the start of the escape the room is the first one, {first}' not in dn: P('danger.note does not name the first room of the escape')
    need(f'At the start of the escape the room is the first one, {first}', ['kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need(f'at the start of the escape, {first}', ['kit/05-ARCHITECTURE.md'])
    behind = re.compile(rf"The {stuff} of a room behind (his|the walker's|the|that) (set-back )?point")
    if not behind.search(dn): P('danger.note does not say what the ' + stuff + ' of a room behind does')
    need(behind, md_all)
    n_doors = '(three here)' if name == 'swamp' else '(five here)'
    need(n_doors, ['kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
    need('each doorway between two rooms of the escape', ['kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md'])
    # things that come back, and the words for a thing let go
    for k, v in (('messages.note', mn), ('messages.neededLaterNote', mln)):
        if 'gets no dropped words' not in v: P(k, 'does not say a thing that cannot be reached gets no dropped words')
    if 'words already showing for it go at once' not in mn: P('messages.note does not say words already showing go at once')
    if 'sees its dropped words there instead' not in mn or 'if he never picked it up' not in mn: P('messages.note does not tell the shut way forward for a thing let go')
    need('no dropped words', ['kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/PROGRESS.md'])
    need('dropped words there', ['kit/02-SUBJECT.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/PROGRESS.md'])
    need('it can be carried to', ['kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md'])
    for rel in ('kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md'):
        for i, l in enumerate(R(rel).splitlines(), 1):
            for m in re.finditer(r'into every (such place|place the walker cannot reach)(?! (that )?it can be carried to)', l):
                P(f'{rel}:{i}: "{m.group(0)}" without "it can be carried to"')
    # Phase 5 and Review stop 2
    need('one line under Open items', ['kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('With no cap the silent events and the reason are logged as well.', ['kit/08-BUILD-ORDER.md'])
    need('or the stop is owed as `kit/08-BUILD-ORDER.md`, Phase 5, says', ['kit/07-QUALITY-BAR.md'])
    # the prompt text
    pn_ = str(film.get('promptNote', ''))
    if 'the Builder writes it word for word into promptText' not in pn_ or "the manager's addendum puts it there" not in pn_: P('film.promptNote does not say who puts the prompt text in')
    need('writes it word for word into `film.promptText`', ['kit/08-BUILD-ORDER.md'])
    need('`film.promptText` is not one of these', ['kit/addenda/README.md'])
    # a unit whose test view stands at no picture's camera
    none_views = [vn for vn, v in cfg['views'].items() if isinstance(v, dict) and v.get('beside') == 'none' and vn.endswith('.test')]
    want_nv = {'swamp': ['alligator.test', 'hands.test'], 'desert': ['hands.test', 'scorpion.test']}[name]
    if sorted(none_views) != want_nv: P('test views with beside none are', sorted(none_views), 'expected', want_nv)
    for vn in none_views:
        if 'no picture at its camera' not in json.dumps(cfg['views'][vn]): P('views.' + vn, 'does not say "no picture at its camera"')
    need('no picture at its camera', ['kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
    for rel in ('kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/05-ARCHITECTURE.md', 'kit/09-QA-GAUNTLET.md'):
        for i, l in enumerate(R(rel).splitlines(), 1):
            if 'no picture beside it' in l and 'formats.sceneStill' not in l and 'walker' not in l.replace("the walker's eye", ''):
                P(f'{rel}:{i}: "no picture beside it" in a line that is neither the size line nor on the walker\'s stills')
    ef = cfg['export']['files']
    want_name = f'{pn} - <Unit> Beside Its Look Targets <NN> - <Res>.png'
    if ef.get('unitStillLookTargets') != want_name: P('export.files.unitStillLookTargets is', ef.get('unitStillLookTargets'))
    efk = list(ef.keys())
    if 'unitStillLookTargets' in efk and 'unitStill' in efk and efk.index('unitStillLookTargets') != efk.index('unitStill') + 1: P('export.files.unitStillLookTargets does not follow unitStill')
    if 'unitStillLookTargets' not in str(cfg['export'].get('note', '')): P('export.note does not tell unitStillLookTargets')
    need('A unit\'s test view whose `beside` is "none" is put beside its look targets', ['kit/05-ARCHITECTURE.md'])
    need('the `Attached files:` line of the `REVIEW` block', ['kit/08-BUILD-ORDER.md'])
    # a service's terms; the scenery switch
    # the addenda README opens a sentence with it ("It names"), the gauntlet carries it mid-sentence: either case is the entry's wording
    need(re.compile(r'[Ii]t names the service and quotes its terms; where the terms limit where what it makes may be shown or used, it quotes Brandon\'s own decision on that limit'), ['kit/addenda/README.md', 'kit/09-QA-GAUNTLET.md'], 'it names the service and quotes its terms ... Brandon\'s own decision on that limit')
    sn = str(cfg['method'].get('sceneryNote', ''))
    if 'Once it is on, Phase 3 makes the look-sample unit both ways and the manager picks by the score; until that pick is written in a second addendum, every other unit is made the baseline way.' not in sn: P('method.sceneryNote does not carry the new order of the switch')
    if name == 'swamp':
        need('five starts in a row', ['kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        need('two whole swings', ['kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        need('0.75 m', ['kit/02-SUBJECT.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        if 'no wider than 0.75 m and no longer than 1.6 m' not in dn: P('danger.note does not give the log seen from above')
        need('by z -7.0', ['kit/02-SUBJECT.md', 'kit/PROGRESS.md'])
        # the logs lie along the corridor, said in words (the add-on of the sixth round)
        need('Each log lies along the corridor, as `world/layout.json` gives it: the 1.6 m runs along the corridor and the 0.75 m across it. The first log reaches from z -1.6 to z -3.2, the second from z -3.6 to z -5.2 and the third from z -5.6 to z -7.2.', ['kit/02-SUBJECT.md'], 'Each log lies along the corridor ... the third from z -5.6 to z -7.2')
        logs_l = [x for x in layout['areas'][5]['solids'] if x['name'].startswith('Spiked log')]
        spans = [(round(x['centre'][2] + x['length']/2, 3), round(x['centre'][2] - x['length']/2, 3)) for x in logs_l]
        if [x.get('axis') for x in logs_l] != ['z']*3 or spans != [(-1.6, -3.2), (-3.6, -5.2), (-5.6, -7.2)]: P('the layout no longer gives the three logs along the corridor at the spans 02 prints:', spans)
        need('or one of its spikes meets', ['kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        if 'or one of its spikes meets' not in dn: P('danger.note does not say the spikes count')
        need('keep one swing time', ['kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        need('about 0.5 s on that line and about 0.6 s along the wall', ['kit/02-SUBJECT.md'])
        need('when the unit `logrun` lands', ['kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md'])
        need('When `logrun` lands', ['kit/08-BUILD-ORDER.md'])
        need('is stopped or turned aside by a wall or a pier', ['kit/07-QUALITY-BAR.md'])
        # the round door
        for w in ('A walker who keeps heading for the gap gets through', 'up to 0.8 m', 'UNKNOWN until one is used', 'lies in line with the corridor\'s wall'):
            if w not in dn: P(f'danger.note does not say "{w}"')
            need(w, ['kit/02-SUBJECT.md', 'kit/PROGRESS.md'])
        need('up to 0.8 m', ['kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
        need('comes to a stop at the round door', ['kit/07-QUALITY-BAR.md'])
        need('heads for the last gap gets through', ['kit/09-QA-GAUNTLET.md'])
        need('the walker\'s stills are not', ['kit/05-ARCHITECTURE.md'])
        # settled lines changed in this round say when (the body, the logs, the round door, a catch; and the new line)
        pl = [l for l in R('kit/PROGRESS.md').splitlines() if l.startswith('- Dec ')]
        for key in ("the walker's body has a width", 'the three logs are passed in one go', "the round door's last gap", 'a catch does three things'):
            hit = [l for l in pl if key in l[:200]]
            if len(hit) != 1 or '4:11 AM MT' not in hit[0].split('(the manager', 1)[0]: P(f'kit/PROGRESS.md: the settled line on "{key}" does not say it changed at 4:11 AM MT')
    if name == 'desert':
        if 'the hand that held it gives way' not in mln or 'Neither the torch nor the mask is ever let fall by this rule.' not in mln: P('messages.neededLaterNote does not carry the rule for two full hands')
        need('the hand that held it gives way', ['kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md', 'kit/PROGRESS.md'])
        need('the other hand gives way instead', ['kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md', 'kit/PROGRESS.md'])
        need('each way round', ['kit/07-QUALITY-BAR.md'])
        if 'any fall into the shaft is a catch like the others' not in dn: P('danger.note does not rule a fall into the shaft in the escape')
        need('fall into the shaft', ['kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        need('steps off the near ledge where the span was', ['kit/07-QUALITY-BAR.md'])
        key_cause = [c for c in cfg['danger']['causes'] if c.get('what') == 'the rising sand in the escape: the key room']
        if len(key_cause) != 1 or key_cause[0].get('setBackTo') != "[0, -3.5, -70.0], its far door, the door to the gallery, on the door's own line": P('the key room\'s point in danger.causes reads:', key_cause and key_cause[0].get('setBackTo'))
        need("the door to the gallery, on the door's own line", ['kit/02-SUBJECT.md', 'kit/PROGRESS.md'])
        fall = [c for c in cfg['danger']['causes'] if c.get('what') == 'a fall from the bridge']
        if len(fall) != 1 or fall[0].get('setBackTo') != 'the near ledge of the bridge': P('the cause "a fall from the bridge" changed:', fall)
        if 'sees its dropped words the same way' not in mn: P('messages.note does not tell the brush at the door seal')
        # the entry writes the key in code marks (`dropped`); a kit file may carry it with or without them
        need(re.compile(r'sees its `?dropped`? words the same way'), ['kit/02-SUBJECT.md', 'kit/03-METHOD.md'], 'sees its dropped words the same way')
        pl = [l for l in R('kit/PROGRESS.md').splitlines() if l.startswith('- Dec ')]
        for key in ("the walker's body has a width", 'a catch does three things', "the key room's set-back point is", 'the hand that held it gives way'):
            hit = [l for l in pl if key in l]
            if len(hit) != 1 or '4:11 AM MT' not in hit[0].split('(the manager', 1)[0]: P(f'kit/PROGRESS.md: the settled line on "{key}" does not say it changed at 4:11 AM MT')
    # 16 seventh round (closing)
    # 16a the hold's slot
    ck = list(cfg.keys())
    if 'hold' not in ck or ck.index('hold') != ck.index('plan') + 1: P('the key hold does not follow plan')
    hold = cfg.get('hold', {})
    if hold.get('liftedWords') != "<FILL (Brandon's words, with date): his word lifting the hold on the final plan, in words that name it.>": P('hold.liftedWords is:', hold.get('liftedWords'))
    hn = str(hold.get('note', ''))
    for w in ('3:29 PM MT: "Hold off on writing the finalize plan"', '7:06 PM MT: "let\'s just hold off on the final plan so all questions have been answered"', 'A yes to the pictures, to the numbers or to the review stops is not that word.', 'While liftedWords is open nothing starts from the kit (kit/08-BUILD-ORDER.md, Before Phase 0, in every task).', "The manager's call (Dec 2, 2026)."):
        if w not in hn: P(f'hold.note does not carry: {w}')
    need('`hold.liftedWords`', ['AGENTS.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md', 'README.md'])
    need('these six as they read', ['kit/08-BUILD-ORDER.md'])
    need('The five slots a start needs', ['kit/09-QA-GAUNTLET.md'])
    need('Five open lines', ['kit/10-KICKOFF.md']); need('The sixth open line', ['kit/10-KICKOFF.md'])
    need('The first five', ['kit/PROGRESS.md'])
    need('prints nothing, or only the ElevenLabs cap', ['README.md'])
    # 16b "Not picked yet" stands for the quality hours alone
    for q in files(kd):
        if q.suffix not in ('.md', '.json'): continue
        rel = str(q.relative_to(kd)); n = q.read_text(errors='replace').count('Not picked yet')
        wantn = {'config/showcase.json': 1, 'kit/CLOCK.json': 1, 'kit/05-ARCHITECTURE.md': 1}.get(rel, 0)
        if n != wantn: P(f'"Not picked yet" stands {n} times in {rel}, expected {wantn}')
    # 16c words banned by pattern
    for q in files(kd):
        if q.suffix not in ('.md', '.json'): continue
        rel = str(q.relative_to(kd)); t = q.read_text(errors='replace')
        for pat, why in ((r'(?i)asked together', 'the resolution and the render host are not asked together'),
                         (r'(while a|once no) stand-in is left in the look-sample unit(?! or shows in anything the stop shows)', 'stop 1: "or shows in anything the stop shows" does not follow'),
                         (r'(?i)(rows?|buying|sounds?) [^.]{0,60}waits? (for|on) (his|your|Brandon\'s) pick', 'a row of buying waits on a pick of his')):
            for m in re.finditer(pat, t):
                P(f'{rel}:{t.count(chr(10), 0, m.start()) + 1}: "{m.group(0)}": {why}')
    # 16d the length of a visit
    wm = cfg['walk']
    split = {'swamp': ('215 s', '153 s', '232 s'), 'desert': ('294 s', '220 s', '86 s')}[name]
    for w in split + ('planned stops', 'it is not how long a visit is'):
        if w not in wm.get('measuredNote', ''): P(f'walk.measuredNote does not carry "{w}"')
    fb = "If it runs short, the build first takes the named fallback of kit/03-METHOD.md, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one FOR THE MANAGER: line with the length."
    if fb not in wm.get('minPlayMinutesNote', ''): P('walk.minPlayMinutesNote does not carry the sentence on a short play')
    need('planned stops', ['kit/01-BRIEF.md', 'kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md'])
    need('takes the named fallback of', ['AGENTS.md', 'kit/01-BRIEF.md', 'kit/02-SUBJECT.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md'])
    un = cfg['method']['unknowns']
    want_rows = 12 if name == 'swamp' else 11
    if len(un) != want_rows: P('method.unknowns has', len(un), 'rows, expected', want_rows)
    if len(un) >= 11:
        r11 = un[10]
        if r11.get('unknown') != 'A whole play of at least walk.minPlayMinutes minutes': P('unknown row 11 is:', r11.get('unknown'))
        if set(r11.keys()) != {'unknown', 'method', 'earlyTest', 'fallback'}: P('unknown row 11 has the fields', sorted(r11.keys()))
        if 'Taken by the build itself' not in r11.get('fallback', '') or 'a pause is never frozen' not in r11.get('fallback', ''): P('unknown row 11, fallback, is not the entry\'s')
    exc = 'One fallback the build takes itself, without asking: the one for the length of the play (The performer).'
    if exc not in cfg['method'].get('note', ''): P('method.note does not carry the exception')
    need(exc, ['kit/03-METHOD.md'])
    # 16e sound: the manager's pick; the credits kept
    o1 = "1. The model test (elevenlabs.modelTest), on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on elevenlabs.soundModel"
    if e.get('order', [None])[0] != o1: P('elevenlabs.order, row 1, is:', e.get('order', [None])[0])
    if len(e.get('order', [])) != 7: P('elevenlabs.order has', len(e.get('order', [])), 'rows, expected 7')
    stops = cfg['review']['stops']
    want_shows = 'the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which'
    if not any(x.get('shows') == want_shows for x in stops): P('review.stops, stop 2, shows is not the entry\'s:', [x.get('shows') for x in stops][1:2])
    need("the manager's pick (Dec 2, 2026)", ['kit/12-SOUND.md'])
    need('the model in use', ['kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md', 'kit/12-SOUND.md', 'kit/PROGRESS.md'])
    need('`elevenlabs.heldForNotes`', ['AGENTS.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/12-SOUND.md'])
    need('Nothing more is bought until the manager has answered.', ['kit/12-SOUND.md'])
    # 16f small exact words
    need('(the sound list: every sound, its length and its stated cost; it holds no prompt text)', ['kit/00-README.md'])
    need('What a sound is, how long it is and its stated cost', ['kit/00-README.md'])
    need('There is no file 11. The sound file keeps the number 12 it has in the VR Poker kit.', ['kit/00-README.md'])
    need('read once, to know what Brandon was told and asked. It is for Brandon and the manager, and you do not act on it.', ['kit/00-README.md'])
    for w in ('ESTIMATED', 'CHOSEN', 'CALCULATED', 'RULED', 'MEASURED', 'STATED', 'UNKNOWN'): need(w, ['kit/00-README.md'])
    need('Nothing unchanged is rendered again. A chunk is keyed by its take, its tier, its size and the commit of the code that draws it; a chunk whose key has not changed is reused, and the render log names the chunks reused and the chunks drawn.', ['kit/05-ARCHITECTURE.md'], 'Nothing unchanged is rendered again ...')
    need('Stage: the build is frozen and the last deliverables are being finished; the chat\'s title can move to (Showcase).', ['kit/08-BUILD-ORDER.md'])
    need('Stage: delivered; the chat\'s title can move to (Ready for Review).', ['kit/08-BUILD-ORDER.md'])
    need('so it may cost about that many times more', ['AGENTS.md', 'kit/03-METHOD.md'])
    need('`probe` mode stays in the build for the Quest stage. Nobody is asked to run it.', ['kit/09-QA-GAUNTLET.md'])
    need('Repo: public. MEASURED by the planner, Dec 2, 2026, 5:32 AM MT.', ['kit/PROGRESS.md'])
    if not str(cfg['repo'].get('sharedRulesNote', '')).startswith("The studio's shared rules, the repo studio-workflow. That repo is private (MEASURED by the planner, Dec 2, 2026): the lead reads it with Brandon's sign-in."): P('repo.sharedRulesNote does not begin as ruled')
    need('Render host: Asked before the final render, after the final resolution, with the measured numbers. Cloud until then', ['kit/10-KICKOFF.md'])
    need('the room of that point is as it stood', ['kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'] + (['kit/09-QA-GAUNTLET.md'] if name == 'swamp' else []))
    need('until all are with him, in a hand or in the place where each rides', ['kit/08-BUILD-ORDER.md'])
    need('Why Metal Cabin alone (the manager\'s call, Dec 2, 2026)', ['kit/03-METHOD.md'])
    need('World Labs Atlas', ['config', 'kit/03-METHOD.md', 'kit/06-ASSETS.md', 'kit/10-KICKOFF.md'])
    for u in ('https://docs.worldlabs.ai/discontinuation', 'https://docs.atlas.worldlabs.ai/terms-of-service.md', 'https://docs.atlas.worldlabs.ai/billing.md', 'https://docs.atlas.worldlabs.ai/splat-best-practices.md'):
        need(u, ['kit/03-METHOD.md'])
    need("the workspace's own picture generator", ['AGENTS.md', 'kit/03-METHOD.md', 'kit/06-ASSETS.md'])
    need('or shows in anything the stop shows', ['config', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md'])
    need('kit/sheets/', ['AGENTS.md', 'kit/00-README.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md'])
    need('`config/look.json`', ['kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md'])
    need('UNKNOWN: read in Phase 0', ['kit/06-ASSETS.md'])
    # 16g each world's own words
    u1, u7 = un[0], un[6]
    if name == 'swamp':
        if '(roots, vines, planks, duckweed)' not in u1.get('method', ''): P('unknown row 1, method, is not fitted to the Swamp')
        if u7.get('unknown') != 'Rooms that break and flood' or 'rising water as a moving surface with spray' not in u7.get('method', ''): P('unknown row 7 is not fitted to the Swamp:', u7.get('unknown'))
        if len(un) >= 12 and un[11].get('unknown') != 'Fog with sun shafts that the air moves through': P('unknown row 12 is:', un[11].get('unknown'))
        if len(un) >= 12:
            r12 = un[11]
            if r12.get('method') != "A fog volume that drifts on the fixed clock, lit along each eye ray where the sun reaches it through the canopy (a shadow map from the sun's direction); inside, the same from each opening's own light; not baked": P('unknown row 12, method, is:', r12.get('method'))
            if r12.get('earlyTest') != 'Phase 0, the heavy test scene (seconds a frame); Phase 3, the look-sample unit beside LOOK; inside, Phase 4, the unit roots as the second sample': P('unknown row 12, earlyTest, is:', r12.get('earlyTest'))
            if r12.get('fallback') != "Soft-edged volumes of light placed at the canopy's gaps and at the openings, varied by the drifting fog, with no shadow map": P('unknown row 12, fallback, is:', r12.get('fallback'))
        need('f the outdoor areas only area 1 holds a sun-shaft point in the layout', ['kit/03-METHOD.md'], 'of the outdoor areas only area 1 holds a sun-shaft point in the layout')
        need('The site sun\'s direction is not used inside', ['kit/03-METHOD.md'])
        need('Inside, areas 5, 7, 7a and 8 hold one each and area 6 holds three.', ['kit/05-ARCHITECTURE.md'])
        need('outside and inside: `kit/03-METHOD.md`, Fog and sun shafts', ['kit/04-LOOK.md'])
        need('The baked `openings` group holds the daylight of each opening on surfaces only; its shaft in the mist is drawn each frame the same way.', ['kit/04-LOOK.md'])
        need('tells for the inside, and each is checked beside its picture', ['kit/08-BUILD-ORDER.md'])
        need('does not start it over', ['kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md'])
        need('at walking and wading speed with the layout maker\'s planned stops and nothing more', ['config', 'kit/01-BRIEF.md', 'kit/02-SUBJECT.md', 'kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md'])
        # C148 (after C129 and C143): the line shows left and right of the deck
        need('and shows only to the left and to the right of the deck, never whole', ['config', 'kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md'])
        need('near the deck the line shows from `LOOK` for x from about -3.0 to -2.3 and from about 1.0 to 3.5, and from `S02` for x from about -1.6 to -1.2 and from about 0.8 to 3.4: to the left and to the right of the deck, and hidden between, so it is whole in neither', ['kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md'], 'near the deck the line shows from LOOK ... (C148)')
        for fp in files(kd):
            if fp.suffix not in ('.md', '.json') or 'world' in fp.relative_to(kd).parts[:-1]: continue
            src = fp.read_text()
            for w in ('only off to the right', 'about 0.9 to 3.2'):
                if w in src: P(f'"{w}" is still in {fp.relative_to(kd)}')
        need('ewer, larger pieces and more spray and stone dust; cut away in the film', ['config', 'kit/03-METHOD.md'], 'fewer, larger pieces and more spray and stone dust')
        if not un[3].get('earlyTest', '').startswith('Phase 3, in two parts: the lantern held up on the boardwalk in the shadow of the trunks'): P('unknown row 4, earlyTest, is:', un[3].get('earlyTest'))
        need('### Fog and sun shafts', ['kit/03-METHOD.md'])
        need('`sun` (the direct low sun outside, on surfaces; its shafts in the air are drawn each frame: Fog and sun shafts, below)', ['kit/03-METHOD.md'])
        need("reach the end of the corridor's walls (z -1.0) at places 0.1 m apart across its width and, from there, head for", ['kit/02-SUBJECT.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
        need("lists that reach the end of the corridor's walls at places 0.1 m apart across its width head for the last gap", ['kit/05-ARCHITECTURE.md'])
        need('One hero thing (Hero things): one causeway head, sculpted by script from its sheet `T-G`, with its surface, as it stands far off in `boardwalk.test` and in a close still at the film tier beside its sheet.', ['kit/08-BUILD-ORDER.md'], 'One hero thing (Hero things): one causeway head ...')
        need('the form of the idol in `S12b`', ['README.md'])
        need('a loose stone', ['kit/03-METHOD.md', 'kit/08-BUILD-ORDER.md'])
        if 'the rising water' not in json.dumps([x for x in cfg['settled'] if x.get('id') == 'SP2']): P('settled SP2 is not fitted to the Swamp')
    if name == 'desert':
        if '(rubble, loose rocks, drifted sand, clay jars)' not in u1.get('method', '') or 'more dark, hanging dust and depth of field' not in u1.get('fallback', ''): P('unknown row 1 is not fitted to the Desert')
        if u7.get('unknown') != 'Rooms that break and fill with sand' or 'rising sand as a moving surface with dust' not in u7.get('method', ''): P('unknown row 7 is not fitted to the Desert:', u7.get('unknown'))
        if un[5].get('fallback') != 'Shorter looks at it: partly hidden, in shadow': P('unknown row 6, fallback, is:', un[5].get('fallback'))
        wf = "The sun disc will not turn in the door seal until the walker has the torch, the pry bar and the sun disc, each in a hand or in the place where it rides (hands.items, ridesAt). The torch standing in the iron holder at the door seal is with him."
        if cfg['messages'].get('wayForward') != wf: P('messages.wayForward is:', cfg['messages'].get('wayForward'))
        need('The torch standing in the iron holder at the door seal is with him', ['kit/02-SUBJECT.md'])
        need('is neither in a hand nor in the place where it rides', ['kit/07-QUALITY-BAR.md', 'kit/09-QA-GAUNTLET.md'])
        need('the points of the gallery, the bridge room, the hall of pillars and the ramp sit', ['kit/PROGRESS.md'])
        need('then lit as `S08` and `LOOK` show it, six torches burning, at `gallery.look` beside `LOOK`', ['kit/03-METHOD.md'])
        need('six torches', ['kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
        need('Kings 1, 6, 3 and 4', ['kit/02-SUBJECT.md']); need('Kings 7, 2, 8 and 5', ['kit/02-SUBJECT.md'])
        need('left 1 to left 4, Kings 1, 6, 3 and 4', ['kit/02-SUBJECT.md', 'kit/PROGRESS.md']); need('right 1 to right 4, Kings 7, 2, 8 and 5', ['kit/02-SUBJECT.md', 'kit/PROGRESS.md'])
        need(re.compile(r'at the flame of the torch as a walker standing at the camera\'s place in plan holds it, in the hand `?hands\.items`? gives for the torch, lifted to light the way'), ['config', 'kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'], 'the carried light of the two stills is at the torch\'s flame')
        need('Both clips of Review stop 1 are taken on the performer\'s path in the gallery before the path point [2.6, -3.5, -94.85]', ['kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
        need('an iron holder', ['kit/03-METHOD.md', 'kit/08-BUILD-ORDER.md'])
        # C149, C150
        need('(459 seconds: `walk.measured.wayInSeconds` and `walk.measured.escapeRunSeconds` together)', ['kit/01-BRIEF.md'])
        if cfg['walk']['measured']['wayInSeconds'] + cfg['walk']['measured']['escapeRunSeconds'] != 459: P('wayInSeconds and escapeRunSeconds together are not 459')
        need("ends as its picture shows it, the gallery excepted: `S08` and `LOOK` show six of its sixteen torches lit, and the performer's path lights eight (`world/layout.json`, `on_planned_path`).", ['kit/03-METHOD.md'], 'the gallery excepted ... (C150)')
        g7 = [a7 for a7 in layout['areas'] if str(a7.get('id')) == '7'][0]
        if len(g7['fires']) != 16 or sum(1 for f7 in g7['fires'] if f7.get('on_planned_path') is True) != 8: P('layout, area 7: not sixteen fire points with eight on the planned path')
        if 'the rising sand' not in json.dumps([x for x in cfg['settled'] if x.get('id') == 'SP2']): P('settled SP2 is not fitted to the Desert')
    if 'only Brandon\'s word at Review stop 1 passes this' not in u1.get('earlyTest', ''): P('unknown row 1, earlyTest, is:', u1.get('earlyTest'))
    if 'If he says no at Review stop 1' not in u1.get('fallback', ''): P('unknown row 1, fallback, does not tell what a no brings')
    if 'World Labs Atlas' not in un[1].get('method', '') + un[1].get('earlyTest', ''): P('unknown row 2 does not name World Labs Atlas')
    # closing fixes from the verification read: C147, C151, C152, C153
    if 'is also a draft' in R('AGENTS.md'): P('"is also a draft" is still in AGENTS.md (C147)')
    need('The start check: `hold.liftedWords` must hold Brandon\'s own words lifting the hold on the final plan, with their date', ['AGENTS.md'])
    need('If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost,', ['kit/08-BUILD-ORDER.md'])
    if 'If `elevenlabs.cap` holds a number, test also' in R('kit/08-BUILD-ORDER.md'): P('08, Phase 0, step 7, still reads the account on the cap alone (C151)')
    need("still wait for his cap, or for the manager's addendum, its line under Status stays `not reached`", ['kit/PROGRESS.md'])
    hn = "hand: main is the walker's stronger hand, other is the other hand. No picture settles which side the main hand is: the builder picks the side once, for the whole film, before the first still that is judged, looking at where the approved pictures have the carried light fall (world/inventory.json), and logs it in kit/PROGRESS.md under Decisions made by the Builder (the manager's call, Dec 2, 2026)."
    if not cfg['hands']['note'].startswith(hn): P('hands.note does not begin as C153 has it:', cfg['hands']['note'][:120])
    if 'the one left' in cfg_text: P('"the one left" is still in the config (C153)')
    # eighth round: C154 to C167
    cj = json.load(open(kd/'sound'/'cues.json'))
    if cj.get('status') != "Draft. Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: Brandon's cap (elevenlabs.cap) and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap.": P('sound/cues.json, status, is:', cj.get('status'))
    if 'model_proposed' in cj or cj.get('model_picked') != cfg['elevenlabs']['soundModel']: P('sound/cues.json: model_picked is not elevenlabs.soundModel, or model_proposed still stands')
    if 'a record, not a cap and not a limit' not in cj.get('budget_note', '').replace('They are a record', 'a record'): P('sound/cues.json: budget_note does not mark the proposal as a record')
    for kk in ('proposed_cap', 'held_for_review'):
        if not isinstance(cj.get(kk), int): P('sound/cues.json:', kk, 'is not a number')
    if cj['totals']['retake_credits'] != cj['proposed_cap'] - cj['held_for_review'] - cj['totals']['first_pass_credits'] - cj['totals']['model_test_credits']: P('sound/cues.json: retake_credits is not the proposal less the kept credits, the first pass and the model test')
    need('`sound/cues.json` was brought in line with `config/showcase.json`', ['kit/PROGRESS.md'])
    need('A review stop asks one thing as well: approve it, or send notes.', ['AGENTS.md'])
    need('Each stop asks you one thing: approve it, or send notes.', ['kit/10-KICKOFF.md'])
    need('Each stop asks Brandon one thing: approve it, or send notes', ['config'])
    need('A parked unit is given no question of its own.', ['AGENTS.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md'])
    need('Parked units get no question of their own', ['kit/PROGRESS.md'])
    need('at stop 3 they get no question of their own, because approving the stop accepts every unit it shows', ['kit/08-BUILD-ORDER.md'])
    need('Terms: https://elevenlabs.io/terms-of-use and https://elevenlabs.io/creative-terms, Exhibit 4 (Sound Effects), section 2 (Use of Output)', ['kit/06-ASSETS.md'])
    need('So the build offers no sound on its own: not as a download, not as a sample, not as a library.', ['kit/06-ASSETS.md'])
    need('his plan now is UNKNOWN', ['kit/06-ASSETS.md'])
    need('Using it opens no new account and needs no card. It uses the credits of the chat it runs in: how many is UNKNOWN, and what bounds it is `work.takesPerAsset` takes of one asset.', ['AGENTS.md', 'kit/03-METHOD.md', 'kit/06-ASSETS.md', 'kit/PROGRESS.md'], 'the picture generator: no new account, no card, the chat\'s credits ...')
    need('no picture the build generates is committed to the public repo before Phase 0 has read them and written their row', ['AGENTS.md', 'kit/03-METHOD.md', 'kit/06-ASSETS.md', 'kit/PROGRESS.md'])
    need('no picture the build generates is committed before the row of the picture generator is written', ['kit/08-BUILD-ORDER.md'])
    need('It does not use `reference-derby`', ['AGENTS.md'])
    need('The skill `reference-derby` is not used: the build puts no round of pictures before Brandon and pushes no draft round.', ['kit/PROGRESS.md'])
    need('the room test is a separate yes of his, about $20 in all for both projects by the manager\'s arithmetic, and it needs a World Labs account that he would open himself', ['kit/03-METHOD.md'])
    need('the room test is a separate yes of yours, about $20 in all for both projects by the manager\'s arithmetic, and it needs a World Labs account that you would open yourself', ['kit/10-KICKOFF.md'])
    need('what making the whole first pass again on the other model would cost', ['kit/10-KICKOFF.md', 'kit/12-SOUND.md'])
    need('Stop 1 has no latest time, and after a no it is sent again as often as it takes: no number of rounds ends it.', ['kit/10-KICKOFF.md'])
    need('No call to ElevenLabs of any kind, not even a test, until Brandon gives a number.', ['kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md', 'kit/12-SOUND.md'])
    need('"Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides', ['AGENTS.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('Shows means in a straight line of sight in a frame of the stop, lit or not: the standins view decides (kit/05-ARCHITECTURE.md, Placeholders).', ['config'])
    need('the builder runs it on every frame of the two stills and the two clips before the stop is delivered', ['kit/08-BUILD-ORDER.md'])
    need('Each is made in a subfolder `sample/` of its unit\'s two folders', ['kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('A part is `built` when the `standins` view flags none of it in any frame of the stop; its row in `parts/PARTS.json` carries the mark `sample` until its unit has finished it.', ['kit/08-BUILD-ORDER.md'])
    need('the build team finishes each, takes the mark `sample` off its row in `parts/PARTS.json` and does not start it over, and what Phase 3 made is kept and built on', ['kit/08-BUILD-ORDER.md'])
    if name == 'swamp':
        need('(unit `crossing`; 42.4 % of the still beside `S02` and 29.8 % of the still beside `LOOK`, the water from 4.9 m)', ['kit/08-BUILD-ORDER.md'])
        need('(unit `landing`; 26.8 % of rays all round from the walker\'s eye, a point every half metre of the boardwalk\'s path)', ['kit/08-BUILD-ORDER.md'])
        need('288 pixels of `roots`, 79 of `sideroom` and 18 of `heart`, of 4,161,600', ['kit/08-BUILD-ORDER.md'])
        need('of the units crossing, causeway and gate in the two stills and of landing where a clip looks back', ['config'])
        need('In Phase 3 the quality team also builds the parts of `crossing`, `causeway`, `gate` and `landing` that a frame of Review stop 1 has in a straight line of sight', ['kit/05-ARCHITECTURE.md'])
        need('they have in sight the water beyond the broken end, the causeway and the temple front; a clip that looks back has the landing in sight', ['kit/10-KICKOFF.md'])
        for rel in ('kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/PROGRESS.md'):
            need('(unit `crossing`)', [rel]); need('(unit `causeway`)', [rel]); need('(unit `gate`)', [rel]); need('(unit `landing`)', [rel])
    if name == 'desert':
        need('its box in the layout takes 5,630 pixels of the still beside `S08` and 5,822 of the still beside `LOOK`, of 4,161,600, 0.14 % of each, from 32.3 m, and is in sight from all 81 points taken along the path', ['kit/08-BUILD-ORDER.md'])
        need('(2.2 m wide and 2.6 m high, 34.2 m from the camera of the still beside `S08`)', ['kit/08-BUILD-ORDER.md'])
        need('(unit `burial`; 0.21 % of the still beside `S08` and 0.22 % of the still beside `LOOK`, from 34.8 m)', ['kit/08-BUILD-ORDER.md'])
        need('(unit `keyroom`; 7.5 % of rays all round from the walker\'s eye, a point every half metre of the clips\' path)', ['kit/08-BUILD-ORDER.md'])
        need('and the far end is black. The scorpion is not where `LOOK` has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight', ['kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
        need('and the far end is black. The scorpion is not where LOOK has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight', ['config'])
        need('it is in a straight line of sight from every point of that path, so it is built as it rests before the stop is delivered', ['kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md'])
        need('of the unit burial through the far doorway in the two stills and of keyroom, bridge and pillars where a clip looks back', ['config'])
        need('In Phase 3 the quality team also builds the parts of `burial`, `keyroom`, `bridge` and `pillars` that a frame of Review stop 1 has in a straight line of sight', ['kit/05-ARCHITECTURE.md'])
        need('is built in Phase 3 in its own folders, `src/creatures/scorpion/` and `pipeline/blender/scorpion/`, by the build team, with its surface by the quality team', ['kit/05-ARCHITECTURE.md'])
        need('The far end stays dark, as in your pictures, and the scorpion does not come out in this stop.', ['kit/10-KICKOFF.md'])
        need('a clip that looks back has the key room in sight, through its open door', ['kit/10-KICKOFF.md'])
        for rel in ('kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/PROGRESS.md'):
            need('(unit `burial`)', [rel]); need('(unit `keyroom`)', [rel]); need('(unit `bridge`)', [rel]); need('(unit `pillars`)', [rel])
    # eighth round, after the writers' reports: C168 to C180
    for rel in ('AGENTS.md', 'kit/01-BRIEF.md', 'kit/03-METHOD.md', 'kit/06-ASSETS.md', 'kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md'):
        tt = R(rel)
        for w in ('never spend.', 'never spends.', 'never spends and', 'never spends outside', 'never signs up and never', 'never signs up for anything'):
            if w in tt: P(rel, 'still holds', repr(w), '(C168: never spends on a service)')
    if 'never signs up and never spends' in cfg_text: P('the config still holds "never signs up and never spends" (C168)')
    need('Like all work in a chat, it uses the credits of the chat it runs in; how many is UNKNOWN.', ['kit/10-KICKOFF.md'])
    need('any call to ElevenLabs needs the cap and the credits kept for his notes, each a number', ['kit/01-BRIEF.md'])
    if 'a paid call needs' in R('kit/01-BRIEF.md'): P('01 still says "a paid call needs" (C169)')
    need('the account is not read while the cap or the credits kept for his notes holds no number', ['kit/06-ASSETS.md'])
    need('at a review stop the kit departs from it and keeps the line to one thing', ['AGENTS.md'])
    need('at a review stop that line carries one thing here: approve the stop, or send notes', ['kit/00-README.md'])
    need('comes after `Decision needed:`, which stays the first line of the status', ['AGENTS.md', 'kit/00-README.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md'])
    if 'is a stand-in and never a pass' in R('AGENTS.md'): P('AGENTS.md still calls `6, clear` a stand-in (C171)')
    for rel in ('AGENTS.md', 'kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'):
        if 'no nearer' in R(rel): P(rel, 'still holds "no nearer" (C172)')
    if 'no nearer' in cfg_text: P('the config still holds "no nearer" (C172)')
    need('a `sample/` subfolder counts as a folder of its own while the quality team owns it', ['kit/05-ARCHITECTURE.md'])
    need('carries the mark `sample`', ['kit/03-METHOD.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('a unit goes to its critics with no row still marked `sample`', ['kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md'])
    need('the hands are among the things he checks at Review stop 1, with no question of their own', ['config', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md'])
    if "Brandon's eye is asked on the hands" in cfg_text or "pending Brandon's eye at Review stop 1" in cfg_text: P('the config still asks his eye on the hands at stop 1 (C177)')
    need('a generated one only once the row of the picture generator is written', ['kit/06-ASSETS.md'])
    need('"its picture", "the approved image" and "the approved composition" in this section mean its pending picture, shown as pending.', ['kit/04-LOOK.md'])
    if name == 'swamp':
        need('The alligator, which the two stills show, is built in Phase 3 in its own folders, `src/creatures/alligator/` and `pipeline/blender/alligator/`', ['kit/05-ARCHITECTURE.md'])
        need('The alligator is in both stills, where it glides off to the right of the deck, and is built in Phase 3 before the stop is delivered', ['config'])
        need('That one head is the one part of another unit that Phase 3 finishes for a near view', ['kit/03-METHOD.md'])
        need('from which the planks hide the alligator\'s line where it passes the deck', ['kit/08-BUILD-ORDER.md'])
        need('the parts of `crossing`, `causeway`, `gate` and `landing` that the frames of Review stop 1 have in sight; the alligator, which the two stills show;', ['kit/PROGRESS.md'])
    if name == 'desert':
        need('the stop is not delivered while the scorpion in its end bay is a stand-in', ['kit/08-BUILD-ORDER.md'])
        need('nothing or a glint', ['kit/04-LOOK.md', 'kit/08-BUILD-ORDER.md'])
        need('"Out of sight" is by the dark alone', ['kit/02-SUBJECT.md'])
        need('and a clip that looks down the gallery has it in sight too', ['kit/08-BUILD-ORDER.md'])
        need('the scorpion, made for the creature motion test and in sight where it rests;', ['kit/PROGRESS.md'])
        need('the scorpion (begun in Phase 3)', ['kit/PROGRESS.md'])
print('PROBLEMS:', problems)
