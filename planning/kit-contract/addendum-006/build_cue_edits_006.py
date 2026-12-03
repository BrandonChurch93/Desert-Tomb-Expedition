#!/usr/bin/env python3
"""Build kitgen/addenda/cue_edits_006.json, the manager's final edits of both cue lists for addendum 006,
from the two drafts in draft_006/ and the manager's own last calls (Desert: M33 keeps its row and is not played, M36 is new).
It reads the repos' cue files only to check what it writes. It changes no repo."""
import json, sys
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP

here = Path(__file__).resolve().parent
ws = here.parent.parent
KEYS = ['id', 'section', 'section_name', 'name', 'description', 'type', 'seconds', 'files', 'priority', 'credits_each', 'credits_total']

def each(seconds):
    return int((Decimal(str(seconds)) * 11).quantize(Decimal('1'), rounding=ROUND_HALF_UP))

def cue(id, section_name, name, description, seconds, files, priority, type='shot'):
    c = {'id': id, 'section': id[0], 'section_name': section_name, 'name': name, 'description': description, 'type': type,
         'seconds': seconds, 'files': files, 'priority': priority, 'credits_each': each(seconds), 'credits_total': each(seconds) * files}
    assert list(c) == KEYS
    return c

out = {}

# ---------------------------------------------------------------- Desert
P, H, M = 'Things you pick up', 'Pry bar, torch and brush', 'Doors, traps and mechanisms'
KEPT = 'The row is kept so that the ids and the counts do not shift.'
out['Desert-Tomb-Expedition'] = {
    'add': [
        cue('P28', P, 'Metal dropped on sand', 'A flat heavy thud, grains hissing away. The sun disc and the mask.', 0.6, 2, 'Should'),
        cue('P29', P, 'Into the satchel', 'Heavy bronze slides into stiff canvas and the flap falls. The sun disc and the key, in and out.', 0.7, 2, 'Must'),
        cue('H30', H, 'Brush dropped on stone', 'A light wooden handle taps and rolls. On sand it makes no sound.', 0.5, 2, 'Could'),
        cue('M35', M, 'Pry bar pulled free of the gears', 'Iron scrapes out from between bronze teeth and comes loose with a short ring. The key room.', 1.0, 1, 'Must'),
        cue('M36', M, 'Lid comes to rest', 'The granite lid stops at half its width: one deep stone knock, then grit settling.', 2.0, 1, 'Must'),
    ],
    'change': {
        'M13': {'name': 'Door seam cracks open', 'description': 'The two stone leaves break their seam with a dry crack, dust and grit falling. Hall of pillars.'},
        'M14': {'description': 'Two tall stone leaves slide apart into the wall, stone grinding on stone. Hall of pillars.'},
        'M26': {'description': 'A stone slab grinding upward. Used for the entry slab too. The key room.'},
        'P06': {'name': 'Bronze dropped on stone', 'description': 'Bronze rings and settles. Two versions: the sun disc, the key.', 'files': 2},
        'M33': {'description': 'Not played and not bought again: the lid never falls; it comes to rest at half its width (M36). '
                               'The one take bought with the sound test stays in the private sound repo. ' + KEPT},
        'H25': {'description': 'Not bought: the torch never goes out; under the sand it comes back to the hand lit. ' + KEPT},
    },
    'changeWords': {
        'M13': 'new name and words: the seam between the two leaves cracks open; the gold seal stays whole',
        'M14': 'new words: the two leaves slide apart into the wall',
        'M26': 'new words: it is used for the entry slab too',
        'P06': 'new name and words, and a second file: the sun disc, and the key',
        'M33': 'new words only: not played and not bought again; its name, length and credits stay',
        'H25': 'new words only: not bought',
    },
    'notBought': ['H25', 'M33'],
    'rows': [
        {'cues': ['M07'], 'at': ['front_door_open'], 'words': 'As the top of the slab clears the doorway, stale cool air flows out past the walker for about three seconds; the torch flame leans outward and sand on the drift stirs.'},
        {'cues': ['M13', 'M14'], 'at': ['pillars_mirrors_aligned'], 'words': 'When the beam reaches the seal it glows; the seam between the two leaves cracks open and dust falls from it (M13); then the leaves slide apart into the wall (M14). The gold seal stays whole.'},
        {'cues': ['P10'], 'at': ['treasury_loose_treasure'], 'words': 'A clay jar struck with the pry bar breaks where it stands, and its shards scatter and settle (P11).'},
        {'cues': ['P12'], 'at': ['treasury_loose_treasure'], 'words': "One of the three large clay jars, struck hard with the pry bar or tipped over, breaks and spills old dry grain across the floor. Which jar holds the grain is the builder's, logged."},
        {'cues': ['P23'], 'at': ['treasury_loose_treasure', 'burial_heaped_treasure'], 'words': 'When a thing is pulled out of a heap or thrown into it, part of the heap slides a little and settles.'},
        {'cues': ['M21'], 'at': ['keyroom_trap_active'], 'words': "As the key comes off, the top stone of the pedestal sinks a few centimetres with a stone click; then both slabs drop (M22) and the ceiling starts (M23). The depth is the builder's number, logged. After a ceiling set-back the top stone is up again with the key on it."},
        {'cues': ['M35'], 'at': ['keyroom_unlocked'], 'words': 'Once both slabs have locked open the walker pulls the pry bar out of the gears. M35 plays there, in place of H07 and H14.'},
        {'cues': ['C06'], 'at': ['gallery_approaching'], 'words': 'The scorpion waits in the dark end bay and is heard from there: low clicks, plates shifting. The table has this row already; it stands.'},
        {'cues': ['C07'], 'at': ['gallery_scorpion_fight'], 'words': 'When it comes within reach and spreads its claws, and again each time it squares up after a miss, it gives a dry rattling hiss made by its plates, not a voice.'},
        {'cues': ['C13'], 'at': ['gallery_scorpion_defeated'], 'words': 'For a few seconds after it falls its claws and tail tick on the stone, slower each time; then it is still. It does not get up.'},
        {'cues': ['M36', 'M34'], 'at': ['burial_lid_open'], 'words': 'When the lid has gone about half its width it stops with one deep knock and grit settles along the rim (M36); a breath of old air and fine dust lifts out of the open half of the box and hangs in the firelight (M34). The lid stays on the box.'},
    ],
    'carried': [
        {'event': 'The sun disc will not turn while a tool is missing', 'by': ['P05'], 'at': ['front_seal_cleared'], 'words': 'the disc seats (M01) and knocks dead in its seat (P05), at `front_seal_cleared`; the message names the missing tool'},
        {'event': 'A tool falls down the shaft under the blade bridge', 'by': ['H13', 'H21', 'P06', 'P21', 'P27'], 'at': [], 'words': "the fall is silent; the landing is the thing's own dropped-on-stone cue (H13, H21, P06, P21 or P27), placed at the shaft floor of `world/layout.json` and as late as the fall takes"},
        {'event': 'The key or the brush is picked up from the floor', 'by': ['P24', 'H29'], 'at': [], 'words': 'the key by P24, the brush by H29'},
        {'event': 'The entry slab locks open', 'by': ['M06'], 'at': [], 'words': 'M06, as the table has it'},
    ],
    'silent': [],
    'modelTest': 288,
    'expect': {'cues': 176, 'files': 373, 'seconds': 869.8, 'firstPassCredits': 9648, 'retakeCredits': 3064,
               'byPriority': {'Must': {'cues': 115, 'files': 238, 'credits': 7280}, 'Should': {'cues': 51, 'files': 115, 'credits': 2063}, 'Could': {'cues': 10, 'files': 20, 'credits': 305}}},
    'changedLine': ("December 3, 2026, [[now]]: addendum 006. Five cues were added (P28, P29, H30, M35, M36). The words of M13, M14, M26 and P06 were changed, "
                    "and P06 got a second file. H25 is not bought, and M33 is not played and not bought again; both stay in the list and in the counts, "
                    "so that no id shifts. The counts went from 171 cues, 364 files, 862.0 seconds and 9,560 credits to 176 cues, 373 files, 869.8 seconds and 9,648 credits."),
}

