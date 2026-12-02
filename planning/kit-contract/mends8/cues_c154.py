#!/usr/bin/env python3
# C154: the sound list (three byte-equal copies a project) is brought in line with the config,
# and one line is added to kit/PROGRESS.md, Calls by the manager, in each kit.
# Run once. The clock is read here, in the same step as the stamp is written.
import json, os, subprocess, pathlib, hashlib, sys
HERE = pathlib.Path(__file__).resolve().parent
WS = pathlib.Path('<manager's machine>')
PROJ = {'S': ('Swamp Temple Expedition', 'Swamp-Temple-Expedition'),
        'D': ('Desert Tomb Expedition', 'Desert-Tomb-Expedition')}
tf = HERE / 'T154.txt'
if tf.exists():
    sys.exit('T154.txt exists: this has been run already')
T = subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()

STATUS_OLD = "Draft. Nothing generated. No ElevenLabs call is allowed until Brandon gives this project a numeric cap."
STATUS_NEW = ("Draft. Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config "
              "holds two numbers: Brandon's cap (elevenlabs.cap) and the credits kept for his notes (elevenlabs.heldForNotes), "
              "which the manager sets with the cap.")
BUDGET_NOTE = ("proposed_cap, held_for_review and totals.retake_credits are the manager's proposed budget of December 1, 2026. "
               "They are a record, not a cap and not a limit. The limits are two keys of config/showcase.json: elevenlabs.cap, "
               "which is Brandon's to give, and elevenlabs.heldForNotes, which the manager sets with the cap, in proportion to the cap he gives. "
               "Remakes are paid from what the first pass leaves under elevenlabs.cap less elevenlabs.heldForNotes.")
MODEL_NOTE = ("The manager's pick (Dec 2, 2026). The model in use is elevenlabs.soundModel in config/showcase.json: "
              "if the two differ, that key wins.")
CHANGED_ADD = (f" December 2, 2026, {T} MT: the status now names both numbers a call needs (elevenlabs.cap and elevenlabs.heldForNotes); "
               "budget_note was added, and it marks proposed_cap, held_for_review and totals.retake_credits as the manager's proposed budget "
               "of December 1, 2026, a record and not a limit; model_proposed was renamed model_picked, and model_note was added. "
               "No cue, count, length or credit changed.")
PROG_ANCHOR = "Words only: no count, length or credit changed."
PROG_ADD = (f"- Dec 2, 2026, {T} MT: `sound/cues.json` was brought in line with `config/showcase.json`. Its `status` names both numbers "
            "a call needs, `elevenlabs.cap` and `elevenlabs.heldForNotes`. Its new `budget_note` marks `proposed_cap`, `held_for_review` and "
            "`totals.retake_credits` as the manager's proposed budget of Dec 1, 2026: a record, not a cap and not a limit. `model_proposed` is now "
            "`model_picked`, with `model_note`: the model in use is `elevenlabs.soundModel`. No cue, count, length or credit changed.")

plan = []
for k, (pn, repo) in PROJ.items():
    paths = [WS / 'planning' / f'{pn} - Sound Cues.json',
             WS / 'repos' / repo / 'planning' / f'{pn} - Sound Cues.json',
             WS / 'repos' / repo / 'planning' / 'kit-draft' / 'sound' / 'cues.json']
    raws = [p.read_text(encoding='utf-8') for p in paths]
    assert raws[0] == raws[1] == raws[2], f'{pn}: the three copies differ before the change'
    J = json.loads(raws[0])
    assert json.dumps(J, indent=1) == raws[0], f'{pn}: the file is not in the generator form'
    assert J['status'] == STATUS_OLD and 'model_proposed' in J and 'budget_note' not in J
    before_cues = json.dumps(J['cues'], sort_keys=True); before_tot = json.dumps(J['totals'], sort_keys=True); before_test = json.dumps(J['model_test'], sort_keys=True)
    N = {}
    for key, val in J.items():
        if key == 'status': N[key] = STATUS_NEW
        elif key == 'changed': N[key] = val + CHANGED_ADD
        elif key == 'held_for_review': N[key] = val; N['budget_note'] = BUDGET_NOTE
        elif key == 'model_proposed': N['model_picked'] = val; N['model_note'] = MODEL_NOTE
        else: N[key] = val
    assert json.dumps(N['cues'], sort_keys=True) == before_cues and json.dumps(N['totals'], sort_keys=True) == before_tot and json.dumps(N['model_test'], sort_keys=True) == before_test
    assert N['proposed_cap'] == J['proposed_cap'] and N['held_for_review'] == J['held_for_review'] and N['model_picked'] == J['model_proposed']
    out = json.dumps(N, indent=1)
    prog = WS / 'repos' / repo / 'planning' / 'kit-draft' / 'kit' / 'PROGRESS.md'
    pt = prog.read_text(encoding='utf-8')
    assert pt.count(PROG_ANCHOR) == 1, f'{pn}: the anchor in PROGRESS stands {pt.count(PROG_ANCHOR)} times'
    i = pt.index(PROG_ANCHOR) + len(PROG_ANCHOR)
    assert pt[i] == '\n', f'{pn}: the anchor does not end its line'
    plan.append((pn, paths, out, prog, pt[:i] + '\n' + PROG_ADD + pt[i:]))

tf.write_text(T)
for pn, paths, out, prog, pnew in plan:
    for p in paths: p.write_text(out, encoding='utf-8')
    prog.write_text(pnew, encoding='utf-8')
    print(pn, hashlib.sha256(out.encode('utf-8')).hexdigest(), len(out))
(HERE / 'c154_progress_line.txt').write_text(PROG_ADD, encoding='utf-8')
print('T154 =', T)
