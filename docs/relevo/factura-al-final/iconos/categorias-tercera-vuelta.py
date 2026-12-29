# Uso: python3 categorias-tercera-vuelta.py categorias-colombianas.py categorias-de-aqui.py categorias.py salida.json (junto a anota.py). Arma las opciones 10, 11 y 12
import sys
_a=sys.argv[:]
sys.argv=[_a[0],_a[2],_a[3],'/dev/null']
exec(open(_a[1]).read().split("json.dump({'G'")[0])
X={};Y={};Z={}
# moto tipo scooter deportivo, sin marca
def scoot():
    c=fill('M.5 8.900C1.800 7.700 3.600 7.400 5.600 7.600c1.300.1 2.200.5 2.900 1.400.6.8 1.300 1.100 2.300 1.100h2.300c.9 0 1.300.5 1.400 1.300l.2 1.700c.1.700.5 1 1.100 1 .5 0 .8-.3.800-.8l-.4-5.500L18.300 6.300c2.400 1.200 4 3.100 4.900 5.700l-2.900.8c-3.300.4-5.400 2.700-5.900 6.700H9.900C9.600 16 7.500 13.700 4.600 13.300 2.700 12.700 1.200 11.200.5 8.900z')
    c=c-line('M3 11.200c2.500.9 5.500 1.300 9.800 1.200',1.200)-line('M18.500 9.500l2.200 1',1.250)
    r=lambda x:(C(x,18.700,4.200)-C(x,18.7,1.900))
    c=c-C(4.900,18.7,5.300)-C(19.1,18.7,5.300)
    par=soft(P((16.700,1),(18,1.300),(20.300,6),(18.300,5.200),(16.400,5.200)),.2)
    man=line('M13 5.300l3.200 1.700',1.900)
    return c|r(4.9)|r(19.1)|man|par
X['Moto']=scoot()
def sfr():
    par=soft(P((8.700,.8),(15.3,.8),(17,6.200),(12,7.300),(7,6.200)),.6)
    car=fill('M6 7.600L12 9l6-1.400c1.300 1.900 1.700 4 1.200 6.300L15.500 18h-7l-3.700-4.100C4.300 11.600 4.700 9.500 6 7.600z')
    car=car-line('M6.900 11l3.200 2.100M17.100 11l-3.200 2.100',1.600)
    man=line('M1.300 7.900L5 9.500M22.700 7.900L19 9.500',2)|E(2.300,4,1.900,1.400,-15)|E(21.700,4,1.900,1.4,15)|line('M2.500 4.500l1 4M21.500 4.500l-1 4',1.200)
    return par|car|man|(R(9.700,15.500,4.600,8.100,2.200)-R(9.7,15.5,4.6,8.1,2.2).intersection(car.buffer(1.1)))|car
Y['Moto']=sfr()
s1=scoot(); caj=R(.4,.700,7.400,5.500,1.500)-line('M0 2.900h9',1.100)
Z['Moto']=s1|caj
# chiva con la carga separada del techo
def chiva2(cap):
    return T(SC(chiva([(3.1,3.7),(8.200,3.7),(13.300,3.3)],18,R(5,5.6,3,1,.2)),1,.94,origin=(12,23.2)),0,0)|cap
tope=box(0,0,24,5.250)
X['Bus']=chiva2(R(1.100,.7,5.900,4.300,2)|C(10.700,2.900,2.350)|R(14.300,1,4.700,4,1))
Y['Bus']=chiva2(R(1.200,.500,17.600,4.500,2.100)-line('M6.600 0v6M13.100 0v6',1.400))
plt=fill('M8.300.500c1 2.300 3.300 3.200 7.300 2.700 1.600-.2 3-.7 4.200-1.500.3 1.900-1.700 3.300-5 3.400C10.700 5.200 7.900 3.800 7 1.200 6.900.500 8 .100 8.300.500z')
Z['Bus']=chiva2(R(.9,.7,5,4.300,2)|plt)
# empanada: media luna lisa y gordita, borde sellado
def lisa(n=11,festo=1.150,rx=11,ry=12.300):
    cx,cy=12,17
    g=soft(fill(f'M{cx-rx} {cy}C{cx-rx+.300} {cy-7.400} {cx-6.300} {cy-ry} {cx} {cy-ry}S{cx+rx-.300} {cy-7.400} {cx+rx} {cy}c0 1.500-1 2.300-2.400 2.600-5.500 1.300-11.700 1.300-17.200 0-1.400-.300-2.400-1.100-2.400-2.600z'),.3)
    if festo:
        L=LineString(list(g.exterior.coords)); pts=[p for p in g.exterior.coords if p[1]<cy-.300]
        l2=LineString(pts) if pts[0][0]<pts[-1][0] or True else L
        for i in range(n): 
            q=l2.interpolate((i+.5)/n,normalized=True); g=g|C(q.x,q.y,festo)
    return g
def arco(g,ins,an,lo=.10,hi=.90):
    h=g.buffer(-ins); return ((h-h.buffer(-an))&box(0,0,24,15.300))
