# Composes the sheets from the renders and the scene pictures. Nothing is drawn across a picture.
import json, os, glob
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../.."); SH = OUT + "/planning/world-layout-sheets"; os.makedirs(SH, exist_ok=True)
REPO = "/home/user/workspace/repos/Desert-Tomb-Expedition"
inv = json.load(open(REPO + "/planning/Desert Tomb Expedition - World Inventory.json"))
fits = json.load(open(HERE + "/fits.json"))
NAMES = {"P01": "01 The dig camp", "P02": "02 The tomb front", "P03": "03 The entry ramp", "P04": "04 The hall of pillars", "P05": "05 The treasury", "P06": "06 The blade bridge", "P07": "07 The key room", "P08": "08 The gallery of kings", "P09": "09 The scorpion", "P10": "10 The burial chamber", "P11": "11 The mask", "P12": "12 The escape, inside", "13a": "13a The front falls", "13b": "13b The last view", "LOOK": "Look pick The gallery of kings"}
def font(sz, bold=False): return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else ""), sz)
IDX = {e["code"]: REPO + "/" + e["folder"] + "/" + e["file"] for e in inv["picture_index"]}
IDX.update({"13a": "/home/user/workspace/s13remake/Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png", "13b": "/home/user/workspace/s13remake/Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png",
            "LOOK": REPO + "/references/drafts/round-2/Desert Tomb Expedition - R2 1B - 2720x1530.png"})
def picfile(code): return IDX[code]
for old in glob.glob(SH + "/*Camera Match 13 The escape, outside*"): os.remove(old)
written = []
for code, nm in NAMES.items():
    f = picfile(code); assert f, code
    src = Image.open(f).convert("RGB"); ren = Image.open(f"{HERE}/renders/cam-{code}.png").convert("RGB")
    if src.size == (2752, 1536):   # a little wider than 16:9: the camera frame is 2720x1530, so the picture is 1280x714 and the grey view is cut to the same rows; the 3 px strips above and below stay white
        pic = Image.new("RGB", (1280, 720), "white"); pic.paste(src.resize((1280, 714), Image.LANCZOS), (0, 3)); r2 = Image.new("RGB", (1280, 720), "white"); r2.paste(ren.crop((0, 3, 1280, 717)), (0, 3)); ren = r2
    else: pic = src.resize((1280, 720), Image.LANCZOS)
    bl = Image.blend(pic, ren, 0.5)
    S = Image.new("RGB", (3840, 800), "white"); S.paste(pic, (0, 0)); S.paste(ren, (1280, 0)); S.paste(bl, (2560, 0))
    d = ImageDraw.Draw(S); ft = fits[code]
    num = f"mean {ft['mean_px']:.0f} px ({100*ft['mean_px']/2720:.1f}%), worst {ft['worst_px']:.0f} px ({100*ft['worst_px']/2720:.1f}%) on {ft['n_fit']} landmarks used"
    if ft["check_worst_px"] is not None: num += f"; {ft['n_chk']} more checked, worst {ft['check_worst_px']:.0f} px ({100*ft['check_worst_px']/2720:.1f}%)"
    d.text((16, 728), f"Camera match {nm}    left: the picture ({os.path.basename(f)})    middle: grey boxes from the solved camera    right: 50/50 blend", font=font(22, True), fill="black")
    d.text((16, 762), f"Reprojection error in full-size pixels (2720 wide; pass mark 5% = 136 px): {num}.  Result: {ft['verdict']}", font=font(20), fill="black")
    p = f"{SH}/Desert Tomb Expedition - World Layout Camera Match {nm} - 3840x800.jpg"; S.save(p, quality=92); written.append(p)
    S.resize((1600, 333), Image.LANCZOS).save(f"{HERE}/look/sheet-{code}.jpg", quality=88)
def stack(kind, title, legend):
    import textwrap
    legend = [x for l in legend for x in textwrap.wrap(l, 205)]
    A = Image.open(f"{HERE}/renders/{kind}-A.png").convert("RGB"); B = Image.open(f"{HERE}/renders/{kind}-B.png").convert("RGB")
    Wd = max(A.width, B.width) + 32; Ht = 60 + A.height + 16 + B.height + 30 * len(legend) + 24
    S = Image.new("RGB", (Wd, Ht), "white"); d = ImageDraw.Draw(S)
    d.text((16, 14), title, font=font(24, True), fill="black"); S.paste(A, (16, 60)); S.paste(B, (16, 60 + A.height + 16))
    y = 60 + A.height + 16 + B.height + 10
    for l in legend: d.text((16, y), l, font=font(17), fill="black"); y += 30
    for old in glob.glob(f"{SH}/Desert Tomb Expedition - World Layout {kind.capitalize()} - *.jpg"): os.remove(old)
    p = f"{SH}/Desert Tomb Expedition - World Layout {kind.capitalize()} - {Wd}x{Ht}.jpg"; S.save(p, quality=92); written.append(p)
    S.save(f"{HERE}/look/sheet-{kind}.jpg", quality=88) if Wd <= 1600 else S.resize((1600, int(Ht * 1600 / Wd)), Image.LANCZOS).save(f"{HERE}/look/sheet-{kind}.jpg", quality=88)
print("\n".join(written))