# ---------------------------------------------------------------- Swamp
d = json.loads((here / 'draft_006' / 'Swamp-Temple-Expedition.cue_edits.json').read_text())
adds, change, change_words, rows = [], {}, {}, []
for e in d['entries']:
    a = e['action']
    if a == 'add':
        c = e['cue']
        assert list(c) == KEYS and c['credits_each'] == each(c['seconds']) and c['credits_total'] == c['credits_each'] * c['files'], c['id']
        adds.append(c)
    elif a in ('change', 'not-bought') and e.get('changed_fields'):
        ch = {k: v['new'] for k, v in e['changed_fields'].items() if k != 'credits_total'}
        change[e['id']] = ch
order = {'H': 0, 'P': 1, 'M': 2}
adds.sort(key=lambda c: (order[c['section']], c['id']))
assert [c['id'] for c in adds] == ['H26', 'H27', 'P16', 'P17', 'P18', 'M20'], [c['id'] for c in adds]
assert sorted(change) == ['A08', 'B03', 'B04', 'F14', 'H14', 'H23', 'M17', 'P06', 'P15'], sorted(change)
# No name changes at the Swamp: the walk's table finds a cue by its name (MEASURED on a copy, Dec 3, 2026: with the two new names of the draft
# the table could not be built, and with it the world could not start). The description carries what the new name would have said.
assert change['P06'].pop('name') == 'Journal picked up or put down' and change['P15'].pop('name') == 'Idol set down or dropped on stone or wood'
assert not any('name' in ch for ch in change.values())
change['P06']['description'] = "A leather-bound book lifted off the stone slab, or laid back on it: one file for each. The explorer's camp."
assert change['P06']['files'] == 2 and change['P15'] == {'description': 'A small heavy stone figure knocks down. On stone, or on the wood of the boat.'}, change['P15']
change_words = {
    'A08': 'new words: it plays while the lantern is held up, outside, in the hall of roots and in the heart',
    'H14': 'new words: a swing into water, or into the shallows and the soft mud under them',
    'H23': 'new words: it carries the lantern picked up by its handle as well',
    'P06': 'new words, and a second file: one for picked up, one for put down',
    'P15': 'new words: on stone, or on the wood of the boat',
    'F14': 'new words: it carries the squeeze through the last gap of the round door as well',
    'M17': 'new words: pulled under the water it is the same file, muffled by the engine',
    'B03': 'new words only: not bought',
    'B04': 'new words only: not bought',
}
out['Swamp-Temple-Expedition'] = {
    'add': adds,
    'change': change,
    'changeWords': change_words,
    'notBought': ['B03', 'B04'],
    'rows': [
        {'cues': ['A08'], 'at': [], 'words': 'Wherever the lantern is held up outside, in the hall of roots or in the heart, a small swarm of moths and gnats gathers at the glass within a few seconds and circles it, lit by it; when the lantern goes back on the belt they thin away. A08 comes up and dies away with the swarm, on the lantern.'},
        {'cues': ['L09'], 'at': [], 'words': 'While the swarm is at the glass, now and then and not more than once in half a minute, one moth flies into the glass and taps it. On the lantern.'},
        {'cues': ['C13'], 'at': [], 'words': 'In the fight, each time the spider stands off between a strike and its next rear, it holds low and still, facing the walker, and gives low clicks and rasps. From its body.'},
    ],
    'carried': [
        {'event': 'A ring pulled out of its turn under the water', 'by': ['M17'], 'at': [], 'words': 'M17, the same file; the engine muffles it while the head is under'},
        {'event': "The walker's body in the last gap of the round door", 'by': ['F14'], 'at': [], 'words': 'F14, with no cue of its own'},
    ],
    'silent': [
        {'event': 'The fireflies', 'words': 'silent; they are glow, and the kit lists them among the things with no sound of their own'},
        {'event': 'The machete swung into earth', 'words': 'no cue; the world has no bare earth, and the mud under the shallows is carried by H14'},
    ],
    'noEvent': {
        'stand': ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A09', 'A10', 'A11', 'A12', 'A14', 'L01', 'L02', 'L04', 'L05', 'L06', 'L07', 'L08', 'L10',
                  'L13', 'L14', 'L15', 'L16', 'L17', 'B02', 'F13', 'F14', 'H23'],
        'notBought': ['B03', 'B04', 'U01', 'U02'],
        'getTheEvent': ['A08', 'L09', 'C13'],
    },
    'modelTest': 420,
    'expect': {'cues': 166, 'files': 385, 'seconds': 891.9, 'firstPassCredits': 9899, 'retakeCredits': 2681,
               'byPriority': {'Must': {'cues': 103, 'files': 246, 'credits': 7294}, 'Should': {'cues': 52, 'files': 114, 'credits': 2293}, 'Could': {'cues': 11, 'files': 25, 'credits': 312}}},
    'changedLine': ("December 3, 2026, [[now]]: addendum 006. Six cues were added (H26, H27, P16, P17, P18, M20). The words of A08, H14, H23, P06, P15, F14 and M17 were changed, "
                    "and P06 got a second file. B03 and B04 are not bought; both stay in the list and in the counts, so that no id shifts. "
                    "The counts went from 160 cues, 373 files, 881.1 seconds and 9,777 credits to 166 cues, 385 files, 891.9 seconds and 9,899 credits."),
}
ne = out['Swamp-Temple-Expedition']['noEvent']
assert len(ne['stand']) == 29 and len(ne['notBought']) == 4 and len(ne['getTheEvent']) == 3
drafted = {e['id']: e['verdict'] for e in d['the_36_cues_with_no_event']}
assert len(drafted) == 36
for k, v in (('stand', 'c'), ('notBought', 'b'), ('getTheEvent', 'a')):
    assert sorted(ne[k]) == sorted(i for i, x in drafted.items() if x == v), k

