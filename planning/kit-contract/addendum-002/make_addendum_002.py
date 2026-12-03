#!/usr/bin/env python3
"""Write addendum 002 (four parts, A to D) into both repos from one template, name it at the end of each repo's kit/addenda/README.md,
and add Brandon's words of Dec 2, 2026, 5:31 PM MT, with their reading, at the end of elevenlabs.capWords in each config.
The line numbers are found in each repo by the phrases of phrases_002.json; nothing is written if a phrase is not found exactly once.
His three quotes are read from the list of his words in the contract (KIT-DESIGN.md, section 4), so that each is printed whole and from one place.
The config is changed by one exact replacement of the line that holds capWords: no other byte of the file changes. Run again, it finds the words there and changes nothing.
Usage: make_addendum_002.py "<clock time, e.g. 6:10 PM MT>" [--repos <folder that holds both clones>]"""
import json, sys, subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
CMP = '5:47 PM MT'   # when the manager compared the block each chat mailed with the opener of its kit (Dec 2, 2026)
NAME = '002-this-chat-first-cap-compilation.md'
LINE1 = ("- `001-hosting-pushes-opener.md`, from the manager, Dec 2, 2026, before the build started: where things are hosted (Brandon's words of that day, "
         "written in Partner's chat), a failed push, an edited opener, the first cap, and the copy of the shared rules.")
LINE2 = ("- `" + NAME + "`, from the manager, Dec 2, 2026, after the build started: the build runs in the chat the project was planned in (Brandon's words of that day); "
         "the first cap is his own number (his words of that day, written in the manager's chat); the sound test comes as one audio file as well, which the manager brings to him; "
         "and a file is attached to a message as a copy, because attaching writes into the file.")

def his_words():
    """The three quotes of Dec 2, 2026, 5:29, 5:30 and 5:31 PM, from section 4 of the contract."""
    out = {}
    for line in (here.parent / 'KIT-DESIGN.md').read_text().split('\n'):
        for key, start in (('W529', "- 5:29 PM, written in the manager's chat"), ('W530', '- 5:30 PM, his answer in each of the two planning chats'), ('W531', "- 5:31 PM, written in the manager's chat")):
            if line.startswith(start):
                a = line.index('uoted whole or not at all: "') + len('uoted whole or not at all: "')
                b = line.index('" (', a)
                out[key] = line[a:b]
    assert set(out) == {'W529', 'W530', 'W531'}, 'his words of 5:29, 5:30 and 5:31 PM are not all on the list of the contract'
    return out
W = his_words()

ADDED = (" Added by addendum 002 (kit/addenda/" + NAME + ", Part B), Dec 2, 2026: Brandon, Dec 2, 2026, 5:31 PM MT, in the manager's chat, whole: \"" + W['W531'] + "\" "
         "His words are voice-typed; the manager reads them as: the first cap for ElevenLabs is 3,000 credits for each of the two projects, and the sound test is to reach him as an audio file too, "
         "one compilation of its sounds, in the manager's chat. From these words on, 3,000 is his own number for the first cap of this project. "
         "What stands before this addition tells how the number stood until then, and nothing of it is removed. cap, capAfterSoundTest and heldForNotes are unchanged.")

A = [('README.md', ['root_start']),
     ('AGENTS.md', ['a_grid', 'a_briefgrid', 'a_nomemory', 'a_readdisk', 'a_agents', 'a_reviewers']),
     ('kit/08-BUILD-ORDER.md', ['o_opener', 'o_title3', 'o_s9']),
     ('kit/10-KICKOFF.md', ['k_8', 'k_youpaste', 'k_open..k_notes', 'k_projrow']),
     ('kit/PROGRESS.md', ['p_opener']),
     ('kit/addenda/001-hosting-pushes-opener.md', ['x_c1']),
     ('kit/shared/HOUSE-RULES.md', ['hr_name', 'hr_stage'])]
B = [('README.md', ['root_sound']),
     ('AGENTS.md', ['a_cap', 'a_music11', 'a_words1042', 'a_sixkeys']),
     ('config/showcase.json', ['c_capwords']),
     ('kit/01-BRIEF.md', ['b_cap', 'b_budget']),
     ('kit/05-ARCHITECTURE.md', ['h_quality']),
     ('kit/07-QUALITY-BAR.md', ['q_cap']),
     ('kit/10-KICKOFF.md', ['k_5', 'k_row']),
     ('kit/12-SOUND.md', ['n_15000', 'n_twosteps']),
     ('kit/PROGRESS.md', ['p_words', 'p_firstcap']),
     ('kit/addenda/001-hosting-pushes-opener.md', ['x_d1', 'x_d2']),
     ('kit/shared/HOUSE-RULES.md', ['hr_17'])]
C = [('AGENTS.md', ['a_stop2', 'a_soundfiles']),
     ('config/showcase.json', ['c_stop2shows', 'c_testnote']),
     ('kit/07-QUALITY-BAR.md', ['q_hear', 'q_private']),
     ('kit/08-BUILD-ORDER.md', ['o_sound9', 'o_recv2', 'o_stop2', 'o_answer', 'o_log']),
     ('kit/09-QA-GAUNTLET.md', ['g_soundfiles']),
     ('kit/10-KICKOFF.md', ['k_see4', 'k_stoprow2']),
     ('kit/12-SOUND.md', ['n_modeltest', 'n_bracket', 'n_samplers', 'n_allvideos', 'n_stop2', 'n_folders', 'n_ownfiles', 'n_textonly']),
     ('kit/PROGRESS.md', ['p_stop2', 'p_soundtest'])]
