# Uso: python3 categorias-empanada.py categorias-tercera-vuelta.py categorias-colombianas.py categorias-de-aqui.py categorias.py salida.json. Arma Antojos 13, 14 y 15
import sys
_b=sys.argv[:]
sys.argv=[_b[0]]+_b[2:5]+['/dev/null']
exec(open(_b[1]).read().split("json.dump({'J'")[0])
# media luna con ondas grandes hasta las esquinas y la barriga marcada
def onda(n=9,r=1.750,linea=True,an=1.250):
    cx,cy=12,17.300
    ar=[(cx+9.700*math.cos(t),cy-11*math.sin(t)) for t in [math.pi*i/200 for i in range(201)]]
    L=LineString(ar); base=soft(Polygon(ar+[(2.300,18.600),(3.300,19.500),(7,19.950),(17,19.950),(20.700,19.500),(21.7,18.6)]),.2)
    g=base
    for i in range(n):
        q=L.interpolate(i/(n-1),normalized=True); g=g|C(q.x,q.y+(.35 if i in(0,n-1) else 0),r)
    if linea:
        g=g-line('M4.700 16.600C4.900 11.200 7.700 8.050 12 8.050s7.100 3.150 7.300 8.550',an)
    return g
o1=T(SC(onda(),1,1,origin=O),0,-.300)
bo=C(19.300,7.600,3.200)|C(22.700,11.700,2.900)|C(16,3.700,2.500)|C(22,3,4)
o2=onda(linea=False)-line('M4.700 16.600C4.900 11.200 7.700 8.050 12 8.050c.9 0 1.800.150 2.600.4',1.250)-T(bo,0,.300)
o3=T(SC(onda(),1,.82,origin=(12,20)),0,2.800)|line('M8.300 5.200c-1.200-1.400 1.200-2.500 0-4.400M12 4.600c-1.200-1.400 1.200-2.500 0-4.400M15.700 5.200c-1.200-1.400 1.200-2.500 0-4.400',1.600)
json.dump({'M':{'Antojos':path(o1)},'N':{'Antojos':path(o2.buffer(-.15).buffer(.15)|T(mig,0,.2))},'O':{'Antojos':path(o3)}},open(_b[5],'w'))
