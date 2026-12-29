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
from shapely.affinity import translate, scale
O=json.load(open('/tmp/t/otro.json'))
G=lambda g,a=-8:rotate(g,a,origin=(12,12))
# D. la tarjeta con el tricolor: el azul de en medio es el de la tarjeta
cu=rb(.6,3.8,23.4,20.6,2.9); ama=box(0,6.7,24,9.9); roj=box(0,11.6,24,13.2); m=cruz(18.5,16.9,2.45,.8)
O['tricolor']=[['p',path(G(cu.difference(ama).difference(roj).difference(m)))],['y',path(G(cu.intersection(ama)))],['r',path(G(cu.intersection(roj)))]]
# E. la tarjeta con sombrero vueltiao
tj=rb(1.2,10.2,22.8,23.4,2.6).difference(cruz(18.2,18.6,2.5,.85)).difference(rb(4,17.8,10.4,19.5,.8))
ala=scale(Point(0,0).buffer(1,32),10.6,2.7); ala=translate(ala.difference(translate(scale(Point(0,0).buffer(1,32),9.4,2.3),0,-2.1)),12,9.3)
copa=Polygon([(7.1,9.6),(7.7,3.4),(9.2,1.5),(11,2.2),(12,2.5),(13,2.2),(14.8,1.5),(16.3,3.4),(16.9,9.6)]).buffer(.35)
som=U([ala,copa]); cinta=U([box(0,7,24,8.9),box(0,4.3,24,5.4)]).intersection(copa)
borde=ala.difference(translate(ala,0,-.95)).difference(copa)
som=rotate(som,-7,origin=(12,9)); neg=rotate(U([cinta,borde]),-7,origin=(12,9))
O['vueltiao']=[['p',path(lim(tj.difference(som.buffer(.75))))],['h',path(som)],['n',path(lim(neg,.3))]]
# F. la guaca: la vasija donde se escondia el tesoro
cuerpo=U([scale(Point(0,0).buffer(1,40),10.4,7.6)]); cuerpo=translate(cuerpo,12,15.2).intersection(box(0,0,24,22.2))
v=U([cuerpo,rb(6.4,6.4,17.6,8.6,1),Polygon([(7.8,8),(16.2,8),(17.6,10.4),(6.4,10.4)])])
zz=LineString([(0,15.2),(2.4,12.6),(4.8,15.2),(7.2,12.6),(9.6,15.2),(12,12.6),(14.4,15.2),(16.8,12.6),(19.2,15.2),(21.6,12.6),(24,15.2)]).buffer(.85,join_style=2)
z=zz.intersection(cuerpo.buffer(-.05))
mons=U([Point(8.9,4.4).buffer(2.3),Point(15.1,4.4).buffer(2.3),Point(12,2.9).buffer(2.4)]).difference(rb(6.4,6.4,17.6,8.6,1).buffer(.5))
O['guaca']=[['p',path(lim(v.difference(zz.buffer(.35))))],['y',path(U([z,mons]))]]
json.dump(O,open('/tmp/t/otro.json','w'))
O=json.load(open('/tmp/t/otro.json'))
cu=rb(.2,3.6,23.8,20.4,2.7); chip=rb(3.4,8.2,9.2,12.9,1.15)
lin=U([LineString([(3,10.55),(5.1,10.55)]),LineString([(7.5,10.55),(9.6,10.55)]),rb(5,9.3,7.6,11.8,.6).boundary]).buffer(.2)
mm=cruz(19,16.2,2.5,.78)
for n,k in (('black','k'),('platino','t')):
    O[n]=[[k,path(G(cu.difference(chip.buffer(.35)).difference(mm.buffer(.02))))],['y' if k=='k' else 'o',path(G(chip.difference(lin)))],['y' if k=='k' else 'n',path(G(mm))]]
json.dump(O,open('/tmp/t/otro.json','w'))
# tres disenos de la misma tarjeta: K de dia (black), T de noche (platino)
O=json.load(open('/tmp/t/otro.json'))
def chipo(x,y,w=5.8,h=4.7):
    c=rb(x,y,x+w,y+h,1.15); cy=y+h/2
    l=U([LineString([(x-.4,cy),(x+w*.29,cy)]),LineString([(x+w*.71,cy),(x+w+.4,cy)]),rb(x+w*.28,y+h*.23,x+w*.72,y+h*.77,.6).boundary]).buffer(.2)
    return c,c.difference(l)
