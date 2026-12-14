# cmpctl.py <dir> <labelA> <labelB>: per step, B minus A; totals only (noise control between two runs)
import sys, json, numpy as np
from PIL import Image
d, la, lb = sys.argv[1:4]
rows = [json.loads(l) for l in open(f'{d}/walk.jsonl')]
steps = [r['step'] for r in rows if r['label'] == la]
tot = 0; steps_diff = 0; over1 = 0; worst = [0, 0, 0]; ident = 0
for s in steps:
    a = np.asarray(Image.open(f'{d}/{s}@{la}.png').convert('RGB')).astype(np.int32); b = np.asarray(Image.open(f'{d}/{s}@{lb}.png').convert('RGB')).astype(np.int32)
    ad = np.abs(b - a); m = ad.max(axis=2); n = int((m > 0).sum()); mx = ad.reshape(-1, 3).max(axis=0)
    tot += 1; ident += n == 0; steps_diff += n > 0; over1 += int((m > 1).sum()); worst = [max(worst[i], int(mx[i])) for i in range(3)]
    if n: print(f'{s:10s} px changed {n}  max {mx[0]},{mx[1]},{mx[2]}')
print('STEPS', tot, 'identical', ident, 'with stray px', steps_diff, 'px>1 total', over1, 'worst', worst)
