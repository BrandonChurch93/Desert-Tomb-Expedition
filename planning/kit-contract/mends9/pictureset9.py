#!/usr/bin/env python3
# Ninth round (C189): the dated section of Dec 2, 2026 in each "<Project> - Final Picture Set.md". The Dec 1 record stays as written.
import subprocess, os, pathlib, shutil, sys
WS = pathlib.Path('<manager's machine>')
P = {'S': ('Swamp Temple Expedition', 'Swamp-Temple-Expedition'), 'D': ('Desert Tomb Expedition', 'Desert-Tomb-Expedition')}
T = subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()
W4 = "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."
bad = 0
for k, (name, slug) in P.items():
    f = WS / 'repos' / slug / 'planning' / f'{name} - Final Picture Set.md'
    t = f.read_text(encoding='utf-8')
    if '## Dec 2, 2026: the pictures are the targets' in t: print('already applied:', f); bad += 1; continue
    sec = f'''## Dec 2, 2026: the pictures are the targets

Written Dec 2, 2026, {T} MT, by the manager.

- Brandon, Dec 2, 2026, 10:50 AM MT: "{W4}"
- What it answered. The manager's reply of about 10:47 AM MT listed what was left before the builds could start, in the manager's own words: "What is left before the builds can start, all yours:" The first line under that began, in the manager's own words: "The two final picture sets from last night." Past its opening that reply is not kept word for word. By the manager's own account it offered him the words Pictures yes for the two sets and noted his words of Dec 1, 2026, 11:51 PM MT on the pictures he had just been sent. He did not use the offered words: his answer is a yes to the whole reply.
- The manager's read-back to him, 10:50 to 10:53 AM MT, the manager's own words: "Pictures: both final sets are approved and become the targets." He has not answered the read-back, and silence is not his yes.
- So the opener he pastes to start the build carries the sentence "The final picture set of this project is approved, and its pictures are the targets." His paste is his word for it (`kit/10-KICKOFF.md`, Start the build; `keysPendingWords` in `config/showcase.json`).
- On Dec 2, 2026, at 12:15 PM MT, before a build had started, the manager copied every picture listed below, byte for byte, to `references/approved/`, with `references/approved/MANIFEST.sha256`, and moved its entry from `keysPending` to `keys` in the config. The files under `references/drafts/` stay where they are and are never edited, and the tables below keep those paths.
- The Status below is the record as it stood on Dec 1, 2026. It is kept as written.

'''
    old = '## Status\n\n'
    c = t.count(old)
    if c != 1: print(f'BAD {k}: "## Status" found {c} times'); bad += 1; continue
    t = t.replace(old, sec + old)
    f.write_text(t, encoding='utf-8')
    shutil.copy2(f, WS / 'planning' / 'final-sets' / f.name)
    print('written', f.name, 'at', T, 'MT')
sys.exit(1 if bad else 0)
