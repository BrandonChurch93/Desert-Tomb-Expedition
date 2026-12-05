"""pass S: unmarked pairs for one clay tag: T-E's head | clay front (view G, T-E's own frame) | clay three-quarter (view q); and
T-E | clay in T-E's frame (view a) | clay from the look view's eye (view c). usage: pairs.py <tag>"""
import sys, os
from PIL import Image
T = sys.argv[1]; J = 'out/work/king7_J/'; S = 'out/work/king7_S/'
te = Image.open('out/work/king7_goon/te_k7.png').convert('RGB')
t = te.crop((262, 190, 472, 420)).resize((840, 920), Image.LANCZOS)
g = Image.open(J + T + '_G.png').convert('RGB'); q = Image.open(J + T + '_q.png').convert('RGB'); q = q.resize((int(q.width * 920 / q.height), 920))
o = Image.new('RGB', (840 * 2 + 40 + q.width, 920), (20, 20, 20)); o.paste(t, (0, 0)); o.paste(g, (860, 0)); o.paste(q, (1720, 0)); o.save(S + 'pairG_TE_' + T + '.png')
if os.path.exists(J + T + '_a.png'):
    a = Image.open(J + T + '_a.png').convert('RGB'); ims = [te.crop((0, 100, 730, 1000)), a.crop((0, 100, 730, 1000))]
    if os.path.exists(J + T + '_c.png'): ims.append(Image.open(J + T + '_c.png').convert('RGB'))
    h = 1100; ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
    o = Image.new('RGB', (sum(i.width for i in ims) + 20 * (len(ims) - 1), h), (20, 20, 20)); x = 0
    for i in ims: o.paste(i, (x, 0)); x += i.width + 20
    o.save(S + 'pair_a_TE_' + T + '.png')
