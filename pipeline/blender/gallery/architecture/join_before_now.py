"""LOOK / before / now: joins two tables of measure_patches.py or measure_shafts.py (the earlier take's and this one's).

  python3 pipeline/blender/gallery/architecture/join_before_now.py <before patch_table.md> <now patch_table.md> <before shaft_table.md> <now shaft_table.md> --before b72cf51 [--out before_now_table.md]
"""
import sys


def rows(path):
    out = []
    for line in open(path):
        if line.startswith('|') and not line.startswith('|---'):
            out.append([c.strip() for c in line.strip().strip('|').split('|')])
    return out[0], out[1:]


def main():
    a = [x for x in sys.argv[1:]]
    out = a[a.index('--out') + 1] if '--out' in a else None
    name = a[a.index('--before') + 1] if '--before' in a else 'before'
    pb, pn, sb, sn = a[:4]
    md = [f'# LOOK / before (`{name}`) / now, at `gallery.look`', '',
          'Joined by `join_before_now.py` from the tables of `measure_patches.py` and `measure_shafts.py` of the two takes. Luminance is linear.', '',
          '## Patches', '', '| patch | LOOK lum | before lum | now lum | still / LOOK (shares), before | still / LOOK (shares), now | LOOK sRGB | before sRGB | now sRGB |', '|---|---|---|---|---|---|---|---|---|']
    hb, rb = rows(pb); hn, rn = rows(pn); b = {r[0].split(' (until')[0]: r for r in rb}
    for r in rn:
        k = r[0].split(' (until')[0]; o = b.get(k)
        md.append(f'| {k} | {r[2]} | {o[3] if o else ""} | {r[3]} | {o[6] if o else ""} | {r[6]} | {r[7]} | {o[8] if o else ""} | {r[8]} |')
    md += ['', '## Shafts at heights (in brackets: over the same shaft beside its flame) and the floor', '', '| where | LOOK lum | before lum | now lum | LOOK sRGB | before sRGB | now sRGB |', '|---|---|---|---|---|---|---|']
    hb, rb = rows(sb); hn, rn = rows(sn); b = {(r[0], r[1]): r for r in rb}
    for r in rn:
        if len(r) < 8:
            continue
        o = b.get((r[0], r[1]))
        md.append(f'| {r[0]}, {r[1]} | {r[2]} ({r[4]}) | {o[3] + " (" + o[5] + ")" if o else ""} | {r[3]} ({r[5]}) | {r[6]} | {o[7] if o else ""} | {r[7]} |')
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


main()