def ondas(cx,cy,rs=(1.5,3,4.5),w=.42,a=42):
    return U([LineString([(cx+r*math.cos(math.radians(t)),cy+r*math.sin(math.radians(t))) for t in range(-a,a+1,6)]).buffer(w) for r in rs])
R=lambda g,a:rotate(g,a,origin=(12,12))
for s,k,ac,mas_ in (('K','k','y','y'),('T','t','o','n')):
    # 1. dos tarjetas: la de atras, dorada, asoma por arriba
    fr=R(rb(.4,7.2,22.4,22,2.6),-6); at=R(rb(3.2,2.2,23.4,16,2.6),7)
    c,ch=chipo(3.4,11.2); m=cruz(18.2,18.1,2.45,.78); c,ch,m=(R(g,-6) for g in (c,ch,m))
    O['dos'+s]=[[ac,path(lim(at.difference(fr.buffer(.7))))],[k,path(fr.difference(c.buffer(.35)).difference(m))],[ac,path(ch)],[mas_,path(m)]]
    # 2. de pie, con chip y ondas de pago sin contacto
    fr=rb(4.4,.2,19.6,23.8,2.7); c,ch=chipo(6.9,3.4,5.4,5.6); on=ondas(12.6,6.2,(1.6,3.1,4.6),.42,38); m=cruz(12,17.2,3.5,1.1)
    c,ch,on,m=(R(g,8) for g in (c,ch,on,m)); fr=R(fr,8)
    O['pie'+s]=[[k,path(fr.difference(c.buffer(.35)).difference(on).difference(m))],[ac,path(ch)],[mas_,path(U([on,m]))]]
    # 3. el + en una moneda dorada, en la esquina, y una curva grabada
    fr=R(rb(.2,2.6,22.6,18.4,2.7),-6); mo=Point(18.3,17.6).buffer(5.6,32); cr=cruz(18.3,17.6,3.3,1.05)
    c,ch=chipo(3.4,5.8); on=ondas(9.2,8.15,(1.6,3,4.4),.4,38); c,ch,on=(R(g,-6) for g in (c,ch,on))
    O['moneda'+s]=[[k,path(lim(fr.difference(mo.buffer(.75)).difference(c.buffer(.35)).difference(on)))],[ac,path(U([ch,on]))],['y',path(mo.difference(cr))],['n',path(cr)]]
