"""Ajustes, Familia y Su telefono (ADR 394 D7): un mandala tejido, tres bajo una sola ruana y un celular con sombrero vueltiao.
Silueta suelta, metal en su color y huecos. Uso: pip install shapely svgpathtools && python3 iconos.py <carpeta>"""
import sys, math, os
from shapely.geometry import *; from shapely.ops import unary_union; from shapely import affinity
from svgpathtools import parse_path
import re
def pts(d,n=14):
    out=[]
    for sub in parse_path(d).continuous_subpaths():
        p=[]
        for s in sub:
            k=1 if type(s).__name__=='Line' else n
            for i in range(k): z=s.point(i/k); p.append((z.real,z.imag))
        z=sub[-1].end; p.append((z.real,z.imag)); out.append(p)
    return out
def fill(d): 
    r=Polygon()
    for p in pts(d): r=r.symmetric_difference(Polygon(p).buffer(0))
    return r
def line(d,w=1.15,cap='round',join='round'): return unary_union([LineString(p).buffer(w/2,cap_style=cap,join_style=join) for p in pts(d)])
def R(x,y,w,h,r): return box(x+r,y+r,x+w-r,y+h-r).buffer(r) if r else box(x,y,x+w,y+h)
def C(x,y,r): return Point(x,y).buffer(r,quad_segs=20)
def ring(x,y,r=3.5,w=1.05): return C(x,y,r+w/2)-C(x,y,r-w/2)
def D(x,y,k): return affinity.translate(affinity.scale(line('M1.45-1.15C1.1-1.75.6-2 0-2c-.95 0-1.6.5-1.6 1.1C-1.6.35 1.65-.35 1.65 1 1.65 1.65.95 2.05 0 2.05-.7 2.05-1.3 1.75-1.6 1.15M0-2.9v5.8',1.05),k,k,origin=(0,0)),x,y)

G = lambda g, r: g.buffer(r)
I = {}
def puntos(x, y, pasox, pasoy, r, n=4, m=2):
    return unary_union([C(x + i * pasox, y + j * pasoy, r) for i in range(n) for j in range(m)])
def rombo(x, y, a, b): return Polygon([(x - a, y), (x, y - b), (x + a, y), (x, y + b)])
def gira(g, k, n, desde=0): return affinity.rotate(g, desde + k * 360 / n, origin=(12, 12))
def corona(g, n, desde=0): return unary_union([gira(g, k, n, desde) for k in range(n)])
cabs = C(6.900, 6.100, 3.0) | C(17.100, 6.100, 3.0)
crio = C(12, 9.700, 2.55)
# ── AL TAMANO REAL (28 a 36 px): ningun hueco de menos de 1.3 de ancho ──
def sombrero_p(x, y, k, giro=0):
    """El vueltiao para tamanos pequenos: tres picos gruesos, o una sola franja si es diminuto."""
    a = fill('M-11.700-.9c-.2-1.400 1-2.100 2.300-1.700 6 1.700 12.800 1.700 18.800 0 1.300-.4 2.500.3 2.300 1.700C11.300 1.500 6.200 3.200 0 3.200S-11.300 1.500-11.700-.9z')
    c = fill('M-6.600-3C-6.500-7.400 -4.400-10.200 0-10.200S6.500-7.400 6.600-3C2.500-2.100-2.500-2.100-6.600-3z')
    if k >= .7: z = LineString([(-8.4, -6.7), (-6.3, -4.4), (-4.2, -6.9), (-2.1, -4.5), (0, -7.0), (2.1, -4.5), (4.2, -6.9), (6.3, -4.4), (8.4, -6.7)]).buffer(.62, join_style='mitre')
    else: z = line('M-8-5.300C-3-4.400 3-4.400 8-5.300', 2.0)
    g = a | ((c - z) - G(a, .9 if k >= .7 else 1.3))
    return affinity.rotate(affinity.translate(affinity.scale(g, k, k, origin=(0, 0)), x, y), giro, origin=(x, y))
# Mandala: ocho petalos que ya son la silueta, y ocho huecos grandes
gota = fill('M12 9.300C10.500 7.900 10 6.500 10.150 5.200 10.300 3.700 11 2.900 12 2.900s1.700.8 1.850 2.300C14 6.500 13.500 7.900 12 9.300z')
I['ruta-ajustes'] = (corona(affinity.scale(C(12, 4.8, 4.05), 1, 1), 8) | C(12, 12, 8)) - corona(gota, 8) - C(12, 12, 1.35)
# El celular, con la pinta gruesa y los ocho numeros mas grandes
s8 = sombrero_p(12, 7.4, .78, -7)
I['ruta-telefono'] = s8 | ((R(4.700, 5, 14.6, 18.300, 3) - puntos(7.800, 14.200, 2.8, 4.200, 1.17)) - G(s8, .9))
# La ruana: tres rombos grandes y franjas gruesas
rua2 = fill('M6.400 9.300C8.500 8.300 15.500 8.300 17.600 9.300c1.700.8 2.500 2 3.100 3.800l2.500 8c.3.900-.2 1.500-1.100 1.500H1.900c-.9 0-1.400-.6-1.100-1.500l2.500-7.200c.6-1.800 1.400-3 3.100-3.800z')
rua2 -= unary_union([rombo(12 + k * 4.900, 16.500, 1.75, 2.05) for k in (-1, 0, 1)]) | line('M0 20.700h24', 1.25, 'flat')
fr2 = unary_union([line(f'M{x} 21.900v1.500', 1.7) for x in (3.2, 7.6, 12, 16.4, 20.8)])
sr2 = sombrero_p(6.700, 4.100, .5, -5)
g_ = ((rua2 - G(cabs, .95) - G(crio, .95)) | fr2) | (cabs - G(crio, .95) - G(sr2, .8)) | crio | sr2 | (C(17.400, 1.700, 1.75) - G(C(17.1, 6.1, 3.0), .75))
I['ruta-familia'] = affinity.translate(affinity.scale(g_, .95, .95, origin=(12, 24)), 0, -.55)

def f(v): 
    t=f'{v:.2f}'.rstrip('0').rstrip('.'); t=re.sub(r'^(-?)0\.',r'\1.',t); return '0' if t in('-0','') else t
def path(g):
    g=g.simplify(.018); o=''
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        for r in [q.exterior,*q.interiors]:
            c=[(round(x,2),round(y,2)) for x,y in r.coords[:-1]]
            o+='M'+f(c[0][0])+' '+f(c[0][1]); a=c[0]
            for b in c[1:]:
                x,y=f(b[0]-a[0]),f(b[1]-a[1]); o+='l'+x+('' if y[0]=='-' else ' ')+y; a=b
            o+='z'
    return o

if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    for n, g in I.items():
        open(f'{d}/{n}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{path(g)}"/></svg>\n'); print(n, [round(v, 1) for v in g.bounds])
