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
json.dump(S,open(sys.argv[1],'w')); print({k:sum(len(x[1]) for x in w) for k,w in S.items()})
