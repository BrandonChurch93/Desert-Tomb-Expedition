#!/usr/bin/env python3
"""Write addendum 006 (a status and its turn, and the cue list) into both repos from one template, one part of its own
for each project and one data file (cue_edits_006.json, made by build_cue_edits_006.py), and name it at the end of each
repo's kit/addenda/README.md. In the same step it changes sound/cues.json, its copy in planning/ and the numbers of
elevenlabs.list in config/showcase.json, and nothing else: no other config key and no kit file.
Nothing is written unless every line it points at is found exactly once by the words it begins with, every heading, rule,
config key, file and state it names exists, every rule of its own that it names exists, and the numbers add up.
Usage: make_addendum_006.py "<clock time, e.g. 1:40 AM MT>" [--repos <folder that holds both clones>] [--dry]
--dry writes nothing into a repo; the addendum and the three data files go to tmp_hist/006_dry_<Repo>/ instead."""
import sys, subprocess, re, json, hashlib, importlib.util
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
assert re.fullmatch(r"\d{1,2}:\d{2} (AM|PM) MT", now), now
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
DRY = '--dry' in sys.argv
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
PROJECT = {'Swamp-Temple-Expedition': 'Swamp Temple Expedition', 'Desert-Tomb-Expedition': 'Desert Tomb Expedition'}
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
NAME = '006-a-status-and-its-turn-cue-list.md'
N004 = 'kit/addenda/004-the-card-second-version.md'
N005 = 'kit/addenda/005-calls-of-the-night-sound-test-parts.md'
S = 'kit/12-SOUND.md'
LINE5_START = "- `005-calls-of-the-night-sound-test-parts.md`, from the manager, Dec 3, 2026, after the build started:"
LINE6 = ("- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: a status ends its turn and is written for Brandon alone, "
         "and lines for the manager go by mail; what may be bought now, read narrowly; and, in its Part C, this project's cue list as it now stands, "
         "with the rows for the table. It changes `sound/cues.json`, its copy in `planning/` and the numbers of `elevenlabs.list`, and no other config key or kit file. "
         "It is read whole when it arrives and with the whole readings of a phase; Part A of 004 stays what is read after a compaction.")

# placeholder -> (file, the words its one line begins with)
LINES = {
    'l_005_r3': (N005, 'Rule 3. A status does not end the turn.'),
    'l_005_r32': (N005, 'Rule 32. What may be bought now.'),
    'l_005_r41': (N005, 'Rule 41. '),
    'l_005_r43': (N005, 'Rule 43. '),
    'l_004_r12': (N004, 'Rule 12. Mail to the manager'),
    'l_to_manager': ('AGENTS.md', '- To reach the manager, put a line'),
    'l_first_line': ('AGENTS.md', '- The first line of every status is'),
    'l_parked': ('AGENTS.md', '- A parked unit ('),
    'l_ends_with': ('AGENTS.md', '- Every status ends with the ElevenLabs'),
    'l_wakeup': ('AGENTS.md', '- The wake-up: the lead sets one repeating wake-up in Phase 0,'),
    'l_rhythm': ('AGENTS.md', '- Rhythm: no more than `work.statusMaxGapMinutes` minutes between statuses'),
    'l_counts': (S, '- The counts, as the Sound List has them.'),
    'l_no_row': (S, '- A sound the world turns out to need that is not on the list'),
    'l_kickoff': ('kit/10-KICKOFF.md', "By the planner's count at the stated price"),
    'l_no_file': ('kit/07-QUALITY-BAR.md', '- No pick-up message makes a sound: no sound event of a take'),
}
OWN_LINES = {
    'Desert-Tomb-Expedition': {'l_ktx2': ('kit/06-ASSETS.md', '- Textures: KTX2 (Basis)'), 'l_imagegen': ('kit/03-METHOD.md', '- Image generation:')},
    'Swamp-Temple-Expedition': {'l_a08_row': (S, '| A08 Insects at the lantern |'), 'l_fire': (S, '- Fire. His 7:06 PM words name fire burning.'),
                                'l_state': ('kit/05-ARCHITECTURE.md', '- The state changes only at a tick,'),
                                'l_standin': ('kit/03-METHOD.md', '- A stand-in is a plain unlit placeholder')},
}
# words that must stand in the line a placeholder points at (so that the rule speaks of the right thing)
MUST = {'l_to_manager': 'in a delivered message: in a status', 'l_first_line': 'repeated at the end of the status on a line that starts `FOR THE MANAGER:`',
        'l_parked': 'One `FOR THE MANAGER:` line names the unit', 'l_ends_with': 'and any `FOR THE MANAGER:` lines',
        'l_wakeup': 'every `work.statusMaxGapMinutes` minutes', 'l_rhythm': 'no less than `work.statusMinGapMinutes`',
        'l_004_r12': 'Each `FOR THE MANAGER:` line is mailed', 'l_no_row': 'in one `FOR THE MANAGER:` line', 'l_counts': 'They are a record',
        'l_kickoff': 'a first pass of the sound list comes to', 'l_no_file': 'They have no file and no row in `audio/LEDGER.csv`, and their credits stay unspent.', 'l_005_r41': 'are left to addendum 006', 'l_ktx2': 'with PNG or WebP as the fallback, logged',
        'l_imagegen': 'the wall paintings', 'l_state': 'all become the same inputs', 'l_standin': 'holds its score at 4 or less',
        'l_a08_row': 'On the lantern, outside.', 'l_fire': 'with insects at the glass outside (A08, L09)'}