D = [('AGENTS.md', ['a_stop1', 'a_status']),
     ('kit/03-METHOD.md', ['m_attach']),
     ('kit/05-ARCHITECTURE.md', ['h_chunks']),
     ('kit/06-ASSETS.md', ['s_keys', 's_attach']),
     ('kit/07-QUALITY-BAR.md', ['q_manifest', 'q_gate']),
     ('kit/08-BUILD-ORDER.md', ['o_open5', 'o_pics11']),
     ('kit/shared/HOUSE-RULES.md', ['hr_4']),
     ('kit/shared/closing-blocks.md', ['cb_attach']),
     ('kit/shared/status.md', ['st_deliver'])]
NOTE = {'c_capwords': '`elevenlabs.capWords`', 'c_stop2shows': 'what stop 2 shows, in `review.stops`', 'c_testnote': '`elevenlabs.soundTest.note`'}

def locate(repo):
    out = subprocess.run([sys.executable, str(here / 'locate_002.py'), str(repo), '--json'], capture_output=True, text=True).stdout.strip().split('\n')
    assert out[-1] == 'bad: 0', out[-3:]
    return json.loads(out[-2])

def runs(nums):
    """Sorted numbers; three or more in a row are written as 'a to b'."""
    nums = sorted(set(nums)); parts = []; i = 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1: j += 1
        if j - i >= 2: parts.append(f'{nums[i]} to {nums[j]}')
        else: parts.extend(str(n) for n in nums[i:j + 1])
        i = j + 1
    return parts

def lines(spec, loc):
    rows = []
    for rel, keys in spec:
        plain = []; noted = []
        for k in keys:
            if '..' in k:
                a, b = k.split('..'); noted.append((loc[a], f'{loc[a]} to {loc[b]} (the opener)'))
            elif k in NOTE: noted.append((loc[k], f'{loc[k]} ({NOTE[k]})'))
            else: plain.append(loc[k])
        items = [(int(p.split(' ')[0]), p) for p in runs(plain)] + noted
        rows.append(f'- `{rel}`: ' + ', '.join(t for _, t in sorted(items)))
    return '\n'.join(rows)

tpl = (here / 'template_002.md').read_text()
for name in REPOS:
    repo = root / name
    head = subprocess.run(['git', '-C', str(repo), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    cfg_path = repo / 'config' / 'showcase.json'
    raw = cfg_path.read_text()
    cfg = json.loads(raw)
    assert cfg['manager']['chat'] == MGR
    old = cfg['elevenlabs']['capWords']
    done = old.endswith(ADDED)
    before = old[:-len(ADDED)] if done else old
    # the kit's lines are located as they stood before this addendum: its own commit changes one line of the config and no line's number
    loc = locate(repo)
    fill = {'now': now, 'mgr': MGR, 'commit': head, 'project': cfg['name'], 'cmp': CMP,
            'soundrepo': cfg['elevenlabs']['sourceRepo']['name'],
            'k_open': str(loc['k_open']), 'k_notes': str(loc['k_notes']),
            'hr_stage': str(loc['hr_stage']), 'hr_name': str(loc['hr_name']), 'hr_17': str(loc['hr_17']),
            'W529': W['W529'], 'W530': W['W530'], 'W531': W['W531'],
            'linesA': lines(A, loc), 'linesB': lines(B, loc), 'linesC': lines(C, loc), 'linesD': lines(D, loc)}
    t = tpl
    for k, v in fill.items():
        assert '[[' + k + ']]' in t, k
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    out = repo / 'kit' / 'addenda'
    (out / NAME).write_text(t)
    # the list at the end of the addenda README
    rd = (out / 'README.md').read_text()
    if LINE2 not in rd:
        assert rd.rstrip('\n').endswith(LINE1), 'the list at the end of the addenda README does not end with the line for 001'
        (out / 'README.md').write_text(rd.rstrip('\n') + '\n' + LINE2 + '\n')
    # the config: one exact replacement of the capWords line
    if not done:
        old_line = '    "capWords": ' + json.dumps(old, ensure_ascii=False) + ','
        new_line = '    "capWords": ' + json.dumps(old + ADDED, ensure_ascii=False) + ','
        assert raw.count(old_line) == 1, 'the capWords line is not found exactly once as json.dumps writes it'
        new_raw = raw.replace(old_line, new_line)
        assert json.loads(new_raw)['elevenlabs']['capWords'] == old + ADDED
        a, b = json.loads(raw), json.loads(new_raw)
        a['elevenlabs']['capWords'] = b['elevenlabs']['capWords'] = ''
        assert a == b, 'something else than capWords changed'
        assert len(new_raw.split('\n')) == len(raw.split('\n'))
        cfg_path.write_text(new_raw)
    print(f'{name}: kit read at {head}; addendum {len(t.split())} words, {len(t)} characters; capWords {"already had the addition" if done else "gained " + str(len(ADDED)) + " characters"}; written to {out / NAME}')