# ---------------------------------------------------------------- check against the repos' files and write
def apply(cj, ed, now='[[now]]'):
    """The cue file as it stands after the edits. Used by this check and by make_addendum_006.py."""
    cues = cj['cues']
    by = {c['id']: c for c in cues}
    for cid, ch in ed['change'].items():
        c = by[cid]
        for k, v in ch.items():
            assert k in ('name', 'description', 'files'), (cid, k)
            assert c[k] != v, (cid, k, 'no change')
            c[k] = v
        c['credits_total'] = c['credits_each'] * c['files']
    for c in ed['add']:
        assert c['id'] not in by, c['id']
        last = max(i for i, x in enumerate(cues) if x['section'] == c['section'])
        assert cues[last]['section_name'] == c['section_name'], c['id']
        assert int(c['id'][1:]) == int(cues[last]['id'][1:]) + 1, (c['id'], cues[last]['id'])
        cues.insert(last + 1, dict(c))
        by[c['id']] = c
    t = cj['totals']
    t['cues'] = len(cues)
    t['files'] = sum(c['files'] for c in cues)
    t['seconds'] = float(sum(Decimal(str(c['seconds'])) * c['files'] for c in cues))
    t['first_pass_credits'] = sum(c['credits_total'] for c in cues)
    t['retake_credits'] = cj['proposed_cap'] - cj['held_for_review'] - t['first_pass_credits'] - t['model_test_credits']
    cj['changed'] = cj['changed'].rstrip() + ' ' + ed['changedLine'].replace('[[now]]', now)
    return cj

