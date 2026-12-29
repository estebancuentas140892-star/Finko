# El contorno lleno de los logos que son solo una linea (Davivienda y Daviplata), para el logo sin cuadro. Uso: python3 casas.py salida.json (junto a anota.py)
import json, re, sys
exec(open('anota.py').read().split('import os')[0])
t=open('../../../../index.html').read(); S={}
for n,i in (('Davivienda','b-davivienda'),('Daviplata','b-daviplata')):
    sim=re.search(r'<symbol[^>]*id="'+i+'".*?</symbol>',t,re.S).group(0)
    g=unary_union([Polygon(p).buffer(0) for d in re.findall(r' d="([^"]+)"',sim) for p in pts(d,8)]).buffer(.5).buffer(-.5)
    g=unary_union([Polygon(q.exterior) for q in (g.geoms if hasattr(g,'geoms') else [g])])
    S[n]=path(g.buffer(1.45)); print(n,g.geom_type,[round(v,1) for v in g.buffer(1.45).bounds])
json.dump(S,open(sys.argv[1],'w'))
