# El contorno lleno de los logos que son solo una linea (Davivienda y Daviplata), para el logo sin cuadro. Uso: python3 casas.py salida.json (junto a anota.py)
import json, re, sys
exec(open('anota.py').read().split('import os')[0])
t=open('../../../../index.html').read(); S={}
for n,i in (('Davivienda','b-davivienda'),('Daviplata','b-daviplata')):
    sim=re.search(r'<symbol[^>]*id="'+i+'".*?</symbol>',t,re.S).group(0)
    P=[fill(d) for d in re.findall(r' d="([^"]+)"',sim)]
    todo=unary_union(P).buffer(.5).buffer(-.5)
    casa=unary_union([Polygon(q.exterior) for q in (todo.geoms if hasattr(todo,'geoms') else [todo])]).buffer(.35)
    # Una sola pieza, como Nu: los mismos trazos del logo, con mas grosor.
    S[n]=path(casa.buffer(.35)-casa.buffer(-1.75) if n=='Davivienda' else P[0].buffer(.3)|unary_union([p.buffer(.13) for p in P[1:]]))
    if n=='Davivienda': S['llena']=path(casa)
    print(n,len(P),[(round(p.area,1),[round(v,1) for v in p.bounds]) for p in P])
json.dump(S,open(sys.argv[1],'w'))
