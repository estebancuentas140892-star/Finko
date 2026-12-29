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
json.dump({k:path(g) for k,g in S.items()},open(sys.argv[1],'w'))
print({k:(len(path(g)),[round(v,1) for v in g.bounds]) for k,g in S.items()})
