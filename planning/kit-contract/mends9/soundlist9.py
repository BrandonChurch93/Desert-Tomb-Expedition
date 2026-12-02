#!/usr/bin/env python3
# Ninth round (C193): the dated section of Dec 2, 2026 in each "<Project> - Sound List and Budget.md".
# Exact, counted replacements; the tables of the list are not touched. Run once: it refuses a second run.
import json, subprocess, os, pathlib, shutil, sys
WS = pathlib.Path('<manager's machine>')
P = {'S': ('Swamp Temple Expedition', 'Swamp-Temple-Expedition'), 'D': ('Desert Tomb Expedition', 'Desert-Tomb-Expedition')}
T = subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()
W1 = "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]"
W2 = "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project."
W4 = "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."
U_TAGS = 'https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/how-do-audio-tags-work-with-eleven-v3-and-v4'
U_LIST = 'https://elevenlabs.io/blog/elevenlabs-audio-tags-list'
U_MODELS = 'https://elevenlabs.io/docs/overview/models'
U_SFX = 'https://elevenlabs.io/docs/overview/capabilities/sound-effects'
U_TERMS = 'https://elevenlabs.io/creative-terms'
def n(x): return f'{x:,}'
bad = 0
for k, (name, slug) in P.items():
    repo = WS / 'repos' / slug
    cfg = json.loads((repo / 'planning/kit-draft/config/showcase.json').read_text(encoding='utf-8'))
    cues = json.loads((repo / 'planning/kit-draft/sound/cues.json').read_text(encoding='utf-8'))
    e = cfg['elevenlabs']; st = e['soundTest']; cr = st['credits']; bt = e['bracketTest']; mt = e['modelTest']
    assert e['cap'] == 3000 and e['capAfterSoundTest'] == 15000 and e['heldForNotes'] == 600
    assert cr['modelTest'] + cr['bracketTest'] + cr['list'] == cr['planned'] and cr['limit'] == e['cap'] - e['heldForNotes']
    assert st['cues'] == cues['sound_test']['cues']
    by = {c['id']: c for c in cues['cues']}
    secs = round(sum(by[i]['seconds'] for i in st['cues']), 1)
    assert abs(secs - st['seconds']) < 1e-6, (secs, st['seconds'])
    assert sum(round(by[i]['seconds'] * 11) for i in st['cues']) == cr['list'] or sum(by[i]['credits_each'] for i in st['cues']) == cr['list'], 'list credits'
    order = []; names = {}; total = {}
    for c in cues['cues']:
        if c['section'] not in names: order.append(c['section']); names[c['section']] = c['section_name']
        total[c['section']] = total.get(c['section'], 0) + 1
    rows = []
    for s in order:
        ids = [i for i in st['cues'] if by[i]['section'] == s]
        rows.append(f'| {s}. {names[s]} | {len(ids)} of {total[s]} | {" ".join(ids) if ids else "none"} |')
    rows.append(f'| The whole test list | {len(st["cues"])} of {len(cues["cues"])} | |')
    ms = mt['sounds']
    three = f'{ms[0]["cue"]} {ms[0]["label"]}, {ms[1]["cue"]} {ms[1]["label"]} and {ms[2]["cue"]} {ms[2]["label"]}'
    price = e['priceTest']
    left = cr['limit'] - cr['planned']
    sec = f'''## December 2, 2026: your sound test, and the cap in two steps

Your words, December 2, 2026, 10:42 AM MT: "{W2}"

Your message was voice-typed. I read it as: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to you as videos you can listen to; nothing more is spent until you have approved it; then the build may use the full 15,000.

- The full cap is 15,000 credits. That is your own number.
- The first cap is 3,000 credits, for the sound test. You named no single number: your words are "a beginning cap of like two or 3000". 3,000 is the upper of the two and my recommendation, and it is what I told you on December 2, 2026. It is not your number. The start line you paste names it, and your paste is your word for it. If you want 2,000, tell me before you paste and I change the plan first.
- {n(e['heldForNotes'])} of the first cap are kept for your notes on the test, so the test itself is bought inside {n(cr['limit'])}. The {n(e['heldForNotes'])} is my number.
- The cap goes to 15,000 only after you have heard the sound test and approved it in your own words. Until then nothing past the test is bought. The credits kept for your notes then go to 2,000, as in the budget table below. That table is the plan for the full cap.

Your words, in the same message: "{W1}"

I read it as: on ElevenLabs' v4 model a sound can be described in square brackets.

- STATED on ElevenLabs' own pages, read December 2, 2026: Eleven v4 is a speech model, and it takes tags in square brackets ({U_TAGS}). Its tags can put a sound inside a spoken line, as in "[thunder rumbling] It's getting closer." ({U_LIST}). The sound-effects generator has its own two models, v3 and v2, and no v4 ({U_MODELS}). Its page asks for a plain description and says nothing of brackets ({U_SFX}).
- So your sentence is right about v4, and v4 is not the model that makes sound effects. UNKNOWN: whether v4 gives a usable sound from bracket tags alone, with no spoken line.
- The sound test lets you hear it. The same three sounds as the model test are each made once the bracket way on v4, and you hear each beside the same sound from the sound-effects model. Each is named plainly as what it is.

### The sound test

The sound test is the first thing bought and the first sound you hear. It comes as short videos: plain text on a dark ground names each sound as it plays.

| Part | What it is | Credits |
|---|---|---|
| The model test | {three}, each made once on v3 and once on v2, labelled A and B without the model name. The first paid call is {price['sound']} on v3, the shortest of them, and it checks the price | {n(cr['modelTest'])} |
| The bracket test | The same three sounds, each made once on v4 from bracket tags | {n(cr['bracketTest'])} |
| The test list | One file of each of {len(st['cues'])} cues, {st['seconds']} seconds, on v3 | {n(cr['list'])} |
| Planned | | {n(cr['planned'])} |
| Left for second takes of test files that fail a free check | | {n(left)} |
| The most the test may cost: {n(e['cap'])} less {n(e['heldForNotes'])} | | {n(cr['limit'])} |
| Kept for your notes on the test | | {n(e['heldForNotes'])} |
| The first cap | | {n(e['cap'])} |

- The model test and the test list are counted at 11 credits a second. MEASURED on v2 on your account; UNKNOWN on v3 until the first call. If the first call is not charged 11 a second, buying stops, the numbers come to me, and I resize the test list so that the test still fits the first cap. The first cap is never passed.
- The bracket test is counted at the v4 price MEASURED on your account in the Worst Job build on November 27, 2026 (26 credits for 58 characters; the ledger is under Sources): three texts of at most {bt['textMaxCharacters']} characters, {bt['plannedCredits']} credits. STATED for this use. If the first of the three is charged more than {bt['stopIfFirstCallOverCredits']} credits, the other two are not made.
- The bracket clips are heard in the sound test and nowhere else. No voice ships in the world or in the film.
- The test list is my choice: one file of each cue in the table below, so that every group and every kind of sound is heard. No cue leaves the list because of the test. A test take that passes the free checks is kept as that cue's file and is not bought twice.

| Group | Cues in the test | The ids |
|---|---|---|
{chr(10).join(rows)}

- The test reaches you as one review: the model test, the bracket test and one short video for each group. It asks one thing: approve the sound test, or send notes. Your notes on the test are worked at once from what is left of the first cap, and the test comes again with what changed.
- The videos come to you as attachments in the project chat. The sound files are kept in a private repo of your account, {e['sourceRepo']['name']}, which the build creates on the word of the start line. None is committed to the public repo as a file of its own or published at an address by itself. That is my rule for now. STATED in ElevenLabs' creative terms, Exhibit 4, section 2: you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds" ({U_TERMS}). Where generated sound may live is still yours to say.
'''
    f = repo / 'planning' / f'{name} - Sound List and Budget.md'
    t = f.read_text(encoding='utf-8')
    if '## December 2, 2026: your sound test' in t: print('already applied:', f); bad += 1; continue
    R = []
    R.append(("Two lines changed: the last line under the model test, and step 1 of the order of spending. No count, length or credit changed.\n",
              "Two lines changed: the last line under the model test, and step 1 of the order of spending. No count, length or credit changed.\n\n"
              f"Changed December 2, 2026, {T} MT: your words of that morning are written in. The cap now comes in two steps, with your sound test first. What changed: the line under these notes; the new section just below it; one line under What you are asked to approve; one line under the model test; the order of spending; one line under Open questions for you. No cue, count, length or credit of the list changed.\n"))
    R.append(("Nothing has been generated. No ElevenLabs call of any kind has been made for this project, and none will be made until you give this project a number. The master plan is still on hold.",
              f"Nothing has been generated. No ElevenLabs call of any kind has been made for this project as of December 2, 2026, {T} MT. The first call is made only in the build, once you have started it. Your words, December 2, 2026, 10:50 AM MT: \"{W4}\" I read that as lifting your hold on the final plan. The start line you paste says so, and your paste is your word for it."))
    R.append(("PROPOSAL is my recommendation.\n\n## What you are asked to approve\n\n",
              "PROPOSAL is my recommendation.\n\n" + sec + "\n## What you are asked to approve\n\nThis is what you were asked on December 1, 2026. The cap is answered: the section above.\n\n"))
    R.append(("I tell you which was which at the second review stop, or sooner if you ask.",
              "I tell you which was which once you have answered the sound test, or sooner if you ask."))
    old_order = t[t.index('## Order of spending\n'):t.index('A cap that runs short cuts from the bottom of this order')]
    lines = old_order.split('\n')
    assert lines[2].startswith('1. The model test, on both models.') and lines[3] == '2. One take of every bed.' and lines[4].startswith('3. One take of every Must one-shot, key events first: ') and lines[5] == '4. One take of every Should sound, then every Could sound.' and lines[6] == '5. Second takes of failed sounds, only after the whole first pass.' and lines[7] == '6. Your notes, from the held credits.', lines
    keyevents = lines[4][len('3. One take of every Must one-shot, key events first: '):]
    new_order = ('## Order of spending\n\n'
                 'Changed December 2, 2026: the sound test comes first, and the rest waits for your approval of it.\n\n'
                 '1. The sound test, inside the first cap: the model test on both models, the bracket test, and one file of each cue of the test list on v3, my pick. Then it comes to you, and nothing more is bought until you have approved it. If one of the two models sounds better to you, say so and the model is changed before the rest is bought.\n'
                 '2. One take of every bed not yet kept.\n'
                 f'3. One take of every Must one-shot not yet kept, key events first: {keyevents}\n'
                 '4. One take of every Should sound, then every Could sound, not yet kept.\n'
                 '5. Second takes of failed sounds, only after the whole first pass.\n'
                 '6. Nothing is bought: short reels of everything kept come to you, with the credits spent. Nothing waits for an answer.\n'
                 '7. Your notes, from the held credits.\n\n')
    R.append((old_order, new_order))
    R.append(("4. Anything missing, or anything on the list you do not want.\n",
              "4. Anything missing, or anything on the list you do not want.\n\nDecember 2, 2026: 1 is answered (the section near the top). On 2, you hear both models in the sound test, before the rest is bought. 3 and 4 are not answered: the list stands as it is until you say otherwise.\n"))
    for old, new in R:
        c = t.count(old)
        if c != 1: print(f'BAD {k}: found {c} times: {old[:90]!r}'); bad += 1; continue
        t = t.replace(old, new)
    if bad: continue
    f.write_text(t, encoding='utf-8')
    shutil.copy2(f, WS / 'planning' / f.name)
    print('written', f, 'at', T, 'MT;', len(t.split('\n')), 'lines')
sys.exit(1 if bad else 0)
