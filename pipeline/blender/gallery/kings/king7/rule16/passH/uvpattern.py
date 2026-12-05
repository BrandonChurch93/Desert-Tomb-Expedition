# measure only (no picture): the pattern's own coordinates (UVPattern) on the robe of the built figure:
# are they one value a vertex, do any faces lie folded (mirrored) in pattern space, and how many pattern metres go to a surface metre
import bpy, bmesh, numpy as np, math
o=[o for o in bpy.data.objects if o.type=='MESH' and 'UVPattern' in o.data.uv_layers][0]
me=o.data; print('MEAS object',o.name,'verts',len(me.vertices),'faces',len(me.polygons),'layers',[u.name for u in me.uv_layers])
ri=[i for i,m in enumerate(me.materials) if m and m.name.startswith('king7_robe')][0]
bm=bmesh.new(); bm.from_mesh(me); uvp=bm.loops.layers.uv['UVPattern']
split=0; seen={}
flip=0; n=0; su=[]; sv=[]; ang=[]
for f in bm.faces:
    if f.material_index!=ri: continue
    for l in f.loops:
        k=l.vert.index; uv=(round(l[uvp].uv.x,5),round(l[uvp].uv.y,5))
        if k in seen and seen[k]!=uv: split+=1
        seen.setdefault(k,uv)
    L=f.loops; p=[l.vert.co for l in L]; q=[l[uvp].uv for l in L]
    e1=p[1]-p[0]; e2=p[-1]-p[0]; a=q[1]-q[0]; b=q[-1]-q[0]
    det=a.x*b.y-a.y*b.x
    if abs(det)<1e-12: continue
    n+=1
    # dP/du, dP/dv in pattern space
    dPdu=(e1*b.y-e2*a.y)/det; dPdv=(-e1*b.x+e2*a.x)/det
    su.append(dPdu.length); sv.append(dPdv.length)
    cr=dPdu.cross(dPdv)
    if cr.dot(f.normal)<0: flip+=1
su=np.array(su); sv=np.array(sv)
print('MEAS robe faces',n,'; vertices with more than one pattern value',split,'; faces mirrored in pattern space',flip)
for nm,s in (('level (u)',su),('upright (v)',sv)):
    print('MEAS surface metres for one pattern metre, %s: median %.3f, tenth %.3f, ninetieth %.3f'%(nm,np.median(s),np.percentile(s,10),np.percentile(s,90)))
