import json
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union as U
def path(g):
    out=''
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        for r in [p.exterior,*p.interiors]: out+='M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in list(r.coords)[:-1])+'z'
    return out
red=lambda g,r:g.buffer(-r).buffer(2*r).buffer(-r)
def rb(x0,y0,x1,y1,r): return box(x0+r,y0+r,x1-r,y1-r).buffer(r)
techo=Polygon([(11,2.6),(20.4,8.1),(1.6,8.1)]).buffer(.9)
piezas=[techo,rb(3.2,10.1,6.6,17.2,.5),rb(9.3,10.1,12.7,17.2,.5),rb(15.4,10.1,18.8,17.2,.5),rb(.9,18.3,21.1,21.8,1)]
mon=Point(11,6.1).buffer(1.5)
b=U(piezas).difference(Point(11,6.1).buffer(1.95))
def cruz(cx,cy,r,w): return U([rb(cx-r,cy-w,cx+r,cy+w,w*.55),rb(cx-w,cy-r,cx+w,cy+r,w*.55)])
mas=cruz(18.6,18,4.6,1.55)
b=b.difference(mas.buffer(1.0))
json.dump({'banco':[['p',path(b)],['o',path(mon)],['v',path(mas)]],'mas':[['p',path(cruz(12,12,9.6,3))]]},open('/tmp/t/otro.json','w'))
