# Tres ideas para el icono de Efectivo. Uso: PYTHONPATH=<shapely> python3 efectivo.py salida.json (junto a anota.py)
import json, sys
exec(open('anota.py').read().split('import os')[0])
O=(12,12); T=affinity.translate; RO=lambda g,a,o=O: affinity.rotate(g,a,origin=o)
SC=lambda g,k,j=None,o=O: affinity.scale(g,k,j or k,origin=o)
soft=lambda g,r: g.buffer(-r).buffer(2*r).buffer(-r)
P=lambda *p: Polygon(p)
peso=lambda x,y,k,w=1.05: T(SC(line('M1.45-1.15C1.1-1.75.6-2 0-2c-.95 0-1.6.5-1.6 1.1C-1.6.35 1.65-.35 1.65 1 1.65 1.65.95 2.05 0 2.05-.7 2.05-1.3 1.75-1.6 1.15M0-2.9v5.8',w),k,o=(0,0)),x,y)
S={}
# 1. fajo con su caucho: tres billetes, uno encima de otro, y el caucho que los aprieta por el centro
def fajo():
    top=R(1.2,3.2,21.6,11.4,2)
    capas=[(T(top,0,d)-T(top,0,d-3+.95)) for d in (3,6)]
    frente=top-C(5,8.9,1.35)-C(19,8.9,1.35)-line('M4 5.9h1.6M18.400 5.900h1.600M4 11.900h1.600M18.400 11.900h1.600',.95)
    g=unary_union([frente,*capas])
    g=g-box(7.400,0,16.600,24)
    banda=R(8.5,1.900,7,20,1.300)-peso(12,11.900,1.150,1.050)
    return g|banda
S['fajo']=fajo()
# 2. monedero de broche
def monedero():
    cuerpo=fill('M4.700 10.400h14.600c2.500 2.700 3.900 5 3.900 7.300 0 3.700-3.100 5.600-7.400 5.600H8.200C3.900 23.300.8 21.400.8 17.700c0-2.300 1.400-4.600 3.900-7.300z')
    aro=soft(line('M4.300 8.900C4.600 5.600 7.700 4.300 12 4.300s7.400 1.300 7.700 4.600',2.100,'round'),.05)|R(3.200,7.400,17.6,2.100,1)
    bro=C(10.100,2.500,1.750)|C(13.900,2.500,1.750)
    return (cuerpo-peso(12,16.900,1.500,1.050))|((aro)-bro.buffer(.7))|bro
S['monedero']=monedero()
# 3. una moneda grande y dos acostadas, delante de un billete
def monedas():
    b=R(.8,1.200,21.4,12.6,2)-C(7.400,7.500,2.500)-C(3.400,4,.85)-C(3.400,11,.85)-C(19.600,4,.85)
    m=C(16.300,16.200,7)-(C(16.300,16.200,5.900)-C(16.300,16.200,5.000))-peso(16.300,16.200,1.150,1.050)
    p=R(.8,20.200,8.600,3,1.450)|R(1.500,16.300,8,3,1.450)
    return (b-m.buffer(.9)-C(16.300,16.200,7.9)-p.buffer(.9))|m|(p-C(16.300,16.200,7.900))
S['monedas']=monedas()
# SEGUNDA VUELTA
def billete(w=20,h=11.5,r=1.700,k=1.0):
    b=R(-w/2,-h/2,w,h,r)-ring(0,0,3.300,1.100)-peso(0,0,.78)-C(-w/2+2.700,0,.95)-C(w/2-2.700,0,.95)
    return b
# 4. bolsillo de jean con los billetes asomados
def bolsillo():
    bo=soft(P((2.200,10.200),(21.8,10.2),(21.8,18.600),(12,23.600),(2.200,18.600)),.8)
    cos=line('M4.300 14.600h15.400',.95,'flat')|line('M4.300 14.600v2.900l7.700 3.900 7.700-3.900v-2.900',.95,'flat')
    bo=bo-line('M2 13.400h20',1.0,'flat')-line('M6 16.300l6 3.300 6-3.300',1.050)
    b1=RO(R(4.200,2.600,9.400,14,1.300)-C(8.900,6.800,1.500),-13,(8.900,12)); b2=RO(R(10,1.400,9.4,15,1.300)-peso(14.700,5.500,.95,1.150),9,(14.700,12))
    f=b2|(b1-b2.buffer(.85).convex_hull)
    return (f-bo.convex_hull.buffer(.9)-box(0,9.300,24,24))|bo
S['bolsillo']=bolsillo()
# 5. tres billetes en abanico
def abanico():
    una=lambda a: RO(R(7.500,1.500,9,18,1.400),a,(12,24.500))
    hue=lambda a: RO(peso(12,8.300,1.250,1.100),a,(12,24.500))
    c=una(0)-hue(0); l=una(-24)-RO(C(12,5.900,1.500),-24,(12,24.500)); r=una(24)-RO(C(12,5.900,1.500),24,(12,24.500))
    l=l-box(6.600,0,24,24); r=r-box(0,0,17.400,24)
    g=T(SC(unary_union([c,l,r]),.9,.98,(12,12)),0,.4)
    return g
S['abanico']=abanico()
# 6. el billete con el sombrero vueltiao puesto
def vueltiao():
    copa=fill('M7.300 8.200c.1-3.900 1-7 2.700-7 .9 0 1.200.7 2 .7s1.100-.7 2-.7c1.700 0 2.600 3.100 2.700 7z')
    ala=fill('M.8 5.900c1 1.500 3.300 2.300 6.300 2.600h9.800c3-.3 5.300-1.100 6.300-2.600.4 3.500-4.800 6.200-11.200 6.200S.4 9.400.8 5.900z')
    so=copa|ala
    so=so-line('M7 7.300h10',.95,'flat')-line('M8 4.700h8',.9,'flat')
    so=so-line('M3.500 8.900c2.400 1.400 5.200 1.900 8.500 1.900s6.100-.5 8.500-1.900',.8)
    b=R(2.200,5,19.600,18.200,2)-peso(12,18,1.120,1.100)-C(5.400,17.700,1.050)-C(18.600,17.700,1.050)
    return (b-(copa|ala).buffer(.9)-box(0,0,24,9))|so
S['vueltiao']=vueltiao()
json.dump({k:path(g) for k,g in S.items()},open(sys.argv[1],'w'))
print({k:(len(path(g)),[round(v,1) for v in g.bounds]) for k,g in S.items()})
