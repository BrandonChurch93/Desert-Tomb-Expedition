import json, sys, gzip, base64
# Order 329 add-on (orders file 141): for each frame over 500 ms, what the logs of the same call show in the 2 s before it
# (per-frame rows: length, page's own work, shader-link calls, ms inside shader calls; state samples; marks; words first drawn;
# network). Also the longest frame in three named stretches. Usage: b329.py <result.json>...
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Canyon'}
def one(no, d):
    S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if 't' in x]
    r = [x for x in rows if x[0] > t0]
    sec = lambda t: round((t - t0) / 1000, 2)
    seen = sorted(((e['t'], w) for w, e in (S.get('prompts') or {}).get('seen', {}).items()))
    print(f"== walk {no} {(d.get('tree') or {}).get('name') or d.get('tree_name')} | session start at page {round(t0/1000,1)} s | last network response at {S['net'].get('lastDoneS')} s | profile on: {S.get('causeRun')}")
    print('   state changes (s into session):', [(sec(x['t']), N.get(str(x.get('a'))), x.get('s')) for x in sm if x.get('p')])
    for x in r:
        if x[1] > 500:
            w = [y for y in r if x[0] - x[1] - 2000 <= y[0] < x[0]]
            print(f"   FRAME {x[1]} ms ends {sec(x[0])} s | own work {x[3]} | links {x[4]} | shader-call ms {x[5]}")
            print(f"      2 s before: frames {len(w)} | link calls {sum(y[4] for y in w)} | shader-call ms {sum(y[5] for y in w)} | frames over 100: {[(sec(y[0]), y[1], y[3], y[4], y[5]) for y in w if y[1] > 100]} | median {sorted(y[1] for y in w)[len(w)//2] if w else None}")
            print('      state samples in 5 s before:', [(sec(y['t']), N.get(str(y.get('a'))), y.get('s'), y.get('x'), y.get('z')) for y in sm if x[0] - 5000 <= y['t'] <= x[0] + 500])
            print('      marks in 5 s before:', [(sec(m['t']), m['label']) for m in S['marks'] if x[0] - 5000 <= m['t'] <= x[0] + 500])
            print('      words first drawn in 5 s before:', [(sec(t), w_) for t, w_ in seen if x[0] - 5000 <= t <= x[0] + 500])
            print('      8 frames after:', [(y[1], y[3], y[4]) for y in r if y[0] > x[0]][:8])
    def stretch(name, a, b):
        w = [y for y in r if a <= y[0] <= b]
        if not w: print('   stretch', name, 'none'); return
        m = max(w, key=lambda y: y[1])
        print(f"   stretch {name}: {sec(a)}-{sec(b)} s | frames {len(w)} | longest {m[1]} ms at {sec(m[0])} (work {m[3]}, links {m[4]}) | over 100/250/500: {sum(y[1]>100 for y in w)}/{sum(y[1]>250 for y in w)}/{sum(y[1]>500 for y in w)} | links {sum(y[4] for y in w)}")
    st = lambda s_: [x['t'] for x in sm if x.get('s') == s_ and x.get('p')]
    ft = lambda w_: [t for t, x in seen if x == w_]
    try: stretch('Hall of Pillars, oil lit to first mirror-count line', st('pillars_lit')[0], ft('Mirrors turned: 1 of 4. Three are still dark.')[0])
    except Exception as e: print('   stretch pillars: ', e)
    try: stretch('Gallery, 5 s after the scorpion fell', st('gallery_scorpion_defeated')[0], st('gallery_scorpion_defeated')[0] + 5000)
    except Exception as e: print('   stretch gallery: ', e)
    try: stretch('Key Room, unlocked to the Gallery', st('keyroom_unlocked')[0], min(x['t'] for x in sm if str(x.get('a')) == '7' and x.get('p')))
    except Exception as e: print('   stretch keyroom: ', e)
for f in sys.argv[1:]:
    D = json.load(open(f)); print('####', D['label']); one(1, D)
    for m in D.get('more') or []:
        if 'summary' in m: one(m.get('walk_no'), m)
