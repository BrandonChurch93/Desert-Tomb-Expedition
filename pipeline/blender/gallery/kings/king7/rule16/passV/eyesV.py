"""pass V: my own look, unmarked: the eyes' strip of the front and three-quarter clay views of each tag, enlarged, rows stacked.
usage: eyesV.py <out.png> <tag> [...]"""
import sys
from PIL import Image
rows = []
for t in sys.argv[2:]:
    g = Image.open(f'out/work/king7_J/{t}_G.png').convert('RGB'); q = Image.open(f'out/work/king7_J/{t}_q.png').convert('RGB'); p = Image.open(f'out/work/king7_J/{t}_p.png').convert('RGB')
    cs = [g.crop((int(g.width * .22), int(g.height * .33), int(g.width * .78), int(g.height * .50))), q.crop((int(q.width * .22), int(q.height * .33), int(q.width * .72), int(q.height * .50))), p.crop((int(p.width * .30), int(p.height * .30), int(p.width * .80), int(p.height * .56)))]
    h = 330; cs = [c.resize((round(c.width * h / c.height), h), Image.LANCZOS) for c in cs]
    r = Image.new('RGB', (sum(c.width for c in cs) + 40, h), (24, 24, 24)); x = 0
    for c in cs: r.paste(c, (x, 0)); x += c.width + 20
    rows.append(r)
W = max(r.width for r in rows); c = Image.new('RGB', (W, sum(r.height for r in rows) + 16 * (len(rows) - 1)), (24, 24, 24)); y = 0
for r in rows: c.paste(r, (0, y)); y += r.height + 16
c.thumbnail((1900, 1500)); c.save(sys.argv[1]); print(sys.argv[1], c.size)
