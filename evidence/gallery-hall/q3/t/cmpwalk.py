# cmpwalk.py <dir>: walk check: per step, trial minus head (per channel max, mean abs); lamp names constant?
import sys, json, glob, os, numpy as np
from PIL import Image
d = sys.argv[1]
rows = [json.loads(l) for l in open(f'{d}/walk.jsonl')]
steps = [r['step'] for r in rows if r['label'] == 'head']
worst = [0, 0, 0]; worstmean = 0.0; tot = 0; over1 = 0
for s in steps:
    a = np.asarray(Image.open(f'{d}/{s}@head.png').convert('RGB')).astype(np.int32); b = np.asarray(Image.open(f'{d}/{s}@trial.png').convert('RGB')).astype(np.int32)
    ad = np.abs(b - a); mx = ad.reshape(-1, 3).max(axis=0); mn = ad.reshape(-1, 3).mean(axis=0); m = ad.max(axis=2)
    worst = [max(worst[i], int(mx[i])) for i in range(3)]; worstmean = max(worstmean, float(mn.max())); over1 += int((m > 1).sum()); tot += 1
    print(f'{s:10s} px changed {int((m>0).sum()):7d}  max {mx[0]},{mx[1]},{mx[2]}  mean {mn[0]:.4f},{mn[1]:.4f},{mn[2]:.4f}  px>1 {int((m>1).sum())}')
print('STEPS', tot, 'worst max per channel', worst, 'worst mean', round(worstmean, 4), 'px>1 over all steps', over1)
names = {(r['full'], r['noFixedGlint']) for r in rows if r['label'] == 'names'}
print('LAMP LISTS over', sum(1 for r in rows if r['label'] == 'names'), 'steps: distinct', len(names)); [print('  ', n[1]) for n in names]
dc = {(r['step']): r['drawCalls'] for r in rows if r['label'] == 'head'}; dt = {(r['step']): r['drawCalls'] for r in rows if r['label'] == 'trial'}
print('draw calls equal at every step:', all(dc[s] == dt.get(s) for s in steps))
