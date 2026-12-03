#!/usr/bin/env python3
"""Which stretch of a line on the water the deck's last run hides from a camera. Usage: sight.py"""
import math
DECK = dict(x0=-0.7, x1=0.7, z0=40.0, z1=46.0, top=-0.7, bot=-0.8)
def hidden(cam, p):
    # the ray from cam to p crosses the slab's top or bottom face inside its outline, or its end face
    for y in (DECK['top'], DECK['bot']):
        if (cam[1]-y)*(p[1]-y) < 0:
            k = (cam[1]-y)/(cam[1]-p[1]); x = cam[0]+(p[0]-cam[0])*k; z = cam[2]+(p[2]-cam[2])*k
            if DECK['x0'] <= x <= DECK['x1'] and DECK['z0'] <= z <= DECK['z1']: return True
    return False
def stretch(cam, a, b, y=-1.2, n=2000):
    out = []; prev = None
    for i in range(n+1):
        k = i/n; p = (a[0]+(b[0]-a[0])*k, y, a[1]+(b[1]-a[1])*k)
        h = hidden(cam, p)
        if h != prev: out.append((round(p[0],2), round(p[2],2), 'hidden' if h else 'seen')); prev = h
    return out
cams = {'S02': (0.508,0.55,42.6), 'LOOK': (-0.032,0.55,46.0), 'eye at the stop (1.65 over the deck)': (0,0.95,40.6)}
lines = {'old': ((-7.0,41.0),(4.0,38.6)), 'new': ((-7.0,42.8),(4.0,35.2))}
for ln, (a,b) in lines.items():
    for cn, c in cams.items():
        print(ln, '|', cn, '|', stretch(c, a, b), '| at the back top y -1.15:', stretch(c, a, b, y=-1.15))