# headings that the file names: (file, the words the heading begins with, after its marks)
HEADS = [('kit/PROGRESS.md', 'Calls by the manager'), ('kit/PROGRESS.md', 'Sound'), ('kit/PROGRESS.md', 'Open items'), ('kit/PROGRESS.md', 'Status'),
         ('AGENTS.md', 'Waits'), ('AGENTS.md', 'Showing the work'), ('kit/00-README.md', 'Which file wins'), (S, '3. ')]
OWN_HEADS = {'Desert-Tomb-Expedition': [('kit/03-METHOD.md', 'The parts register and fallback chain'), ('kit/03-METHOD.md', 'Hero things'), ('kit/03-METHOD.md', 'Fire gold and dust')],
             'Swamp-Temple-Expedition': [('kit/05-ARCHITECTURE.md', 'The state')]}
# rules of the other addenda that the file names: (file, the words the rule begins with)
RULES = [(N005, 'Rule ' + n + '. ') for n in ('3', '32', '35', '41', '42', '43', '58')] + [(N004, 'Rule 12. ')]
OWN_RULES = {'Desert-Tomb-Expedition': [(N005, 'Rule 54. ')], 'Swamp-Temple-Expedition': [(N005, 'Rule 9. '), (N005, 'Rule 55. ')]}
OWN_COUNT = {'Desert-Tomb-Expedition': 16, 'Swamp-Temple-Expedition': 16}
WORD = {5: 'five', 6: 'six'}
NOT_BOUGHT = {
    'Desert-Tomb-Expedition': ("The torch never goes out. The lid never falls: it comes to rest at half its width (M36), and the one take of M33 bought with the sound test "
                               "is kept in the private sound repo, unplayed (rule 42 of addendum 005). "
                               "H25 is held as U01 and U02 are (`kit/07-QUALITY-BAR.md`, line [[l_no_file]]): no file, no row in the ledger, and its credits stay unspent. "
                               "M33 keeps the one row the ledger has for it and gets no other."),
    'Swamp-Temple-Expedition': ("The mooring rope lies coiled on the floor of the boat and nothing stretches it. The world has no pole, and nobody poles the boat. "
                                "They are held as U01 and U02 are (`kit/07-QUALITY-BAR.md`, line [[l_no_file]]): no file, no row in the ledger, and their credits stay unspent."),
}

CHANGED_TAIL = {'Desert-Tomb-Expedition': '',
                'Swamp-Temple-Expedition': " No name of a cue changed, because the walk's table finds a cue by its name."}

spec = importlib.util.spec_from_file_location('build_cue_edits_006', here / 'build_cue_edits_006.py')
edits = importlib.util.module_from_spec(spec)
spec.loader.exec_module(edits)
DATA = json.loads((here / 'cue_edits_006.json').read_text(encoding='utf-8'))
assert DATA == json.loads(json.dumps(edits.out)), 'cue_edits_006.json is not what build_cue_edits_006.py builds; run it again'
TESTS_FILE = here / 'tests_006.json'
TESTS = json.loads(TESTS_FILE.read_text(encoding='utf-8')) if TESTS_FILE.is_file() else None
assert TESTS or '--repos' in sys.argv, 'tests_006.json is missing: measure on a copy first (--repos <folder>), then write it'


