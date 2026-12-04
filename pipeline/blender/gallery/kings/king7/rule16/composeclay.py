# usage: composeclay.py <tag> -> unmarked side-by-sides under out/work/king7_G/attach/
import sys, hashlib
from PIL import Image
D='/home/user/workspace/dte/out/work/king7_G/'; A=D+'attach/'; tag=sys.argv[1]
t=Image.open('/home/user/workspace/dte/out/work/king7_goon/te_k7.png').convert('RGB')
for k in 'ab':
    c=Image.open(D+f'{tag}_{k}.png').convert('RGB')
    c2=c.resize((int(c.width*1530/c.height),1530),Image.LANCZOS)
    w=Image.new('RGB',(t.width+c2.width,1530)); w.paste(c2,(0,0)); w.paste(t,(c2.width,0))
    o=A+f'king7_G_clay_{k}_beside_T-E.png'; w.save(o)
    print(hashlib.sha256(open(o,'rb').read()).hexdigest(), o.replace('/home/user/workspace/dte/',''))
    print(hashlib.sha256(open(D+f'{tag}_{k}.png','rb').read()).hexdigest(), f'out/work/king7_G/{tag}_{k}.png')
