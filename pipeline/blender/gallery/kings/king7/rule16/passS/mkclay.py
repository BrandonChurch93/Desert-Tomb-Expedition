"""pass S: the clay head for sending: T-E's head | clay front (view G) | clay three-quarter (view q), unmarked, on a 2720x1530 canvas;
and a smaller copy for my own look. usage: mkclay.py <tag>"""
import sys
from PIL import Image
tag = sys.argv[1]
te = Image.open('out/work/king7_goon/te_k7.png').convert('RGB').crop((262, 190, 472, 420))
ims = [te, Image.open(f'out/work/king7_J/{tag}_G.png').convert('RGB'), Image.open(f'out/work/king7_J/{tag}_q.png').convert('RGB')]
H = 960; rs = [im.resize((round(im.width * H / im.height), H), Image.LANCZOS) for im in ims]
gap = 40; W = sum(r.width for r in rs) + gap * (len(rs) - 1)
if W > 2640:
    k = 2640 / W; rs = [r.resize((round(r.width * k), round(r.height * k)), Image.LANCZOS) for r in rs]; W = sum(r.width for r in rs) + gap * (len(rs) - 1)
c = Image.new('RGB', (2720, 1530), (24, 24, 24)); x = (2720 - W) // 2; y = (1530 - rs[0].height) // 2
for r in rs: c.paste(r, (x, y)); x += r.width + gap
out = f'out/work/king7_S/clay_head_{tag}_TE_front_threequarter.png'; c.save(out)
v = c.crop((0, 250, 2720, 1280)); v.thumbnail((1700, 700)); v.save(f'out/work/king7_S/view_clay_{tag}.png'); print(out)
