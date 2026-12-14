import sys
from PIL import Image
import numpy as np
def m(path, boxes):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)
    for n,(x0,y0,x1,y1) in boxes.items():
        a=im[y0:y1,x0:x1].reshape(-1,3); print('  ',n, a.mean(0).round(0), 'sd', a.std(0).round(0))
d=sys.argv[1]+'/'
print('back'); m(d+'gallery-back-rough.png', {'heap L slope':(605,465,630,485),'heap R slope':(650,465,675,485),'floor front':(540,540,740,570),'drift L':(330,520,420,560),'floor beside L':(480,470,540,490)})
print('fwd'); m(d+'gallery-fwd-rough.png', {'heap L slope':(605,490,630,510),'heap R slope':(650,490,675,510),'floor front':(540,560,740,590),'floor beside L':(480,500,540,520), 'drift L':(420,470,480,490)})
print('s08'); m(d+'gallery-s08-rough.png', {'heap L slope':(622,423,638,440),'heap R slope':(642,423,658,440),'floor L of heap':(520,440,580,455),'floor R of heap':(700,440,760,455),'floor in front':(580,470,700,490),'drift R':(740,455,820,480)})