def git(repo, *a, ok=(0,)):
    r = subprocess.run(['git', '-C', str(repo), *a], capture_output=True, text=True)
    assert r.returncode in ok, f'git {" ".join(a)} in {repo.name}: {r.stderr.strip()[:300]}'
    return r.stdout


def one_line(path, phrase):
    lines = path.read_text().split('\n')
    hits = [i for i, l in enumerate(lines, 1) if l.startswith(phrase)]
    assert len(hits) == 1, f'{path}: {phrase!r} found {len(hits)} times'
    return hits[0], lines[hits[0] - 1]


def has_key(cfg, dotted):
    cur = cfg
    for k in dotted.split('.'):
        if not isinstance(cur, dict) or k not in cur:
            return False
        cur = cur[k]
    return True


def strings(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            yield k
            yield from strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from strings(v)


def n(x):
    return f'{x:,}'


def join(xs, last='and'):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + f' {last} ' + xs[-1]


def files(k):
    return f'{k} file' if k == 1 else f'{k} files'


def cap(s):
    return s[0].upper() + s[1:]


def group(cues, g):
    rows = [c for c in cues if c['section'] == g]
    secs = sum(edits.Decimal(str(c['seconds'])) * c['files'] for c in rows)
    return f"{g}, {len(rows)} cues, {sum(c['files'] for c in rows)} files, {float(secs):.1f} seconds and {n(sum(c['credits_total'] for c in rows))} credits"


def part_c(name, ed, before, after, cues_before, cues_after):
    add = ed['add']
    lines = [f"- New, {WORD[len(add)]} cues, each with its row in the file: "
             + '; '.join(f"{c['id']} {c['name']} ({files(c['files'])}, {c['priority']})" for c in add) + '.']
    changed = [f"{cid}, {w}" for cid, w in ed['changeWords'].items() if cid not in ed['notBought']]
    assert sorted(ed['changeWords']) == sorted(ed['change']), name
    lines.append('- Changed: ' + '. '.join(changed) + '.' + CHANGED_TAIL[name])
    nb = ed['notBought']
    lines.append(f"- Not bought: {join(nb)}. Each keeps its row and stays in the counts, so that no id shifts. " + NOT_BOUGHT[name])
    rows = []
    for r in ed['rows']:
        at = (', at ' + join('`' + s + '`' for s in r['at'])) if r['at'] else ''
        assert r['words'].endswith('.'), r['words']
        rows.append(f"- {join(r['cues'])}{at}. {r['words']}")
    carried = [f"- {r['event']}: {r['words']}." for r in ed['carried']] + [f"- {r['event']}: {r['words']}." for r in ed['silent']]
    changed_groups = sorted({c['section'] for c in add} | {cid[0] for cid, ch in ed['change'].items() if 'files' in ch},
                            key=lambda g: [c['section'] for c in cues_after].index(g))
    mt = ed['modelTest']
    assert after['firstPassCredits'] + mt <= 13000
    counts = (f"The list holds {after['cues']} cues, {after['files']} files, {after['seconds']:.1f} seconds and {n(after['firstPassCredits'])} credits for one take of each file "
              f"at the stated price. Before, it held {before['cues']} cues, {before['files']} files, {before['seconds']:.1f} seconds and {n(before['firstPassCredits'])} credits. "
              + 'By priority: ' + '; '.join(f"{p}, {after['byPriority'][p]['cues']} cues, {after['byPriority'][p]['files']} files and {n(after['byPriority'][p]['credits'])} credits"
                                            for p in ('Must', 'Should', 'Could')) + '. '
              + 'The groups that changed: ' + '; '.join(group(cues_after, g) for g in changed_groups) + '. '
              + f"With the model test ({mt} credits) a first pass comes to {n(after['firstPassCredits'] + mt)} credits, and the line for retakes in the budget proposed on Dec 1, 2026 "
              f"reads {n(after['retakeCredits'])} where it read {n(before['retakeCredits'])}. These are counts and no cap: the cap in force is `elevenlabs.cap`.")
    return {'cue_lines': '\n'.join(lines), 'rows': '\n'.join(rows), 'carried': '\n'.join(carried), 'counts': counts}


def set_list(text, num):
    """The numbers of elevenlabs.list, line by line, and nothing else of the file."""
    lines = text.split('\n')
    starts = [i for i, l in enumerate(lines) if l == '    "list": {']
    assert len(starts) == 1, starts
    j = starts[0] + 1
    assert lines[j] == '      "file": "sound/cues.json",', lines[j]
    for key in ('cues', 'files', 'seconds', 'firstPassCredits', 'retakeCredits'):
        j += 1
        start = f'      "{key}": '
        assert lines[j].startswith(start) and lines[j].endswith(','), lines[j]
        lines[j] = start + json.dumps(num[key]) + ','
    j += 1
    assert lines[j] == '      "byPriority": {', lines[j]
    for p in ('Must', 'Should', 'Could'):
        j += 1
        assert lines[j] == f'        "{p}": {{', lines[j]
        for key, comma in (('cues', ','), ('files', ','), ('credits', '')):
            j += 1
            start = f'          "{key}": '
            assert lines[j].startswith(start), lines[j]
            lines[j] = start + json.dumps(num['byPriority'][p][key]) + comma
        j += 1
        assert lines[j] in ('        },', '        }'), lines[j]
    return '\n'.join(lines)


tpl = (here / 'template_006.md').read_text()
for name in REPOS:
    repo = root / name
    assert not git(repo, 'status', '--porcelain').strip(), f'{name}: the tree is not clean'
    head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
    cfg_text = (repo / 'config' / 'showcase.json').read_text(encoding='utf-8')
    cfg = json.loads(cfg_text)
    ed = DATA[name]
    project = PROJECT[name]
    assert cfg['name'] == project, cfg.get('name')

    # ---- the data: the cue file, its copy, the numbers in the config
    cue_path = repo / 'sound' / 'cues.json'
    copy_path = repo / 'planning' / f'{project} - Sound Cues.json'
    raw = cue_path.read_bytes()
    assert raw == copy_path.read_bytes(), f'{name}: sound/cues.json and its copy in planning/ differ before the edit'
    cj = json.loads(raw.decode('utf-8'))
    assert json.dumps(cj, indent=1, ensure_ascii=False).encode('utf-8') == raw, f'{name}: the cue file is not in the form this tool writes'
    before = edits.numbers(cj)
    assert {k: cfg['elevenlabs']['list'][k] for k in before} == before, f'{name}: elevenlabs.list does not hold the numbers of the cue file before the edit'
    cues_before = [dict(c) for c in cj['cues']]
    keep = {k: json.dumps(cj[k], ensure_ascii=False) for k in cj if k not in ('cues', 'totals', 'changed')}
    after_cj = edits.apply(cj, ed, now)
    after = edits.numbers(after_cj)
    assert after == ed['expect'], (name, after)
    assert {k: json.dumps(after_cj[k], ensure_ascii=False) for k in keep} == keep, f'{name}: a key other than cues, totals and changed moved'
    assert after_cj['totals'] == {'cues': after['cues'], 'files': after['files'], 'seconds': after['seconds'], 'first_pass_credits': after['firstPassCredits'],
                                  'model_test_credits': ed['modelTest'], 'retake_credits': after['retakeCredits']}, after_cj['totals']
    by_before = {c['id']: c for c in cues_before}
    for c in after_cj['cues']:
        old = by_before.get(c['id'])
        if old is None:
            assert c['id'] in {a['id'] for a in ed['add']}, c['id']
        elif c != old:
            assert c['id'] in ed['change'], c['id']
            assert {k for k in c if c[k] != old[k]} <= {'name', 'description', 'files', 'credits_total'}, c['id']
    assert [c['id'] for c in after_cj['cues'] if c['id'] in by_before] == [c['id'] for c in cues_before], f'{name}: the order of the cues moved'
    if name == 'Swamp-Temple-Expedition':
        assert all(c['name'] == by_before[c['id']]['name'] for c in after_cj['cues'] if c['id'] in by_before), 'a name changed at the Swamp'
    for cid in ed['notBought']:
        c = next(x for x in after_cj['cues'] if x['id'] == cid)
        assert c['description'].startswith('Not ') and 'The row is kept so that the ids and the counts do not shift.' in c['description'], cid
    new_raw = json.dumps(after_cj, indent=1, ensure_ascii=False).encode('utf-8')
    new_cfg_text = set_list(cfg_text, after)
    new_cfg = json.loads(new_cfg_text)
    assert len(new_cfg_text.split('\n')) == len(cfg_text.split('\n'))
    probe = json.loads(cfg_text)
    for k in after:
        probe['elevenlabs']['list'][k] = after[k]
    assert probe == new_cfg, f'{name}: more than the numbers of elevenlabs.list changed in the config'
    assert {k: new_cfg['elevenlabs']['list'][k] for k in after} == after
    for k in ('cap', 'capWords', 'heldForNotes', 'soundModel', 'soundModelWords', 'soundTest', 'order'):
        assert new_cfg['elevenlabs'][k] == cfg['elevenlabs'][k], k

    # ---- the text
    lines_of = dict(LINES)
    lines_of.update(OWN_LINES[name])
    fill = {'now': now, 'mgr': MGR, 'commit': head, 'project': project}
    for k, (f, phrase) in lines_of.items():
        num, text = one_line(repo / f, phrase)
        assert MUST.get(k, '') in text, f'{name}: {f} line {num} does not hold {MUST[k]!r}'
        fill[k] = str(num)
    # the sentence of rule 32 that rule 8 reads narrowly stands in its second point
    l5 = (repo / N005).read_text().split('\n')
    seg = l5[int(fill['l_005_r32']):int(fill['l_005_r32']) + 6]
    assert sum(1 for l in seg if l.startswith('- At the Swamp:') and l.endswith("If his answer has not come when the Swamp's Phase 4 ends, the manager rules on what is known then, and the Swamp waits no longer.")) == 1, f'{name}: rule 32, second point'
    for f, h in HEADS + OWN_HEADS[name]:
        ls = (repo / f).read_text().split('\n')
        assert sum(1 for l in ls if re.match(r'^#+ ' + re.escape(h), l)) == 1, f'{name}: heading {h!r} of {f}'
    for f, start in RULES + OWN_RULES[name]:
        assert sum(1 for l in (repo / f).read_text().split('\n') if l.startswith(start)) == 1, f'{name}: {f} rule {start!r}'
    assert sum(1 for l in (repo / N004).read_text().split('\n') if l.startswith('## Part A ·')) == 1, f'{name}: Part A of 004'
    assert 'What landed: <1 to 2 lines' in (repo / 'kit' / 'shared' / 'status.md').read_text(), f'{name}: the template of a status'
    assert cfg['work']['statusMaxGapMinutes'] == 30 and cfg['work']['statusMinGapMinutes'] == 10, f'{name}: the two gaps of a status'
    assert cfg['manager']['toManager'] == 'FOR THE MANAGER:', name
    assert len(cfg['elevenlabs']['order']) == 7, name
    if name == 'Desert-Tomb-Expedition':
        table = set(strings(json.loads((repo / 'src' / 'walk' / 'state-table.json').read_text(encoding='utf-8'))))
        for r in ed['rows'] + ed['carried']:
            for s in r['at']:
                assert s in table, f'{name}: the state {s} is not in src/walk/state-table.json'
        assert cfg['method']['heroMeshes'] == 'script'
        ledger = [l.split(',') for l in (repo / 'audio' / 'LEDGER.csv').read_text().split('\n')[1:] if l.strip()]
        assert sum(1 for l in ledger if 'M33' in l) == 1 and not any('H25' in l for l in ledger), f'{name}: the ledger rows of M33 and H25'
        assert (repo / 'references' / 'approved' / 'Desert Tomb Expedition - R2 1B - 2720x1530.png').is_file() and (repo / 'references' / 'approved' / 'Desert Tomb Expedition - DS K1 - 2720x1530.png').is_file()
    else:
        assert all(not r['at'] for r in ed['rows']), name
        assert has_key(cfg, 'walk.move.headset'), name
        ne = ed['noEvent']
        assert (len(ne['stand']), len(ne['notBought']), len(ne['getTheEvent'])) == (29, 4, 3)
        assert sorted(ne['getTheEvent']) == sorted(c for r in ed['rows'] for c in r['cues'])
        lp = repo / 'audio' / 'LEDGER.csv'
        assert not lp.is_file() or not any(c in l.split(',') for l in lp.read_text().split('\n')[1:] for c in ed['notBought']), f'{name}: the ledger has a row of a cue that is not bought'
    pc = part_c(name, ed, before, after, cues_before, after_cj['cues'])
    pc['tests_line'] = (TESTS[name] if TESTS else 'NOT MEASURED YET: this text is a copy for measuring and is not the addendum.')
    own = {}
    cur = None
    for l in (here / f'template_006.{name}.md').read_text().split('\n'):
        if l.startswith('=== '):
            cur = l[4:].strip()
            own[cur] = []
        else:
            own[cur].append(l)
    own = {k: '\n'.join(v).strip('\n') for k, v in own.items()}
    assert set(own) == {'part_c', 'changes_own', 'logs_own'}, sorted(own)
    t = tpl
    for k in ('part_c', 'changes_own', 'logs_own'):
        assert t.count('[[' + k + ']]') == 1, k
        t = t.replace('[[' + k + ']]', own[k])
    for k, v in pc.items():
        assert t.count('[[' + k + ']]') == 1, (name, k)
        t = t.replace('[[' + k + ']]', v)
    for k, v in fill.items():
        assert t.count('[[' + k + ']]') >= 1, (name, k)
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    assert t.endswith('\n') and not t.endswith('\n\n'), 'the end of the file'
    # every rule of its own exists once and in order, and every "rule N" it says of itself is one of them
    own_rules = [int(x) for x in re.findall(r'(?m)^Rule (\d+)\. ', t)]
    assert own_rules == list(range(1, OWN_COUNT[name] + 1)), own_rules
    assert re.findall(r'(?m)^## Part ([A-Z]) · ', t) == list('ABC')
    for line in t.split('\n'):
        if line.startswith('- `kit/addenda/00'):
            continue  # the lines of What it changes that speak of another addendum's own rules
        for m in re.finditer(r'(its )?[Rr]ules? (\d+)(?: (?:to|and) (\d+))?', line):
            if m.group(1) or re.match(r' of (that )?addendum', line[m.end():]):
                continue
            for g in (m.group(2), m.group(3)):
                if g:
                    assert 1 <= int(g) <= OWN_COUNT[name], f'{name}: "{m.group(0)}" names no rule of this file: {line[:80]}'
    # every dotted key in backticks is a key of the config
    for key in sorted(set(re.findall(r'`([a-z][A-Za-z]*(?:\.[A-Za-z]+)+)`', t))):
        if '/' in key or key.endswith(('.md', '.json', '.py', '.mjs', '.ts', '.csv', '.wav', '.txt')):
            continue
        assert has_key(cfg, key), f'{name}: `{key}` is no key of the config'
    # every file named in backticks exists
    for f in sorted(set(re.findall(r'`((?:kit|config|sound|world|parts|audio|tools|pipeline|src|planning)/[^`]+\.(?:md|json|csv))`', t)) | {'AGENTS.md'}):
        assert (repo / f).is_file() or f == 'kit/addenda/' + NAME, f'{name}: file {f} named and not found'
    # every cue id it names is in the list as it now stands
    ids = {c['id'] for c in after_cj['cues']}
    for cid in sorted(set(re.findall(r'\b([ALCFHPMEBU]\d{2})\b', t))):
        assert cid in ids, f'{name}: {cid} is named and is no cue'
    # no word of the other project, and nothing that reads as leave to buy
    other = [p for p in PROJECT.values() if p != project][0]
    assert other not in t, f'{name}: names {other}'
    assert 'Nothing in this file allows a paid call.' in t
    out = repo / 'kit' / 'addenda'
    rd = (out / 'README.md').read_text()
    if LINE6 not in rd:
        assert rd.rstrip('\n').split('\n')[-1].startswith(LINE5_START), f'{name}: the list at the end of the addenda README does not end with the line for 005'
    words, size = len(t.split()), len(t.encode())
    sha = hashlib.sha256(new_raw).hexdigest()
    if not DRY:
        (out / NAME).write_text(t)
        if LINE6 not in rd:
            (out / 'README.md').write_text(rd.rstrip('\n') + '\n' + LINE6 + '\n')
        cue_path.write_bytes(new_raw)
        copy_path.write_bytes(new_raw)
        (repo / 'config' / 'showcase.json').write_text(new_cfg_text, encoding='utf-8')
        where = 'written to ' + str(out / NAME)
    else:
        d = ws / 'tmp_hist' / f'006_dry_{name}'
        d.mkdir(parents=True, exist_ok=True)
        (d / NAME).write_text(t)
        (d / 'cues.json').write_bytes(new_raw)
        (d / 'showcase.json').write_text(new_cfg_text, encoding='utf-8')
        where = 'DRY RUN, written to ' + str(d)
    print(f"{name}: kit read at {head}; addendum {words} words, {size} bytes; {len(lines_of)} lines found once each; "
          f"list {before['cues']}/{before['files']}/{before['seconds']}/{before['firstPassCredits']} -> {after['cues']}/{after['files']}/{after['seconds']}/{after['firstPassCredits']}; "
          f"sha256 of sound/cues.json {sha}; {where}")
