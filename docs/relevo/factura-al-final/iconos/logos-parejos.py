# 7.6: los cinco logos con el mismo peso, y Efectivo sin billetes. Uso: python3 logos-parejos.py salida.json (junto a anota.py)
# Cada icono es una lista de capas [cual metal, trazo]. 'p': el de su marca; 'o': oro viejo.
import json, math, re, sys
exec(open('anota.py').read().split('import os')[0])
O=(12,12); T=affinity.translate; RO=lambda g,a,o=O: affinity.rotate(g,a,origin=o)
SC=lambda g,k,j=None,o=O: affinity.scale(g,k,j or k,origin=o)
soft=lambda g,r: g.buffer(-r).buffer(2*r).buffer(-r)
P=lambda *p: Polygon(p)
peso=lambda x,y,k,w=1.05: T(SC(line('M1.45-1.15C1.1-1.75.6-2 0-2c-.95 0-1.6.5-1.6 1.1C-1.6.35 1.65-.35 1.65 1 1.65 1.65.95 2.05 0 2.05-.7 2.05-1.3 1.75-1.6 1.15M0-2.9v5.8',w),k,o=(0,0)),x,y)
partes=lambda g: list(g.geoms) if hasattr(g,'geoms') else [g]
S={}
# --- las dos casitas, llenas ---
t=open('../../../../index.html').read()
def trazos(i):
    sim=re.search(r'<symbol[^>]*id="'+i+'".*?</symbol>',t,re.S).group(0)
    return [fill(d) for d in re.findall(r' d="([^"]+)"',sim)]
def casa(ps,r=.6): return unary_union([Polygon(q.exterior) for q in partes(unary_union(ps).buffer(r).buffer(-r))])
v=casa(trazos('b-davivienda'),.05)   # el borde original, sin redondearlo: asi se le ven el techo y la chimenea
S['Davivienda']=[['p',path(v)]]
ps=trazos('b-daviplata'); c=casa(ps,.05)
# el contorno de Daviplata es abierto: se llena con la misma casita de Davivienda, llevada a su medida
vb,cb=casa(trazos('b-davivienda')).bounds,ps[0].bounds
c=c|T(affinity.scale(casa(trazos('b-davivienda')),(cb[2]-cb[0])/(vb[2]-vb[0]),(cb[3]-cb[1])/(vb[3]-vb[1]),origin=(vb[0],vb[1])),cb[0]-vb[0],cb[1]-vb[1])
letras=[q for p in ps for q in partes(p) if q.area<9 and q.bounds[1]>8]
if '-v' in sys.argv: print([(round(q.area,2),[round(x,1) for x in q.bounds]) for p in ps for q in partes(p)])
L=unary_union(letras); c=soft((c|L.buffer(.8)).buffer(.25).buffer(-.2),.08)
S['Daviplata']=[['p',path(c-L.buffer(.16))]]
# --- Efectivo ---
def frailejon():
    x,y=12,10.900
    hoja=lambda a,l,w: RO(fill(f'M{x} {y}C{x-w} {y-l*.35} {x-w} {y-l*.75} {x} {y-l} {x+w} {y-l*.75} {x+w} {y-l*.35} {x} {y}z'),a,(x,y))
    r=unary_union([hoja(a,l,1.150) for a,l in ((0,6.700),(25,6.500),(-25,6.500),(50,6.500),(-50,6.500),(75,6.400),(-75,6.400),(101,6),(-101,6))])|C(x,y,1.500)
    # la ruana de hojas secas que abriga el tronco
    ruana=soft(P((10,11.500),(14,11.500),(15,17.400),(14.200,16.900),(13.500,18.700),(12.700,17.500),(12,19),(11.300,17.500),(10.500,18.700),(9.800,16.900),(9,17.400)),.12)
    return r|ruana
mon=C(12,12,11.300); rayas=unary_union([RO(R(11.650,.2,.7,1.150,0),a) for a in range(0,360,15)])
S['frailejon']=[['o',path((mon-C(12,12,8.900))-rayas)],['p',path(C(12,12,8.350)-frailejon().buffer(.04))]]
def mochila():
    # tejida, de boca ancha y cargadera larga caida a un lado; las monedas, al pie
    cu=fill('M1.600 9.600h14.600c.9 4 1.500 8.300.7 11.300-.4 1.500-1.500 2.300-3 2.300H3.900c-1.500 0-2.600-.8-3-2.300-.8-3-.2-7.300.7-11.300z')
    rombo=lambda x,y,r,h: P((x,y-h),(x+r,y),(x,y+h),(x-r,y))
    te=unary_union([rombo(x,16.300,1.900,2.700)-rombo(x,16.300,.75,1.050) for x in (4.300,8.900,13.500)])
    cu=cu-te-line('M0 12h18M0 20.700h18',.85,'flat')
    boca=R(.8,7.300,16.2,2.700,1.350)
    cu=(cu-boca.buffer(.5))|boca
    asa=line('M3 8.300C3.300.6 8.600.1 12.300 3.300S20.600 7.200 20.300 14.200',1.900)
    m=C(18.600,18.600,4.900); mo=m-(C(18.600,18.600,4.050)-C(18.600,18.600,3.450))-peso(18.600,18.600,.92,1.150)
    return [['p',path((asa|cu)-m.buffer(.7))],['o',path(mo)]]