json.dump(O,open('/tmp/t/otro.json','w'))
# iconos de "Lo hago despues", de una sola figura
D={}
def arco(x0,x1,y,h,n=40,p=2): return [(x0+(x1-x0)*i/n,y+h*(1-abs(2*i/n-1)**p)) for i in range(n+1)]
postes=U([rb(.6,3,3.4,22.4,1.3),rb(20.6,3,23.4,22.4,1.3)])
tela=Polygon(arco(4.8,19.2,8.2,2.6)+arco(4.8,19.2,8.2,8.6,p=2.6)[::-1]).buffer(.5)
cu=U([LineString([(2,6.2),(5.2,8.4)]).buffer(.62),LineString([(22,6.2),(18.8,8.4)]).buffer(.62)])
fl=U([LineString([(x,14),(x,y)]).buffer(.5) for x,y in ((7.6,17.6),(9.8,19.2),(12,19.7),(14.2,19.2),(16.4,17.6))])
franja=LineString(arco(3.5,20.5,8.5,5.6,p=2.4)).buffer(.5)
D['hamaca']=path(U([postes,cu,U([tela,fl]).difference(franja)]))
taza=U([Polygon([(3.4,9.6),(16.6,9.6),(16,15.5),(13.6,19),(6.4,19),(4,15.5)]).buffer(.9).buffer(-.3)])
asa=Point(17.2,13).buffer(3.6).difference(Point(17.2,13).buffer(1.75)).difference(taza.buffer(-.2))
hu=U([LineString([(cx+.95*math.sin(t/10*math.pi*2),1.2+t*.58) for t in range(0,11)]).buffer(.72) for cx in (7.4,12.6)])
D['tinto']=path(U([taza,asa,hu,rb(1.6,20.6,18.6,22.8,1)]))
vid=U([Polygon([(5.2,4),(18.8,4),(18.4,7.4),(13.3,12),(18.4,16.6),(18.8,20),(5.2,20),(5.6,16.6),(10.7,12),(5.6,7.4)]).buffer(.3)])
vacio=U([Polygon([(7.6,4.6),(16.4,4.6),(16.2,6.9),(7.8,6.9)]),Polygon([(12,13.6),(16.3,17.2),(16.4,18),(14.4,18),(12,15.9),(9.6,18),(7.6,18),(7.7,17.2)])])
D['arena']=path(U([vid.difference(vacio),rb(3.2,.8,20.8,3.9,1.2),rb(3.2,20.1,20.8,23.2,1.2)]))
json.dump(D,open('/tmp/t/desp.json','w'))
# la hamaca, mas grande y sin huecos finos (caja de 34 x 24)
P=U([rb(-4.8,1,-1.8,23,1.4),rb(25.8,1,28.8,23,1.4)])
tl=Polygon(arco(1.5,22.5,7.2,2.2)+arco(1.5,22.5,7.2,12.4,p=2.7)[::-1]).buffer(.7)
cu=U([LineString([(-3,3.4),(2,7.6)]).buffer(.8),LineString([(27,3.4),(22,7.6)]).buffer(.8)])
fr1=LineString(arco(0,24,7,8.3,p=2.6)).buffer(.6).intersection(Polygon(arco(3.2,20.8,0,24,p=8)+[(12,-1)]).buffer(0))
fl=U([LineString([(x,12),(x,y)]).buffer(.75) for x,y in ((5.6,19.4),(8.8,21.8),(12,22.4),(15.2,21.8),(18.4,19.4))])
D['hamaca']=path(U([P,cu,tl.difference(fr1),fl.difference(tl)]))
json.dump(D,open('/tmp/t/desp.json','w'))
# mas alternativas al tinto
L=lambda p,w:LineString(p).buffer(w)
def humo(cx,y0,h,w=.75,a=.95): return L([(cx+a*math.sin(t/10*math.pi*2),y0+t*h/10) for t in range(11)],w)
# pocillo de peltre: jarro recto, borde volteado y pintas
j=U([Polygon([(3.4,9.4),(16.2,9.4),(15.6,22.2),(4,22.2)]).buffer(.7)])
borde=rb(1.7,7.4,17.9,9.9,1.2)
asa=U([rb(13,11.3,22.6,20,3.4)]).difference(rb(13,13.6,20.3,17.7,1.7)).difference(j)
pin=U([Point(x,y).buffer(r) for x,y,r in ((6.6,13.2,.85),(11.4,12.7,.7),(9,16.1,.95),(13,17.2,.8),(6.3,19.2,.75),(11,20.1,.8))])
D['peltre']=path(U([j.difference(borde.buffer(.55)).difference(pin),borde,asa.difference(borde.buffer(.2)),humo(6.9,.8,5.2),humo(12.6,.8,5.2)]))
# termo del tintero con su vasito
t=U([rb(1.6,7.2,11.8,23.2,1.9)]); tapa=rb(3.2,.8,10.2,5.9,1.3)
asa=rb(9.5,9.4,15,18.6,2.4).difference(rb(9.5,11.4,13,16.6,1.2)).difference(t)
v=Polygon([(15.8,16.6),(22.8,16.6),(21.9,22.8),(16.7,22.8)]).buffer(.4)
D['termo']=path(U([t.difference(box(0,10.4,20,11.7)).difference(box(0,18.9,12,20.2)),tapa,asa,v,humo(19.3,10.2,4.6,.7,.8)]))
# pocillo con las manecillas de un reloj
taza=Polygon([(2.2,8),(17,8),(16.6,15.2),(13.9,19.4),(5.3,19.4),(2.6,15.2)]).buffer(.9).buffer(-.2)
asa=Point(17.8,12.4).buffer(4).difference(Point(17.8,12.4).buffer(1.9)).difference(taza.buffer(-.2))
cara=Point(9.6,13.5).buffer(4.5); man=U([L([(9.6,13.7),(9.6,10.9)],.75),L([(9.6,13.7),(11.7,14.9)],.75)])
D['tintoreloj']=path(U([taza.difference(cara).union(man),asa,rb(1.2,21,18,23.2,1),humo(6.6,.6,5),humo(12.4,.6,5)]))
# mecedora, de lado
bal=[(12+13.5*math.sin(math.radians(a)),9.3+13.2*math.cos(math.radians(a))) for a in range(-56,57,4)]
esp=L([(5.6,1.8),(8.6,13.6)],1.35)
D['mecedora']=path(U([L(bal,1),esp,L([(8.6,13.6),(18.6,13.6)],1.5),L([(9.2,14),(7,20.8)],.95),L([(17.8,14),(19,19.8)],.95),L([(7.4,8.6),(17.6,8.6)],1.05),L([(17,8.6),(17,13)],.9)]))
json.dump(D,open('/tmp/t/desp.json','w'))
