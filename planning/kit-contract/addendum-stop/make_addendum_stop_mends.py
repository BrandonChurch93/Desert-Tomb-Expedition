#!/usr/bin/env python3
"""Lines of the stop put right: one short addendum for each build (Desert 009, Swamp 011).
It mends the four faults the second reader found in the PUSHED stop addenda (Desert 008, Swamp 010);
see kitgen/addenda/stop/reader_stop.md, "Second reading". The stop addenda themselves are not rewritten.
Usage: make_addendum_stop_mends.py "<clock, e.g. 3:55 PM MT>" [--write]
Reads each real clone's origin/main (fetch first) and checks the facts it states there:
the sentence of rule 2 it quotes, the kickoff's heading, the Desert's six ledger rows, the words of addendum 007 on M19."""
import csv, io, pathlib, subprocess, sys

REPOS = pathlib.Path('<manager's machine>/repos')
CHAT = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
P = {
    'Desert-Tomb-Expedition': dict(n='009', sn='008', name='Desert', count='three'),
    'Swamp-Temple-Expedition': dict(n='011', sn='010', name='Swamp', count='four'),
}
SLUG = 'lines-of-the-stop-put-right'
OLD_ROWS = "Lifting the stop opens no row of `elevenlabs.order`: rows 2 to 5 still wait until he has approved the sound test."
OLD_KICK = "`kit/10-KICKOFF.md`, steps 4 and 7"
OLD_KICK2 = "`kit/10-KICKOFF.md`, step 4"
OLD_TAKE = "but for one take of the Desert's"
M19_WORDS = "the one that brings Brandon's answer to the sound test"
KICK_HEAD = "What you will see, in order"
SHORT_NOTE = 'cause-test stage 1: v3, short prompt, influence 0.7'

def git(repo, *a):
    return subprocess.check_output(['git', '-C', str(REPOS / repo), *a]).decode()

def show(repo, path):
    return git(repo, 'show', f'origin/main:{path}')

def facts(repo):
    p = P[repo]
    stop = show(repo, f"kit/addenda/{p['sn']}-the-stop-on-sound-buying.md")
    for old in (OLD_ROWS, OLD_KICK, OLD_KICK2, OLD_TAKE):
        assert stop.count(old) == 1, (repo, old, stop.count(old))
    kick = show(repo, 'kit/10-KICKOFF.md')
    assert kick.count('## ' + KICK_HEAD) == 1
    under = kick.split('## ' + KICK_HEAD)[1].split('\n## ')[0]
    assert '\n4. Review stop 2, the sound test' in under and '\n7. Once you have approved the sound test' in under
    before = kick.split('## ' + KICK_HEAD)[0]
    assert '\n4. ' in before and '\n7. ' in before          # the other numbered list, with a 4 and a 7 of its own
    bo = show(repo, 'kit/08-BUILD-ORDER.md')
    assert '2. Rows 2 to 5 of `elevenlabs.order` are bought only once `elevenlabs.soundTest.approvedWords` holds' in bo
    a6 = show(repo, 'kit/addenda/006-a-status-and-its-turn-cue-list.md')
    assert 'Rule 8.' in a6 and 'which only an addendum of the manager\'s writes there' in a6
    a5 = show(repo, 'kit/addenda/005-calls-of-the-night-sound-test-parts.md')
    assert 'Rule 32. What may be bought now.' in a5 and 'The manager answers with the way the remakes are made.' in a5
    cfg = show(repo, 'config/showcase.json')
    assert '"orderNote"' in cfg and 'Rows 1 to 5 are bought inside cap less heldForNotes, as those two keys then read; row 7 is bought inside cap.' in cfg
    if p['name'] == 'Swamp':
        a7 = show(repo, 'kit/addenda/007-the-card-third-version-figures-cue-row.md')
        assert a7.count(M19_WORDS) == 1 and 'Rule 14. The words of M19' in a7
    # the Desert's six takes asked the short way, from the Desert's own ledger (stated in both files)
    rows = list(csv.DictReader(io.StringIO(show('Desert-Tomb-Expedition', 'audio/LEDGER.csv'))))
    short = [r['cue_id'] for r in rows if r['note'] == SHORT_NOTE]
    assert short == ['F04', 'H05', 'M01', 'P10', 'H18', 'M32'], short
    return git(repo, 'rev-parse', '--short', 'origin/main').strip()

def text(repo, clock):
    p = P[repo]; n, sn, count = p['n'], p['sn'], p['count']
    head = facts(repo)
    dhead = git('Desert-Tomb-Expedition', 'rev-parse', '--short', 'origin/main').strip()
    swamp = p['name'] == 'Swamp'
    whose_ledger = "this build's" if not swamp else "the Desert's"
    m19_rule = '' if not swamp else f'''
Rule 4. M19. Rule 14 of addendum 007 has the build hold M19 until the manager's next addendum, and says which one is meant: "{M19_WORDS}". Addendum {sn} is not that addendum, and neither is this file. M19 stays held.
'''
    found = ("a sentence of rule 2 that could be read too widely, the kickoff's two lists and the count of takes"
             + (", and that the file was silent on M19" if swamp else ""))
    t = f'''# Addendum {n} · Lines of the stop put right

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, {clock}, after the build started. The manager's chat: {CHAT} (`manager.chat`).

This file is read whole when it arrives and with the whole readings of a phase, right after addendum {sn}, the stop on sound buying. It puts right {count} places of that file, which a second reader faulted after it was pushed. The stop stands as it is. Nothing in this file allows a paid call. Addendum {sn} is not rewritten: where a line of it and a rule of this file differ, this file is read.

## The lines

Rule 1. The rows. Rule 2 of addendum {sn} has the sentence "{OLD_ROWS}" It is read so. Rows 2 to 5 wait, as before, for his approval in `elevenlabs.soundTest.approvedWords`, and only an addendum of the manager's writes it there (`kit/08-BUILD-ORDER.md`, Phase 5, step 2; rule 8 of addendum 006). Words of his in a chat open none of those rows, even where they approve the sound test or say to buy now. Once words of his have lifted the stop, what a build may buy on those words before the manager's addendum, under the same rule 2, is of row 1 or row 7 alone, each inside its own limit (`elevenlabs.orderNote`). His notes of Dec 3, 2026 are not such words (rule 1 of addendum {sn}). Rule 3 of addendum {sn} holds for such a purchase: no prompt is reworded unless his words say how. Where they do not, the remake waits for the manager's answer (rule 32 of addendum 005, its third point, "At both").

Rule 2. The kickoff's steps. Under "What it changes", addendum {sn} names "{OLD_KICK}" and, one point further, "{OLD_KICK2}". That file has two numbered lists, each with a 4 and a 7. The steps meant stand under "{KICK_HEAD}".

Rule 3. The takes asked the short way. Under "Why it exists", addendum {sn} says that both test lists were prompted by the same rules of the kit, "{OLD_TAKE}". It is six takes. MEASURED by the manager in {whose_ledger} `audio/LEDGER.csv` at commit `{dhead}`: six rows carry the note "{SHORT_NOTE}", for F04, H05, M01, P10, H18 and M32. The take of H18 stands among the samplers of the Desert's test list. The other five are the Desert's prompt test and are no part of its test list. MEASURED by the manager in the Swamp's records of the calls: each of the 60 takes of its test list has the kit's ending and the kit's prompt influence.
{m19_rule}
## What is whose

- The manager's: every rule here, and the faults they mend. A second reader found them: {found}.
- Brandon's: nothing new. His words stand as Part A of addendum {sn} gives them.
- Partner's: no wording here. Partner had not read this file when it was committed.

## What it changes

- No key of `config/showcase.json`, no row of `sound/cues.json` and no kit file. Addendum {sn} keeps its text. The list at the end of `kit/addenda/README.md` now names this file.

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one line, which says that addendum {n} puts {count} places of addendum {sn} right and changes nothing of the stop.
'''
    readme = (f"- `{n}-{SLUG}.md`, from the manager, Dec 3, 2026, after the build started: puts right {count} places of addendum {sn} "
              f"that a second reader faulted after it was pushed. Rows 2 to 5 of `elevenlabs.order` wait, as before, for the manager's addendum that writes "
              f"his approval; the kickoff's steps are named by their list; six takes of the Desert's were asked the short way, where addendum {sn} says one"
              + ("; M19 stays held" if swamp else "")
              + ". The stop stands as it is. It changes no config key, no cue row and no kit file.")
    return t, readme, head

if __name__ == '__main__':
    clock = sys.argv[1]
    write = '--write' in sys.argv
    for repo in P:
        t, readme, head = text(repo, clock)
        n = P[repo]['n']
        if write:
            root = REPOS / repo
            assert git(repo, 'rev-parse', 'HEAD') == git(repo, 'rev-parse', 'origin/main'), 'the clone is not at origin/main'
            f = root / 'kit' / 'addenda' / f'{n}-{SLUG}.md'
            assert not f.exists(), f
            assert not list((root / 'kit' / 'addenda').glob(f'{n}-*')), 'the number is taken'
            f.write_text(t)
            r = root / 'kit' / 'addenda' / 'README.md'
            s = r.read_text()
            assert f'{n}-{SLUG}' not in s and s.endswith('\n')
            r.write_text(s + readme + '\n')
            print('wrote', f, len(t.split()), 'words; README line', len(readme.split()), 'words; base', head)
        else:
            out = pathlib.Path('/tmp') / f'stopmend_{n}.md'
            out.write_text(t)
            (pathlib.Path('/tmp') / f'stopmend_{n}.readme.txt').write_text(readme + '\n')
            print(repo, n, len(t.split()), 'words ->', out, '| base', head)
