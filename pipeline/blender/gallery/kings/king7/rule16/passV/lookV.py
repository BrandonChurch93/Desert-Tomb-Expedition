"""pass V: my own look, unmarked: for each tag one row of the three clay views (G front, q three-quarter, p profile), cut to the
head between brow band and chin, rows stacked (first tag on top). usage: lookV.py <out.png> <tag> [tag ...] [--full]"""
import sys
from PIL import Image
out, tags = sys.argv[1], [t for t in sys.argv[2:] if not t.startswith('--')]
full = '--full' in sys.argv
rows = []
for t in tags:
    ims = [Image.open(f'out/work/king7_J/{t}_{v}.png').convert('RGB') for v in 'Gqp']
    cs = [im if full else im.crop((int(im.width * 0.05), int(im.height * 0.26), int(im.width * 0.95), int(im.height * 0.80))) for im in ims]
    h = min(c.height for c in cs); cs = [c.resize((round(c.width * h / c.height), h)) for c in cs]
    r = Image.new('RGB', (sum(c.width for c in cs) + 20 * 2, h), (24, 24, 24)); x = 0
    for c in cs: r.paste(c, (x, 0)); x += c.width + 20
    rows.append(r)
W = max(r.width for r in rows); c = Image.new('RGB', (W, sum(r.height for r in rows) + 20 * (len(rows) - 1)), (24, 24, 24)); y = 0
for r in rows: c.paste(r, (0, y)); y += r.height + 20
c.thumbnail((1900, 1500)); c.save(out); print(out, c.size)
