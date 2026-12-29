import json
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union as U
def path(g):
    out=''
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        for r in [p.exterior,*p.interiors]: out+='M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in list(r.coords)[:-1])+'z'
    return out
red=lambda g,r:g.buffer(-r).buffer(2*r).buffer(-r)
def lim(g,m=2.2): return U([p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.area>m])
def rb(x0,y0,x1,y1,r): return box(x0+r,y0+r,x1-r,y1-r).buffer(r)
techo=Polygon([(11,2.6),(20.4,8.1),(1.6,8.1)]).buffer(.9)
piezas=[techo,rb(3.2,10.1,6.6,17.2,.5),rb(9.3,10.1,12.7,17.2,.5),rb(15.4,10.1,18.8,17.2,.5),rb(.9,18.3,21.1,21.8,1)]
mon=Point(11,6.1).buffer(1.5)
b=U(piezas).difference(Point(11,6.1).buffer(1.95))
def cruz(cx,cy,r,w): return U([rb(cx-r,cy-w,cx+r,cy+w,w*.55),rb(cx-w,cy-r,cx+w,cy+r,w*.55)])
mas=cruz(18.6,18,4.6,1.55)
b=b.difference(mas.buffer(1.0))
json.dump({'banco':[['p',path(b)],['o',path(mon)],['v',path(mas)]],'mas':[['p',path(cruz(12,12,9.6,3))]]},open('/tmp/t/otro.json','w'))
O=json.load(open('/tmp/t/otro.json'))
esq=cruz(18.9,18.3,4.5,1.6); hueco=esq.buffer(.95)
# 1. las columnas son monedas apiladas
techo2=Polygon([(11.4,1.6),(21.6,7.0),(1.2,7.0)]).buffer(.9)
gordo=Point(11.4,5.2).buffer(1.55)
base=rb(.6,19.2,22.2,22.6,1.1)
oro=[]
for i,cx in enumerate((4.4,11.4,18.4)):
    for k in range(3):
        y=9.2+k*3.25; dx=(.4,-.35,.3)[(k+i)%3]
        oro.append(rb(cx-2.7+dx,y,cx+2.7+dx,y+2.65,1.1))
oro=lim(U(oro).difference(hueco),5)
O['monedas']=[['p',path(lim(U([techo2,base]).difference(gordo.buffer(.45)).difference(hueco)))],['o',path(U([gordo,oro]))],['v',path(esq)]]
# 2. la sucursal del barrio: aviso con moneda, toldo de ondas y puerta de vidrio
toldo=[]
for k in range(4):
    x=1.4+k*5.05
    toldo.append(U([Polygon([(x+.9 if k==0 else x+.2,6.3),(x+4.65 if k<3 else x+3.9,6.3),(x+4.75,10.2),(x,10.2)]),Point(x+2.375,10.1).buffer(2.375).intersection(box(0,10.1,24,14))]))
aviso=rb(5.4,.9,17.2,5.4,1.3); mon2=Point(11.3,3.15).buffer(1.5)
muro=box(2.6,13.4,20,22.4).difference(U([rb(5,15.6,10.4,24,.9)]))
O['sucursal']=[['p',path(U([aviso.difference(mon2.buffer(.5)),*toldo[0::2],muro]).difference(hueco))],['o',path(U([mon2]))],['o',path(U(toldo[1::2]).difference(hueco))],['v',path(esq)]]
# 3. la caja fuerte: su manija es el +
caja=rb(1.6,2,22.4,20.4,3.2); patas=U([rb(4,19.6,8.2,22.8,.8),rb(15.8,19.6,20,22.8,.8)])
puerta=rb(4.2,4.5,19.8,17.9,2); aro=puerta.difference(puerta.buffer(-.65))
rueda=U([cruz(12,11.2,5.1,.95),Point(12,11.2).buffer(2.3),*[Point(12+dx,11.2+dy).buffer(1.35) for dx,dy in ((4.1,0),(-4.1,0),(0,4.1),(0,-4.1))]])
bis=U([rb(2.3,6.6,3.6,9,.4),rb(2.3,13.4,3.6,15.8,.4)])
O['caja']=[['p',path(U([caja,patas]).difference(aro).difference(rueda.buffer(.6)).difference(bis))],['o',path(rueda)]]
json.dump(O,open('/tmp/t/otro.json','w'))
import math
from shapely.geometry import LineString
from shapely.affinity import rotate
O=json.load(open('/tmp/t/otro.json'))
def pesos(cx,cy,r,w):
    # la S del signo, con dos arcos, y su barra
    a=[(cx+r*math.cos(math.radians(t)),cy-r+r*math.sin(math.radians(t))) for t in range(-25,-271,-8)]
    b=[(cx+r*math.cos(math.radians(t)),cy+r+r*math.sin(math.radians(t))) for t in range(-90,156,8)]
    return U([LineString(a+b).buffer(w),LineString([(cx,cy-2*r-w*1.5),(cx,cy+2*r+w*1.5)]).buffer(w*.8)])
# A. el banco, simple
O['simple']=[['p',path(U([Polygon([(12,2.2),(21.6,7.4),(2.4,7.4)]).buffer(1.3),*[rb(c-1.95,10.1,c+1.95,17.5,.6) for c in (5.1,12,18.9)],rb(1.1,18.9,22.9,22.6,1.3)]))]]
# B. el pin con el signo pesos
c=Point(12,9.9).buffer(9.9,32); punta=U([c,Polygon([(4.2,16),(19.8,16),(13,23.9),(11,23.9)])]).buffer(.4).buffer(-.4)
O['pin']=[['p',path(U([punta.buffer(1.2).buffer(-1.2)]).difference(pesos(12,9.9,2.45,.92)))]]
# C. la tarjeta con +
t=rb(.8,4.2,23.2,20.2,2.8).difference(box(0,7.6,24,10.3)).difference(cruz(17.8,15.3,2.9,.85)).difference(rb(3.6,14.4,9.6,16.2,.8))
O['tarjeta']=[['p',path(rotate(t,-8,origin=(12,12)))]]
json.dump(O,open('/tmp/t/otro.json','w'))