S['mochila']=mochila()
def montones():
    def pila(x,w,n,base=23.200,h=2.900,g=.6): return unary_union([R(x+(.35 if i%2 else 0),base-h-i*(h+g),w,h,1.250) for i in range(n)])
    f=C(8.300,15.700,7.400); cara=(f-(C(8.300,15.700,6.100)-C(8.300,15.700,5.250)))-peso(8.300,15.700,1.330,1.050)
    der=pila(13.2,9.6,6); 
    return [['o',path(der-f.buffer(.8))],['p',path(cara)]] , [['o',path((der-f.buffer(.8))|cara)]]
a,b=montones(); S['montones']=b
# --- Efectivo, tercera vuelta: donde se guarda la plata. 'c' cuero, 'b' barro
E=lambda x,y,a,b: affinity.scale(Point(x,y).buffer(1,quad_segs=24),a,b,origin=(x,y))
def billetera():
    # doblada, con su costura y la lengueta del broche; apenas se asoma un billete
    cu=R(.7,4.900,21.600,17.600,3.200)
    len_=soft(P((14.400,10.200),(23.700,10.200),(23.700,17.200),(14.400,17.200),(12.600,15.500),(12.600,11.900)),.9)
    cost=line('M3.500 8.100h16M3.500 19.300h16',.95)-unary_union([box(x,0,x+.95,24) for x in (5.600,8.700,11.800,14.900,18)])
    bi=R(3.600,1.700,15.600,6,1.100)
    return [['p',path(bi-cu.buffer(.65))],['c',path((cu-len_.buffer(.75)-cost)|(len_-C(16.500,13.700,1.900)))],['o',path(C(16.500,13.700,1.500))]]
S['billetera']=billetera()
def canguro():
    # la rinonera de los vendedores: correa a los lados, cierre y bolsillo
    cu=fill('M5.200 5.300h13.600c2.200 0 3.300 1.500 3.200 3.500-.3 6.900-1.700 11.700-6 11.700H8C3.700 20.500 2.300 15.700 2 8.800 1.900 6.800 3 5.300 5.200 5.300z')
    correa=fill('M0 5.200l3.500.6-1 5.600-2.500-1.200zM24 5.200l-3.500.6 1 5.600 2.500-1.200z')
    cu=cu|(correa-cu.buffer(.55))
    cie=line('M5.600 9h12.800',2.300)
    bol=line('M6.400 20.500v-5.200a1.500 1.500 0 0 1 1.500-1.500h8.200a1.500 1.500 0 0 1 1.500 1.500v5.200',.95,'flat')
    return [['p',path(cu-cie-bol-C(12,17.100,1.650))],['o',path(line('M5.600 9h12.800',1)|R(14.900,8.300,1.900,3.600,.8)|C(12,17.100,1.100))]]
S['canguro']=canguro()
def tarro():
    # la lata redonda de galletas, con su tapa
    cu=fill('M2.200 9.500h19.6v9c0 2.500-4.400 4.300-9.800 4.300s-9.800-1.800-9.800-4.300z')
    tapa=E(12,5.600,11.100,4.300)|fill('M.9 5.600h22.200v2.600c0 .8-.6 1.300-1.300 1.300 0 0-3.600 2.100-9.800 2.100S2.200 9.500 2.200 9.500C1.500 9.500.9 9 .9 8.200z')
    aro=E(12,5.300,8.300,2.700)-E(12,5.300,7.400,1.950)
    ga=C(12,17.100,3.900)-C(10.600,15.900,.72)-C(13.300,15.800,.72)-C(12,17.700,.72)-C(14.200,18.200,.6)-C(9.900,18.500,.6)
    return [['p',path(cu-tapa.buffer(.65)-C(12,17.100,4.550))],['o',path((tapa-aro)|ga)]]
E=lambda x,y,a,b: affinity.scale(Point(x,y).buffer(1,quad_segs=24),a,b,origin=(x,y))
S['tarro']=tarro()
def marrano():
    cu=E(11.100,14,8.900,6.700)|E(18.200,13.100,4.200,4.100)|R(20.200,11.600,3.500,4.400,1.300)
    pa=R(4.700,17.500,3.700,5.700,1.100)|R(13.200,17.500,3.700,5.700,1.100)
    ore=soft(P((14.400,10.300),(15.300,5.700),(19.300,9.500)),.45)
    cola=line('M2.900 12.300C.9 12.500.3 10.500 1.600 9.900c1.200-.5 1.900 1 .9 1.600',1.150)
    cu=(cu|pa|cola)-ore.buffer(.55)|ore
    cu=cu-C(18.700,12.200,.85)-R(7.300,8.150,6,1.050,.5)-line('M22 13.100v1.300',.8)
    m=C(10.300,4.200,3.700)-box(0,6.800,24,24)
    return [['b',path(cu)],['o',path(m-peso(10.300,4,.72,1.200))]]
S['marrano']=marrano()
json.dump(S,open(sys.argv[1],'w')); print({k:sum(len(x[1]) for x in w) for k,w in S.items()})