b0=lisa(); 
X['Antojos']=T(RO(b0-arco(lisa(festo=0),2.300,1.300),-14,origin=O),0,.1)
m=C(19.600,7.300,3.500)|C(23,11.500,3.300)|C(16.400,4,2.600)|C(21.5,3.500,3.500)
l0=lisa(festo=0)
Y['Antojos']=T(RO(((l0-arco(l0,2.300,1.300))-m)|C(17.700,8.300,0)|(C(19.300,10.200,1.350)|C(16.900,7.400,1.200)),-10,origin=O),0,.2)
Y['Antojos']=T(RO(((l0-arco(l0,2.300,1.3))-m),-10,origin=O),0,.2)
va=line('M7.500 5.600c-1.300-1.500 1.300-2.700 0-4.900M12 5c-1.300-1.500 1.300-2.700 0-4.900M16.500 5.600c-1.300-1.500 1.300-2.700 0-4.900',1.700)
l1=T(SC(l0-arco(l0,2.300,1.4),1,.88,origin=(12,20)),0,2.600)
Z['Antojos']=va|l1

def scoot2():
    c=fill('M.4 9.200C1.500 7.500 3.300 6.900 5.200 7c1.500.1 2.500.700 3.200 1.900.4.6.9.8 1.700.8h1.500c.9 0 1.300.5 1.300 1.300 0 1.300.200 2.300.6 3.200.2.500.6.7 1.100.7h.9c.7 0 1.100-.4 1.200-1.100l.9-7.200c.1-.9 1-1.200 1.700-.7 1.900 1.300 3.300 2.900 4.200 5.100.3.800-.1 1.400-.9 1.500-3.300.5-5.500 2.700-5.800 6.300-.1.600-.4.9-1 .9H9.900c-.6 0-.9-.3-1-.9-.4-2.900-2.200-4.700-5-5C2 13.400.8 11.700.4 9.200z')
    c=c-line('M2.700 10.900c2.500.900 4.700 1.200 8.300 1.200',1.200)-line('M19 8.200l1.700 1.500',1.400)
    r=lambda x:(C(x,19.600,3.900)-C(x,19.600,1.600))
    c=c-C(4.500,19.6,5)-C(19.700,19.6,5)
    par=soft(P((16.900,.6),(18.200,.9),(20.300,5.300),(18.600,4.400),(16.900,4.400)),.2)
    return c|r(4.5)|r(19.700)|line('M13.200 4.900l3.600 1.500',2)|par
s2=scoot2(); X['Moto']=s2; Z['Moto']=s2|(R(.4,.3,7,5.300,1.500)-line('M0 2.500h9',1.100))
def trenza(n=7,seg=None):
    cx,cy=12,17.400
    cu=soft(fill('M4 17.300C4.200 12 7.400 8.500 12 8.500s7.800 3.500 8 8.800c0 1.200-.7 1.800-1.700 2-4.100.7-8.500.7-12.600 0-1-.2-1.700-.8-1.700-2z'),.3)
    g=cu
    for i in range(n):
        if seg and i not in seg: continue
        t=math.pi*(i+.5)/n*1.080-.04*math.pi
        x,y=cx+9.900*math.cos(t),cy-.2-10.900*math.sin(t)
        ang=-math.degrees(math.atan2(10.9*math.cos(t),-9.9*math.sin(t)))
        w=(math.pi*10.400*1.08/n-1.150)/2
        g=g|RO(SC(C(x,y,1),w+.25,1.550),ang+16+0,origin=(x,y))
    return g
X['Antojos']=T(RO(trenza(),-12,origin=O),0,.300)
tm=trenza(7,(3,4,5,6)); Y['Antojos']=T(RO(tm-(C(18.700,8.600,3)|C(21.800,12.600,2.800)|C(15.400,6.200,2)),-8,origin=O),0,.3)
Z['Antojos']=va|T(SC(trenza(),.96,.84,origin=(12,20)),0,3)

def tened(n=9,r=.82,ins=2.150,desde=0,hasta=99,l=1.3):
    g=lisa(festo=0,rx=11,ry=12.600)
    h=g.buffer(-ins); pts=[p for p in h.exterior.coords if p[1]<16.600]
    k=pts.index(min(pts,key=lambda p:(p[0]))) 
    pts=sorted(pts,key=lambda p: math.atan2(17-p[1],p[0]-12)); L=LineString(pts)
    for i in range(n):
        if desde<=i<hasta:
            q=L.interpolate((i+.5)/n,normalized=True); dx,dy=q.x-12,q.y-19; m=math.hypot(dx,dy)
            g=g-line(f'M{q.x} {q.y}L{q.x-dx/m*l} {q.y-dy/m*l}',2*r)
    return g
e10=tened(8); X['Antojos']=T(RO(SC(e10,1,.97,origin=O),-12,origin=O),0,0)
mm=C(20.200,8.200,3.300)|C(23.200,12.300,3)|C(16.700,4.400,2.700)|C(22,3.500,4)
mig=C(19.900,4.700,1.150)|C(22.400,8.100,.95)
Y['Antojos']=T(RO(tened(8,desde=4)-mm,-6,origin=O),0,.3)|mig
aj=fill('M12.300 17.200h11.200c0 3.800-2.100 6.300-5.600 6.300s-5.600-2.500-5.600-6.300z')|R(11.700,15.700,12.200,2.300,1.100)|line('M18.500 15.500L21.700 10.200',1.900)
Z['Antojos']=(T(RO(esc(e10,.86),-12,origin=O),-1.600,-3.300)-aj.buffer(1.250))|aj
json.dump({'J':{k:path(g) for k,g in X.items()},'K':{k:path(g) for k,g in Y.items()},'L':{k:path(g) for k,g in Z.items()}},open(_a[4],'w'))
