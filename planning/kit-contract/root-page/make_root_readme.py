#!/usr/bin/env python3
"""Writes the page at the root of each repo (README.md) for the kit as made final on Dec 2, 2026.
Every number and name on the page is read from the kit's own config. The time on the page is read from the clock by this step.
usage: make_root_readme.py            writes both pages
       make_root_readme.py --print    prints them and writes nothing"""
import json, os, subprocess, sys
from pathlib import Path
ROOT = Path(os.environ.get('KIT_REPOS', '/home/user' + '/workspace/repos'))
REPOS = {'Swamp Temple Expedition': ROOT/'Swamp-Temple-Expedition', 'Desert Tomb Expedition': ROOT/'Desert-Tomb-Expedition'}
W4 = "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."
WORDS = {22: 'twenty-two', 23: 'twenty-three', 25: 'twenty-five', 26: 'twenty-six'}
LOOK = {'Swamp Temple Expedition': "Round 2, picture A2, the heavier treatment. It is Brandon's own pick, of Dec 1, 2026.",
        'Desert Tomb Expedition': "Round 2, picture 1B, the heavier treatment. It is one of the two pictures Brandon named as his favorites on Dec 1, 2026. He said he could not tell them apart, and the manager took 1B as the single target."}

def page(pn, repo, stamp):
    kd = repo/'planning'/'kit-draft' if (repo/'planning'/'kit-draft'/'AGENTS.md').exists() else repo
    c = json.load(open(kd/'config'/'showcase.json'))
    e = c['elevenlabs']; q = c['quality']; n = len(c['keys'])
    assert c['name'] == pn and c['keysPending'] == {} and n in WORDS and n - 1 in WORDS
    assert c['film']['finalResolution'] == '4K only' and len(c['review']['stops']) == 3
    assert e['sourceRepo']['name'] == pn.replace(' ', '-') + '-Sound' and e['sourceRepo']['private'] is True
    assert c['hold']['liftedWords'].startswith(f'Brandon, Dec 2, 2026, 10:50 AM MT: "{W4}"')
    return f"""# {pn}

A walk-through adventure for VR, planned in two versions: a showcase version at the highest picture quality, which the showcase film is recorded from, and afterwards a playable version for Meta Quest in the browser.

Stage: the plan is final (Dec 2, 2026). The build has not started.

Written by the Desert/Swamp VR manager, Dec 2, 2026, {stamp} MT. The build writes this page anew when it starts (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 10).

## The plan

The plan is the kit: `AGENTS.md`, `kit/`, `config/showcase.json`, `world/` and `sound/`. `kit/00-README.md` gives the order to read it in and says which file wins where two differ. For any number, id, name or file path that is `config/showcase.json`.

Brandon held the final plan on Dec 1, 2026 and lifted the hold on Dec 2, 2026. Brandon, Dec 2, 2026, 10:50 AM MT: "{W4}" What his words answered, and the whole exchange of that morning in order, are in the config (`hold.liftedWords`, `hold.exchange`).

## How the build starts

The build starts when Brandon pastes the opener of `kit/10-KICKOFF.md` (Start the build) into a new chat titled "{pn} (Building)". Nothing starts before that, and nobody else starts it.

The opener names what was settled on Dec 2, 2026. Brandon may change a line before he pastes it, and his paste is his word for what the opener says.

## What is settled, in short

- The look. {LOOK[pn]} It is the key `LOOK`.
- The pictures. The final picture set is {WORDS[n]} pictures: the look and {WORDS[n - 1]} scene and thing pictures. All are in `references/approved/`, with their checksums in `references/approved/MANIFEST.sha256`. Brandon has not approved the set in words of his own: the opener says that it is approved and that its pictures are the targets, and his paste is his word for it (`keysPendingWords`).
- The numbers. {q['hours']} hours on the quality clock, one film at 4K, and three review stops: the first finished area, the sound test, and the whole piece. They are the manager's recommendations, and Brandon's words of Dec 2, 2026 are his yes to them. He named none of the three himself (`quality.pickedOn`, `film.finalResolutionWords`, `review.words`). No stop pauses the build.
- The quality bar. Aim {q['aim']}, minimum {q['minimum']}, as the studio's shared rules have it.
- The film. At most {c['film']['maxSeconds']} seconds (`film.maxSeconds`).
- The sound. ElevenLabs credits, in two steps (`elevenlabs.capWords`). The first cap is {e['cap']:,} credits, for a sound test that Brandon hears before more is spent. The sound test is his own idea. He named no single number for the first cap: {e['cap']:,} is inside his words and is what the manager told him, and it is not his number. The full cap, {e['capAfterSoundTest']:,} credits, is his own number. It comes into force only after he has heard the sound test and approved it. Nothing has been generated.
- The music. Brandon picks it by hand. None is generated.

## Where the sound files live

No generated sound file is in this repo, and none is published at an address by itself. The build keeps them in a private repo, `{e['sourceRepo']['name']}`, which its lead creates in Phase 0 on the word of the opener's sentence that names it. This repo keeps text only: the sound list, the ledger, the records and the pack index. The live world loads its sounds as packs, several sounds in one file, which are copied in at build time. A deploy made from this repo alone builds a silent world, and that is not a failure (`kit/12-SOUND.md`, 10. Where the sound files live). This is the manager's call (Dec 2, 2026), until Brandon has answered where generated sound may live.

## What is in the repo

- `AGENTS.md`: the builder's rules of work.
- `kit/`: the kit files 00 to 10 and 12, the builder's log (`kit/PROGRESS.md`), the clock, the addenda folder, and `kit/shared/`, a copy of the studio's shared rules.
- `config/showcase.json`: every number and name the kit uses.
- `world/inventory.json` and `world/layout.json`: every thing in the world, and where each stands and how big it is.
- `sound/cues.json`: the sound list: every sound, its length and its stated cost. It holds no prompt text.
- `references/approved/`: the pictures the build is measured against. `references/drafts/`: every picture round, kept as a record.
- `planning/`: the planning record. `planning/kit-contract/` holds the working papers the kit was written and checked from. Where one of them and a kit file differ, the kit file is the plan.
"""

if __name__ == '__main__':
    stamp = subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()
    for pn, repo in REPOS.items():
        t = page(pn, repo, stamp)
        if '--print' in sys.argv: print(t); print('=' * 60)
        else:
            (repo/'README.md').write_text(t, encoding='utf-8')
            print('written:', repo/'README.md', '|', stamp, 'MT |', len(t.splitlines()), 'lines')
