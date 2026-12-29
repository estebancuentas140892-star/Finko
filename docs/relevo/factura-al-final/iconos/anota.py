import sys; pass  # necesita: pip install shapely svgpathtools
from shapely.geometry import *; from shapely.ops import unary_union; from shapely import affinity
from svgpathtools import parse_path
import re
def pts(d,n=14):
    out=[]
    for sub in parse_path(d).continuous_subpaths():
        p=[]
        for s in sub:
            k=1 if type(s).__name__=='Line' else n
            for i in range(k): z=s.point(i/k); p.append((z.real,z.imag))
        z=sub[-1].end; p.append((z.real,z.imag)); out.append(p)
    return out
def fill(d): 
    r=Polygon()
    for p in pts(d): r=r.symmetric_difference(Polygon(p).buffer(0))
    return r
def line(d,w=1.15,cap='round',join='round'): return unary_union([LineString(p).buffer(w/2,cap_style=cap,join_style=join) for p in pts(d)])
def R(x,y,w,h,r): return box(x+r,y+r,x+w-r,y+h-r).buffer(r) if r else box(x,y,x+w,y+h)
def C(x,y,r): return Point(x,y).buffer(r,quad_segs=20)
def ring(x,y,r=3.5,w=1.05): return C(x,y,r+w/2)-C(x,y,r-w/2)
def D(x,y,k): return affinity.translate(affinity.scale(line('M1.45-1.15C1.1-1.75.6-2 0-2c-.95 0-1.6.5-1.6 1.1C-1.6.35 1.65-.35 1.65 1 1.65 1.65.95 2.05 0 2.05-.7 2.05-1.3 1.75-1.6 1.15M0-2.9v5.8',1.05),k,k,origin=(0,0)),x,y)
env='M1.5 12.6c0-1.3 1.3-1.9 2.4-1.2L12 16.7l8.1-5.3c1.1-.7 2.4-.1 2.4 1.2v7.2a2.9 2.9 0 0 1-2.9 2.9H4.4a2.9 2.9 0 0 1-2.9-2.9z'
pen='M20.9 9.6l2.1 2.1a1 1 0 0 1 0 1.4l-7.6 7.6-3.6 1 1-3.6 7.6-7.6z'
hoja='M4.4 1.2h13.2a2.6 2.6 0 0 1 2.6 2.6v16.4a2.6 2.6 0 0 1-2.6 2.6H4.4a2.6 2.6 0 0 1-2.6-2.6V3.8a2.6 2.6 0 0 1 2.6-2.6z'
G=lambda g,r: g.buffer(r)
I={}
e=fill(env)
I['recibi']=((R(4.2,1.2,15.6,16,2.2)-ring(12,7.4,3.7)-D(12,7.4,.86)-line('M6.4 6.3h1M6.4 8.5h1M16.6 6.3h1M16.6 8.5h1',1.1))-G(e,1.1))|(e-line('M4.3 20l3.7-3.2M19.7 20 16 16.8',1.1))
p=fill(pen)
I['preste']=((fill(hoja)-ring(15,6.3,3.2)-D(15,6.3,.74)-line('M4.7 4.9h4.6M4.7 7.7h3.4M4.7 11.7h9.4')-line('M4.5 18.3c1.1-2.9 2.3-3.6 2.6-2.7.4 1.1-1.6 3.4-.7 3.7.8.2 1.5-2.3 2.3-2.1.6.2-.1 1.7.6 1.8.5.1.9-.5 1.2-.9',1.05))-G(p,1.05))|(p-line('M19 11.6l2.1 2.1',.95))
I['retire']=((R(1.2,1.4,21.6,11.4,2.8)-line('M5 4.9h6.4',1.3)-C(16,4.9,.85)-C(19,4.9,.85)-line('M3.4 8.5h17.2',1.5))-box(4.1,8.6,19.9,24))|(fill('M5.4 9.4h13.2v11.4a2 2 0 0 1-2 2H7.4a2 2 0 0 1-2-2z')-ring(12,16,3.7)-D(12,16,.86)-line('M7.2 12h.9M15.9 12h.9M7.2 20h.9M15.9 20h.9',1.1))
s=R(.8,.8,13.8,9.2,2.2)|R(9.4,13.6,13.8,9.2,2.2)|fill('M17.1 2.7h.9a3.4 3.4 0 0 1 3.4 3.4v.6h1c.6 0 .8.6.5 1l-2.4 2.7a.8.8 0 0 1-1.2 0l-2.4-2.7c-.3-.4-.1-1 .5-1h1.3v-.6c0-.5-.4-.9-.9-.9h-.7a1.25 1.25 0 0 1 0-2.5z')|fill('M6.9 21h-.9a3.4 3.4 0 0 1-3.4-3.4V17h-1c-.6 0-.8-.6-.5-1l2.4-2.7a.8.8 0 0 1 1.2 0L7.1 16c.3.4.1 1-.5 1H5.3v.6c0 .5.4.9.9.9h.7a1.25 1.25 0 0 1 0 2.5z')
I['transferi']=s-line('M.8 4h13.8',1.5,'flat')-line('M3.6 7.2h3.2')-line('M9.4 16.8h13.8',1.5,'flat')-line('M12.2 20h3.2')-C(11.6,7.2,.8)-C(20.2,20,.8)
# Como se cuenta: de la misma familia.
I['hablar']=(R(7.4,.9,9.2,13.8,4.6)-line('M10.2 5h3.6M10.2 7.6h3.6M10.2 10.2h3.6',1.05))|line('M4.2 10.4v.6a7.8 7.8 0 0 0 15.6 0v-.6',2.1)|line('M12 18.8v2.6',2.1,'flat')|R(7.2,20.6,9.6,2.4,1.2)
tira=fill('M5.6 3.2a1.8 1.8 0 0 1 1.8-1.8h9.2a1.8 1.8 0 0 1 1.8 1.8v17.4l-2.1 1.5-2.15-1.5L12 22.1l-2.15-1.5-2.15 1.5-2.1-1.5z')
esq=line('M1.2 6V3.4a2.2 2.2 0 0 1 2.2-2.2M20.6 1.2a2.2 2.2 0 0 1 2.2 2.2V6M1.2 18v2.6a2.2 2.2 0 0 0 2.2 2.2M20.6 22.8a2.2 2.2 0 0 0 2.2-2.2V18',1.9)
I['documento']=(tira-line('M8.6 5.2h6.8M8.6 8h4.2M8.6 15.6h2.2M13.4 15.6h2M8.6 18.2h6.8',1.15)-line('M5 11.8h14',2.6,'flat'))|line('M2 11.8h20',1.5)|esq
I['mensaje']=fill('M4.2 2.2h15.6a3.2 3.2 0 0 1 3.2 3.2v9a3.2 3.2 0 0 1-3.2 3.2h-7.6l-5 4.6c-.6.5-1.4.1-1.4-.7v-3.9H4.2A3.2 3.2 0 0 1 1 14.4v-9a3.2 3.2 0 0 1 3.2-3.2z')-line('M5.4 6.8h5.6M5.4 10h3.6M5.4 13.2h6.4',1.2)-ring(16.7,9.9,3.4)-D(16.7,9.9,.78)
lap=fill('M17.6 1.7a2.2 2.2 0 0 1 3.1 0l1.6 1.6a2.2 2.2 0 0 1 0 3.1L11.6 17.1l-6 1.4a.7.7 0 0 1-.8-.8l1.4-6z')
I['a-mano']=(lap-line('M15.3 5l3.7 3.7',1.1)-line('M8 13.2l2.9 2.9',.95))|line('M2.2 21.4c2.6-1.7 4.6-1.5 6.6-.5s4.2 1.200 6.200.1 4.100-1.100 6.600.1',2)
def f(v): 
    t=f'{v:.2f}'.rstrip('0').rstrip('.'); t=re.sub(r'^(-?)0\.',r'\1.',t); return '0' if t in('-0','') else t
def path(g):
    g=g.simplify(.018); o=''
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        for r in [q.exterior,*q.interiors]:
            c=[(round(x,2),round(y,2)) for x,y in r.coords[:-1]]
            o+='M'+f(c[0][0])+' '+f(c[0][1]); a=c[0]
            for b in c[1:]:
                x,y=f(b[0]-a[0]),f(b[1]-a[1]); o+='l'+x+('' if y[0]=='-' else ' ')+y; a=b
            o+='z'
    return o
import os
for n,g in I.items():
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{path(g)}"/></svg>\n'
    open(f'../../../../assets/svg/iconos/secciones/anota-{n}.svg','w').write(s); print(n,len(s),[round(v,1) for v in g.bounds])
