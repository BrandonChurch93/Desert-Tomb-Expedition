"""details34.py: writes reports/king1/round34-details.md from this round's logs (numbers and hashes are copied by code, not retyped)."""
import os, hashlib, glob, json, subprocess
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; L = R + 'reports/king1/round34-logs/'; T = '/dev/shm/k1r34/'
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
o = ['# Round 34 details, King 1 (TEST ONLY: nothing installed, no rebake, no new surface sheet; rows stay stand-in)', '',
     'Every number below is MEASURED by code unless marked otherwise. The stills and the test states were held in memory (`/dev/shm/k1r34`) and are not kept; their sha256 are here, and the tools that remake them are in `reports/king1/round34-logs/`.', '']
o += ['## Sources (unchanged, read only)', '']
src = [('R25, the installed king (git, this branch)', R + 'public/assets/gallery/bay1/king_left1.glb'), ('R25 colour map', R + 'public/assets/gallery/bay1/maps/king_left1_albedo.png'), ('R25 normal map', R + 'public/assets/gallery/bay1/maps/king_left1_normal.png'),
       ('R25 occlusion, roughness, metal map', R + 'public/assets/gallery/bay1/maps/king_left1_orm.png'), ('R32 on the fist charts (gold)', W + 'shape31/WH3eM2/king_left1.glb'), ('R32 plain (masks)', W + 'shape31/WH3e/king_left1.glb'),
       ('F on the fist charts (gold)', W + 'shape33/F3M2/king_left1.glb'), ('F plain (masks)', W + 'shape33/F3/king_left1.glb')] + \
      [('R32 maps (maps32/Td) ' + f, W + 'maps32/Td/king_left1_%s.png' % f) for f in ('albedo', 'normal', 'orm')] + [('F maps (maps32/Fd) ' + f, W + 'maps32/Fd/king_left1_%s.png' % f) for f in ('albedo', 'normal', 'orm')] + \
      [('the approved king picture', R + 'references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png'), ('kit/04-LOOK.md', R + 'kit/04-LOOK.md')]
o += ['| what | bytes | sha256 |', '|---|---|---|'] + ['| %s | %d | `%s` |' % (n, os.path.getsize(p), sha(p)) for n, p in src if os.path.exists(p)] + ['']
o += ['## Test states (far fist only; flags as in `mk34.py`: L one baked-light texel, N one normal, M flat normal map, O occlusion 255, o occlusion even at 205 (letter E in names), A colour and roughness to the forearm\'s, c colour alone, r roughness alone)', '',
      '| state | flags | glb sha256 | colour map | normal map | orm map | drawn |', '|---|---|---|---|---|---|---|']
for p in sorted(glob.glob(L + 'state_*.json')):
    j = json.load(open(p)); n = j['name']; d = T + 'states/' + n + '/'
    if not os.path.isdir(d): continue
    o.append('| %s | %s | `%s` | `%s` | `%s` | `%s` | %s |' % (n, j['flags'] or '-', j['glb_sha256'][:16], sha(d + 'king_left1_albedo.png')[:16], sha(d + 'king_left1_normal.png')[:16], sha(d + 'king_left1_orm.png')[:16], 'yes' if glob.glob(T + 'stills/k1_r34_%s_*.png' % n) else 'no (made, not drawn)'))
o += ['', 'Reference for L, N, A (`r34_ref.json`): ' + ' '.join(json.dumps(json.load(open(W + 'r34_ref.json'))).split())[:900], '']
o += ['## Stills (film tier, 1360x765, 16 samples, the unforced eye; passing p1 p2, standing t1 t2; in memory only)', '', '| still | bytes | file sha256 | pixels sha256 | seconds |', '|---|---|---|---|---|']
for p in sorted(glob.glob(T + 'stills/k1_r34_*.png')):
    j = json.load(open(p[:-4] + '.json')); o.append('| %s | %d | `%s` | `%s` | %.1f |' % (os.path.basename(p), os.path.getsize(p), sha(p), j.get('pixelsSha256', '?'), j.get('drawSeconds', 0)))
o += ['', '## Far fist against its forearm and the near fist (L* medians over the seen pixels of each region; `meas34.py`, `r34_fist.json`)', '', 'In state names T is R32; R25, T, F, Fplain and Flit are measured on round 33\'s stills; the rest are this round\'s test states.', '', '```', subprocess.run(['python3', W + 'tab34.py'], capture_output=True, text=True, env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1')).stdout.rstrip(), '```', '']
o += ['## Disk and render budget (`budget_r34.log`, `disk_r34.log`)', '', '```', rd(W + 'budget_r34.log'), '', rd(W + 'disk_r34.log'), '```', '', '## My slips (`r34_slips.txt`)', '', '```', rd(W + 'r34_slips.txt'), '```', '']
o += ['## Gates on the committed tree (installed king R25; `gate_r34_summary.log`)', '', '```', rd(W + 'gate_r34_summary.log'), '```', '']
o += ['## Proof pictures (whole stills side by side, unmarked; `proofs34_raw.txt`)', '', '```', rd(W + 'r34/proofs34_raw.txt'), '```', '']
o += ['## Files in `reports/king1/round34-logs/`', '', '| file | bytes | sha256 |', '|---|---|---|'] + ['| %s | %d | `%s` |' % (os.path.basename(p), os.path.getsize(p), sha(p)) for p in sorted(glob.glob(L + '*')) if os.path.isfile(p)] + ['']
for n in ('round34-notes.md',):
    p = R + 'reports/king1/' + n
    if os.path.exists(p): o += ['`reports/king1/%s` sha256 `%s`' % (n, sha(p)), '']
open(R + 'reports/king1/round34-details.md', 'w').write('\n'.join(o)); print(len(o), 'lines', sha(R + 'reports/king1/round34-details.md'))