def numbers(cj):
    cues = cj['cues']
    n = {'cues': len(cues), 'files': sum(c['files'] for c in cues), 'seconds': float(sum(Decimal(str(c['seconds'])) * c['files'] for c in cues)),
         'firstPassCredits': sum(c['credits_total'] for c in cues), 'retakeCredits': cj['totals']['retake_credits'], 'byPriority': {}}
    for p in ('Must', 'Should', 'Could'):
        rows = [c for c in cues if c['priority'] == p]
        n['byPriority'][p] = {'cues': len(rows), 'files': sum(c['files'] for c in rows), 'credits': sum(c['credits_total'] for c in rows)}
    return n

if __name__ == '__main__':
    root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
    for name, ed in out.items():
        cj = json.loads((root / name / 'sound' / 'cues.json').read_text(encoding='utf-8'))
        ids = {c['id'] for c in cj['cues']}
        assert cj['totals']['model_test_credits'] == ed['modelTest'], name
        for r in ed['rows']:
            for c in r['cues']:
                assert c in ids or c in {a['id'] for a in ed['add']}, (name, c)
        for r in ed['carried']:
            for c in r['by']:
                assert c in ids or c in {a['id'] for a in ed['add']}, (name, c)
                assert c in r['words'], (name, r['event'], c)
            for s in r['at']:
                assert '`' + s + '`' in r['words'], (name, r['event'], s)
        for c in ed['notBought']:
            assert c in ids, (name, c)
        after = apply(cj, ed)
        n = numbers(after)
        assert n == ed['expect'], (name, n)
        for c in after['cues']:
            assert list(c) == KEYS and c['credits_each'] == each(c['seconds']) and c['credits_total'] == c['credits_each'] * c['files'], c['id']
            assert isinstance(c['seconds'], int) == (c['type'] == 'loop'), c['id']
        assert n['firstPassCredits'] + after['totals']['model_test_credits'] <= 13000, name
        print(name, json.dumps(n))
    (here / 'cue_edits_006.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
    print('written', here / 'cue_edits_006.json')
