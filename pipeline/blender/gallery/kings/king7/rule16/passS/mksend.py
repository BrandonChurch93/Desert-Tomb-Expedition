"""pass S: the unmarked pictures for sending, each 2720x1530: (1) S09's king | ours at the look view; (2) T-E | clay in T-E's frame
(arms and blades); (3) T-E | our front film. Nothing is drawn on any of them. usage: mksend.py <stills tag> <clay tag>"""
import sys
from PIL import Image
T, C = sys.argv[1], sys.argv[2]; S = 'out/work/king7_S/'
def canvas(ims, out, h=1450, gap=60):
    rs = [im.resize((round(im.width * h / im.height), h), Image.LANCZOS) for im in ims]
    W = sum(r.width for r in rs) + gap * (len(rs) - 1)
    if W > 2660:
        k = 2660 / W; rs = [r.resize((round(r.width * k), round(r.height * k)), Image.LANCZOS) for r in rs]; W = sum(r.width for r in rs) + gap * (len(rs) - 1)
    c = Image.new('RGB', (2720, 1530), (24, 24, 24)); x = (2720 - W) // 2
    for r in rs: c.paste(r, (x, (1530 - r.height) // 2)); x += r.width + gap
    c.save(S + out); print(S + out, c.size)
s09 = Image.open('references/approved/Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png').convert('RGB')
look = Image.open(f'out/work/king7_L/gallery.look.{T}.png').convert('RGB')
canvas([s09.crop((2260, 200, 2620, 1240)), look.crop((2260, 60, 2720, 1240))], f'pair_S09king_ours_look_{T}.png')
te = Image.open('out/work/king7_goon/te_k7.png').convert('RGB')
canvas([te, Image.open(f'out/work/king7_J/{C}_a.png').convert('RGB')], f'clay_whole_TE_{C}.png')
fr = Image.open(f'out/work/king7_L/gallery.king7.front.{T}.png').convert('RGB')
canvas([te, fr.crop((997, 0, 1727, 1530))], f'pair_TE_front_{T}.png')
