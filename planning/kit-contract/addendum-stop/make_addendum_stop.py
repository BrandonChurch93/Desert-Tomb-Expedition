#!/usr/bin/env python3
"""The stop on sound buying: one text for both builds (Desert 008, Swamp 010).
Usage: make_addendum_stop.py "<clock, e.g. 3:25 PM MT>" [--write]
Reads each real clone's origin/main (fetch first), measures audio/LEDGER.csv there, and prints
(or, with --write, writes into the real clones' working trees) the addendum and the README line.
Nothing here quotes Brandon beyond the two parts kept in KIT-DESIGN.md, section 4 (Dec 3, 2026, 2:46 PM)."""
import csv, io, pathlib, subprocess, sys

REPOS = pathlib.Path('<manager's machine>/repos')
CHAT = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
P = {
    'Desert-Tomb-Expedition': dict(n='008', name='Desert'),
    'Swamp-Temple-Expedition': dict(n='010', name='Swamp'),
}
Q1 = "I think at this point I wanna stop. I wanna know what prompts we used to actually generate these sounds. I think we need to take a different approach."
Q2 = "If the swamp chat is still generating tokens from 11 labs using the same method, it needs to stop right now we need to unify what sounds good and how to prompt things to get the results that we want before we burn more tokens"

def git(repo, *a):
    return subprocess.check_output(['git', '-C', str(REPOS / repo), *a]).decode()

def ledger(repo):
    head = git(repo, 'rev-parse', '--short', 'origin/main').strip()
    rows = list(csv.DictReader(io.StringIO(git(repo, 'show', 'origin/main:audio/LEDGER.csv'))))
    charged = sum(float(r['charged_credits']) for r in rows)
    assert charged == int(charged)
    assert int(float(rows[-1]['running_total'])) == int(charged), (rows[-1]['running_total'], charged)
    return head, len(rows), int(charged), rows[-1]['time_mt']

def figures(repo):
    head, n, charged, last = ledger(repo)
    if repo.startswith('Desert'):
        assert last == '12/02/2026, 22:47:02', last
        when = 'The last paid call was made on Dec 2, 2026, at 10:47 PM MT.'
    else:
        assert last == 'Dec 3, 2026, 2:31 PM MT', last
        when = 'The last paid call was made on Dec 3, 2026, at 2:31 PM MT, fifteen minutes before his words.'
    return (f"MEASURED by the manager in `audio/LEDGER.csv` at commit `{head}`: {n} rows, {charged:,} credits charged "
            f"of the first cap of 3,000. {when}"), head, n, charged

def text(repo, clock):
    p = P[repo]; n = p['n']
    fig, head, rows, charged = figures(repo)
    swamp_line = ("" if p['name'] == 'Desert' else
                  " The manager's mail of Dec 3, 2026, 1:20 PM MT lifted the hold on the test list. All it allowed is bought. It allows nothing more.")
    t = f'''# Addendum {n} · The stop on sound buying

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, {clock}, after the build started. The manager's chat: {CHAT} (`manager.chat`).

This file is read whole when it arrives and with the whole readings of a phase. Before any step of the sound, Part B is read again, first of all (rule 6). Both builds get the same text; only the figures of rule 4 and one point under What it changes differ. Nothing in this file allows a paid call. It forbids every one.

## Part A · His words

Brandon, Dec 3, 2026, 2:46 PM MT, written in the manager's chat while he listened to the Desert's sound test. Two parts of that message, each whole:

"{Q1}"

"{Q2}"

Voice-typed. Read by the manager as: 11 labs is ElevenLabs, and tokens are its credits. No sound is bought in either project until one way of prompting is settled with him. He wants to see the prompts that made the test's sounds. His words approve nothing of either sound test and change no cap.

## Part B · The stop

Rule 1. From 2:46 PM MT on Dec 3, 2026 this build makes no call to ElevenLabs of any kind: no take, no remake, no retry, no test, on any model, by `npm run sound` or any other way. His notes of Dec 3, 2026 on single sounds open no remake.

Rule 2. Only Brandon's own words lift the stop. They reach the build in an addendum of the manager's that quotes them with their date. If he writes them in this chat, the lead logs them as the kit says and mails them whole to the manager in the same turn. The build buys before the manager's addendum only if his words say to buy now and name what is bought. Where that is not plain, nothing is bought and the manager is asked by mail. Lifting the stop opens no row of `elevenlabs.order`: rows 2 to 5 still wait until he has approved the sound test. No mail of the manager's, no wake-up and no earlier line of the kit lifts the stop.

Rule 3. This file settles none of these, one way or the other. They are open with him: how a prompt is worded, the length a call asks for, the prompt influence, the number of takes, and which model makes a sound. Until an addendum says how, the wording of every prompt and the lines of the buyer that shape a call stay as they are, and no prompt is written for a cue that has none. The `elevenlabs` keys and the rows of `sound/cues.json` were never the build's to change, and that stands.

Rule 4. The figures. {fig} The first cap, the credits kept for his notes and every take already bought stand as they are. No take is deleted. None counts as approved.

Rule 5. The stop holds back nothing else. Everything that costs no credits goes on as before: the world, the look sample, the units, the performer, the cut, and the sound engine with the takes it has. A helper who bought sound is given other work.

Rule 6. Addendum 007, Part A, has a line that begins "A paid call, or any step of the sound". It lists what is read before such a step. Part B of this file is now read first.

## Part C · What goes to Brandon on the sound

Rule 7. While the stop stands the manager carries the sound to him: the prompts as sent, a page that plays each sound beside its prompt, and the question of the method. The build puts no part of the sound test before Brandon, gathers no prompts for him and asks him nothing on the sound. It makes no further video or audio file of the sound test unless the manager asks for one by mail.

Rule 8. A status says of the sound, in one line at most, that buying is stopped on his word of Dec 3, 2026, and how many credits are spent of the cap.

## Why it exists

Brandon listened to the Desert's explained sound test on Dec 3, 2026 and stopped at 2 minutes 54 seconds, during number 17 of its 73. In the manager's words, not his: of the seven sounds he spoke of, six did not sound to him like the thing they stand for, and the seventh did but was too loud in the test. His notes on single sounds are with the manager. He asked for the prompts. He said the manager should probably have Partner research how to prompt, so that it becomes a standard for every build. He wants that settled before more credits are spent.

The manager mailed the stop to both leads at 2:49 PM MT on Dec 3, 2026. This file is its record in the repo, with his own words. It tightens one thing. The mail said that a mail or an addendum of the manager's would lift the stop. Rule 2 says that only his words do.

MEASURED by the manager in the two ledgers: the Desert has made no paid call since Dec 2, 2026, 10:47 PM MT. The Swamp's test list was bought on Dec 3, 2026 under the manager's mail of 1:20 PM MT, its last call at 2:31 PM MT, fifteen minutes before his words. MEASURED by the manager in both builds' records of the calls: both test lists were prompted by the same rules of the kit, but for one take of the Desert's.

## What is whose

- Brandon's: the two parts quoted in Part A, and the stop on buying. That it covers every call of any kind in both builds (rule 1) is the manager's reading.
- The manager's: the reading under his words, and every rule. Each is the manager's call (Dec 3, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and it stands until he says otherwise.
- Partner's: no wording here. Partner ruled on Dec 3, 2026 that the stop holds in both builds until Brandon lifts it, and that a kit takes up no method before he has agreed to one. Partner had not yet read this file when it was committed.
- If Brandon says otherwise, in this chat, the manager's or Partner's, his word replaces any of it.

## What it changes

- No key of `config/showcase.json`, no row of `sound/cues.json` and no kit file. The list at the end of `kit/addenda/README.md` now names this file.
- Every line that allows a purchase rests while the stop stands, wherever it stands (`kit/00-README.md`, Which file wins). The chief ones are: `AGENTS.md`, Sound, and the retry of a failed call under Waits; `kit/05-ARCHITECTURE.md`, the `sound` command; `kit/08-BUILD-ORDER.md`, Phase 5, steps 1 and 2; `kit/10-KICKOFF.md`, steps 4 and 7; `kit/12-SOUND.md`, 4. Making a sound, the one remake, and 5. Spending; every row of `elevenlabs.order` in the config; rule 32 of addendum 005; rules 8 and 9 of addendum 006.{swamp_line}
- Review stop 2 rests at the build while the stop stands (`kit/08-BUILD-ORDER.md`, Phase 5, step 1; `kit/10-KICKOFF.md`, step 4; addendum 002, Part C). The build puts no part of the sound test before Brandon. What a build has put before him already stays as it is. The manager carries the rest (rule 7).
- `kit/addenda/007-the-card-third-version-figures-cue-row.md`, Part A: the line "A paid call, or any step of the sound" is read with rule 6.

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most, which says that buying is stopped, since when, and that only Brandon's words lift it.
- As the first line under "Sound": "Stopped since Dec 3, 2026, 2:46 PM MT (addendum {n}): no call to ElevenLabs until Brandon's words lift it."
- Under "Notes from Brandon": his two parts as Part A gives them, with their time, the chat they were written in, and the link to the manager's chat.
'''
    readme = (f"- `{n}-the-stop-on-sound-buying.md`, from the manager, Dec 3, 2026, after the build started: on Brandon's words of that day "
              f"no call to ElevenLabs is made in either build. By the manager's rule only his own words lift the stop. Its Part B is read first before any step of the sound. "
              f"It settles nothing on how a sound is prompted or on which model makes it, changes no config key, no cue row and no kit file, "
              f"and holds back nothing that costs no credits.")
    return t, readme, head

if __name__ == '__main__':
    clock = sys.argv[1]
    write = '--write' in sys.argv
    for repo in P:
        t, readme, head = text(repo, clock)
        n = P[repo]['n']
        if write:
            root = REPOS / repo
            f = root / 'kit' / 'addenda' / f'{n}-the-stop-on-sound-buying.md'
            assert not f.exists(), f
            f.write_text(t)
            r = root / 'kit' / 'addenda' / 'README.md'
            s = r.read_text()
            assert f'{n}-the-stop' not in s
            assert s.endswith('\n')
            r.write_text(s + readme + '\n')
            print('wrote', f, len(t.split()), 'words; README line', len(readme.split()), 'words; ledger at', head)
        else:
            out = pathlib.Path('/tmp') / f'stop_{n}.md'
            out.write_text(t)
            (pathlib.Path('/tmp') / f'stop_{n}.readme.txt').write_text(readme + '\n')
            print(repo, n, len(t.split()), 'words ->', out, '| ledger at', head)
