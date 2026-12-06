"""pass V: same-camera clay comparison for sending, unmarked, 2720x1530: T-E's head at the left; then two rows of the three clay
views (G front, q three-quarter, p profile): upper row the first tag, lower row the second tag. No marks, no words on the picture.
usage: mkpairV.py <tagA> <tagB> <out.png>"""
import sys
from PIL import Image
a, b, out = sys.argv[1:4]
te = Image.open('out/work/king7_goon/te_k7.png').convert('RGB').crop((262, 190, 472, 420))
rows = []
for t in (a, b):
    ims = [Image.open(f'out/work/king7_J/{t}_{v}.png').convert('RGB') for v in 'Gqp']
    h = 700; rs = [im.resize((round(im.width * h / im.height), h), Image.LANCZOS) for im in ims]
    r = Image.new('RGB', (sum(x.width for x in rs) + 24 * 2, h), (24, 24, 24)); x = 0
    for i in rs: r.paste(i, (x, 0)); x += i.width + 24
    rows.append(r)
teh = 700; ter = te.resize((round(te.width * teh / te.height), teh), Image.LANCZOS)
W = ter.width + 40 + rows[0].width
c = Image.new('RGB', (2720, 1530), (24, 24, 24)); x0 = (2720 - W) // 2; y0 = (1530 - (700 * 2 + 30)) // 2
c.paste(ter, (x0, (1530 - teh) // 2))
c.paste(rows[0], (x0 + ter.width + 40, y0)); c.paste(rows[1], (x0 + ter.width + 40, y0 + 730))
c.save(out); v = c.copy(); v.thumbnail((1900, 1100)); v.save(out.replace('.png', '_view.png')); print(out, c.size)
