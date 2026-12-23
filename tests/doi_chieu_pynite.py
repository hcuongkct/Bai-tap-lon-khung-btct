# Đối chiếu bộ giải với PyNite (pip install PyNiteFEA). Chạy: node tests/xuat-mo-hinh.mjs && python tests/doi_chieu_pynite.py
import json
from Pynite import FEModel3D
d=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'mohinh.json'))); m=FEModel3D(); E=30e6;G=.4*E
m.add_material('c',E,G,.2,0); m.add_material('r',E*200,G,.2,0)
for i,n in enumerate(d['nodes']):
    m.add_node(f'N{i}',n['x'],n['z'],n['y'])   # PyNite: Y dung
    if n['f']==0: m.def_support(f'N{i}',*[True]*6)
def J(b,h):
    a,c=max(b,h),min(b,h); return a*c**3*(1/3-.21*c/a*(1-c**4/12/a**4))
for i,e in enumerate(d['mem']):
    b,h=[x/1000 for x in d['sec'][e['s']]]
    big,sml=b*h**3/12,h*b**3/12; s=f"{e['s']}"
    if s not in m.sections: m.add_section(s,b*h,*((big,sml) if e['t']=='C' else (sml,big)),J(b,h)*(1 if e['t']=='C' else d['kx']))
    m.add_member(f'M{i}',f"N{e['a']}",f"N{e['b']}",'c',s,rotation=0)
# cot: kiem tra huong truc bang cach dung ngam cung; san cung = thanh giang rat cung
m.add_section('g',5,1e-10,1e-10,1e-10)
fl={}
for i,n in enumerate(d['nodes']):
    if n['f']: fl.setdefault(n['f'],[]).append(i)
k=0
for f,ns in fl.items():
    g=lambda x,y:next(i for i in ns if abs(d['nodes'][i]['x']-x)<1e-6 and abs(d['nodes'][i]['y']-y)<1e-6)
    P=[g(0,0),g(37,0),g(0,12.2),g(37,12.2)]
    for i in ns:
        for q in P:
            if q!=i and not (i in P and i>q): m.add_member(f'G{k}',f'N{i}',f'N{q}','r','g'); m.def_releases(f'G{k}',Ryi=True,Rzi=True,Ryj=True,Rzj=True); k+=1
for i,e in enumerate(d['mem']):
    if e['p']:
        n=len(e['p']); dx=e['len']/n
        for j,p in enumerate(e['p']): m.add_member_dist_load(f'M{i}','FY',-p/dx,-p/dx,j*dx,(j+1)*dx,'TT')
    else:
        b,h=[x/1000 for x in d['sec'][e['s']]]; w=b*h*25*1.1*e['len']/2
        for q in (e['a'],e['b']): m.add_node_load(f'N{q}','FY',-w,'TT')
for c,ax in (('X','FX'),('Y','FZ')):
    for f,F in enumerate(d['gio'][c],1):
        ns=[i for i in fl[f] if abs(d['nodes'][i]['x']-37/2)<4 and True]; 
        # dat vao hai nut doi xung quanh tam
        A=next(i for i in fl[f] if abs(d['nodes'][i]['x']-14.8)<1e-6 and abs(d['nodes'][i]['y']-6.1)<1e-6);B=next(i for i in fl[f] if abs(d['nodes'][i]['x']-22.2)<1e-6 and abs(d['nodes'][i]['y']-6.1)<1e-6)
        for q in (A,B): m.add_node_load(f'N{q}',ax,F/2,'G'+c)
for c in ('TT','GX','GY'): m.add_load_combo(c,{c:1})
m.analyze_linear(check_statics=False)
import numpy as np
def cmp(c,key):
    r=[]
    for i,e in enumerate(d['mem']):
        f=np.array(m.members[f'M{i}'].f(c)).ravel(); mine=np.array(e['r'+c])
        a=np.sort([abs(f[4]),abs(f[5])]);b=np.sort([abs(mine[4]),abs(mine[5])]); a2=np.sort([abs(f[10]),abs(f[11])]);b2=np.sort([abs(mine[10]),abs(mine[11])])
        r.append((max(abs(a-b).max(),abs(a2-b2).max()),abs(abs(f[0])-abs(mine[0])),e['tag'],e['f'],a[-1],b[-1]))
    mM=max(max(abs(x) for x in e['r'+c][4:6]+e['r'+c][10:12]) for e in d['mem']); w=max(r); print(c,'M lon nhat',round(mM,2),'sai lech M lon nhat',round(w[0],3),w[2:],'sai lech N cot',round(max(x[1] for x,e in zip(r,d['mem']) if e['t']=='C'),3))
for c in ('TT','GX','GY'): cmp(c,c)
