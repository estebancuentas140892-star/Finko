"""Ajustes, Familia y Su telefono: un juego, de la misma familia que "Que quieres anotar" (ADR 381).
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
def engrane(x, y, r, dientes, alto, ancho, gira=0):
    """Rueda de dientes gruesos, con las puntas redondas."""
    g = C(x, y, r)
    for i in range(dientes):
        d = Polygon([(x - ancho / 2, y - r + 1), (x - ancho * .36, y - r - alto), (x + ancho * .36, y - r - alto), (x + ancho / 2, y - r + 1)])
        g |= affinity.rotate(d, gira + i * 360 / dientes, origin=(x, y))
    return g.buffer(.45).buffer(-.9).buffer(.45)
def busto(x, y, r, ancho, pie):
    """Cabeza y hombros, separados por un hueco."""
    h = y + r + .95
    return C(x, y, r) | (fill(f'M{x-ancho/2} {h+ancho*.46}a{ancho/2} {ancho*.46} 0 0 1 {ancho} 0V30H{x-ancho/2}z') & box(-2, 0, 26, pie))
I = {}
# Ajustes: dos ruedas que trabajan juntas
chica = engrane(18.1, 17.9, 3.9, 6, 1.55, 3.1, 8)
grande = engrane(9.3, 9.3, 6.6, 8, 2.0, 3.7, 0)
I['ajustes'] = (grande - C(9.3, 9.3, 2.5) - ring(9.3, 9.3, 4.55, .8) - G(chica, 1.0)) | (chica - C(18.1, 17.9, 1.6))
I['ajustes-2'] = engrane(12, 12, 8.4, 8, 2.8, 5, 22.5) - C(12, 12, 3.4) - ring(12, 12, 6, .95)
# Familia: dos adultos y el nino adelante, el que entra
nino = busto(12, 13.3, 2.75, 10.2, 23)
at = busto(6.3, 5.0, 3.5, 11.2, 20.6) | busto(17.7, 5.0, 3.5, 11.2, 20.6)
at = at - box(11.45, 0, 12.55, 24)
I['familia'] = (at - G(nino.convex_hull, 1.05)) | nino
# con sombrero y cabello: se ve que son personas distintas
som = fill('M.7 5.100c0-.7.6-1 1.300-.8 2.800.7 5.800.7 8.600 0 .7-.2 1.300.1 1.300.8 0 1-2.500 1.900-5.600 1.900S.7 6.100.7 5.100z') | fill('M3.200 3.900C3.300 1.900 4.300.9 6.300.9s3 1 3.100 3c-2 .5-4.200.5-6.200 0z')
cara = (C(6.3, 6.6, 3.2) & box(0, 7.6, 12, 12))
pelo = fill('M17.700.9c3 0 4.700 2 4.700 4.900 0 2 .5 3.300 1 4.400-1.600.8-3.600 1.100-5.700 1.100s-4.100-.3-5.700-1.100c.5-1.100 1-2.400 1-4.400 0-2.900 1.700-4.900 4.700-4.900z')
rostro = fill('M15.300 6.200c1.700-.2 2.900-.8 3.700-1.900.4 1 .8 1.500 1.300 1.900-.1 1.900-1.200 3.200-2.600 3.200s-2.400-1.300-2.400-3.200z')
h1 = fill('M.7 20.600v-3.400c0-3.300 2.200-5.200 5.600-5.200s5.100 1.900 5.100 5.200v3.400z')
h2 = fill('M12.600 20.600v-3.400c0-3 1.800-4.700 5.100-4.700s5.600 1.700 5.600 4.700v3.400z')
at2 = som | cara | (pelo - rostro) | h1 | h2
I['familia-2'] = (at2 - G(nino.convex_hull, 1.05)) | nino
# Su telefono: la pantalla con el codigo de ocho numeros
def puntos(x, y, pasox, pasoy, r, n=4, m=2):
    return unary_union([C(x + i * pasox, y + j * pasoy, r) for i in range(n) for j in range(m)])
I['telefono'] = R(4.6, .8, 14.8, 22.4, 3.4) - line('M10.2 3.7h3.6', 1.2) - line('M9.6 20.300h4.8', 1.2) - puntos(7.95, 9.7, 2.7, 4.3, .98)
tel = R(2.2, .8, 13.6, 22.4, 3.2) - line('M7.400 3.700h3.200', 1.2) - line('M6.800 20.300h4.400', 1.2)
globo = R(6.6, 7.4, 16.8, 7.6, 2.4) | fill('M10 14h4.600l-3.800 4.300c-.4.4-.9.2-.9-.4z')
I['telefono-2'] = (tel - G(globo, 1.05)) | (globo - puntos(10.35, 11.2, 3.1, 1, 1.15, 4, 1))
# ── DE ACA (Astrid, 2026-12-29: los iconos van con cosas de Colombia) ──
def zigzag(x, y, r, alto, picos, w):
    """La pinta del sombrero vueltiao, dando la vuelta."""
    p = [(x + (r + (alto if i % 2 else -alto)) * math.cos(math.pi * i / picos), y + (r + (alto if i % 2 else -alto)) * math.sin(math.pi * i / picos)) for i in range(2 * picos + 1)]
    return LineString(p).buffer(w / 2, join_style='mitre')
def rombo(x, y, a, b): return Polygon([(x - a, y), (x, y - b), (x + a, y), (x, y + b)])
# Ajustes: la rueda es un sombrero vueltiao visto desde arriba
I['ajustes-aca'] = engrane(12, 12, 8.8, 8, 2.5, 5, 22.5) - zigzag(12, 12, 6.7, 1.0, 11, .95) - ring(12, 12, 4.1, .95) - C(12, 12, 1.55)
# ... o un carriel con su rueda en la tapa
car = R(1.6, 8.2, 20.8, 14.9, 3.2); tp = fill('M1.6 8.2h20.8v5.6c0 2.900-2.300 4.200-4.900 4.200-1.500 1.700-3.200 2.500-5.500 2.500s-4-.8-5.500-2.500c-2.600 0-4.900-1.300-4.900-4.200z')
r0 = engrane(12, 13.3, 2.7, 7, 1.25, 2.3)
I['ajustes-carriel'] = (car - (G(tp, .55) - G(tp, -.55)) - (r0 - C(12, 13.3, 1.15))) | (line('M3.400 10.300C3.400 4.200 6.900 1.700 12 1.700s8.600 2.500 8.600 8.600', 1.9) & box(0, 0, 24, 8.4))
# Familia: sombrero vueltiao, trenzas y flor, y el nino adelante
ala = fill('M.2 6.300c-.1-.8.6-1.200 1.300-1 3.100.9 6.500.9 9.600 0 .7-.2 1.400.2 1.300 1-.2 1.300-2.900 2.300-6.100 2.300S.4 7.600.2 6.300z')
copa = fill('M2.700 4.500C2.800 2 4 .6 6.300.6s3.500 1.400 3.600 3.900c-2.300.6-4.900.6-7.200 0z') - LineString([(2.2, 3.55), (3.3, 2.35), (4.4, 3.7), (5.4, 2.4), (6.4, 3.75), (7.4, 2.4), (8.4, 3.7), (9.4, 2.35), (10.4, 3.5)]).buffer(.36, join_style='mitre')
cp = C(6.3, 7.8, 3.3) & box(0, 9.3, 12.6, 14)
hp = fill('M.6 21v-3.200c0-3 2.200-4.700 5.700-4.700 1 0 1.900.1 2.600.4l2.300 7.500z')
cabeza = C(17.5, 6.1, 3.35)
cabello = (C(17.5, 5.7, 4.35) & box(12, 0, 24, 6.2)) - (C(17.5, 7.6, 3.1))
cara_m = C(17.5, 7.3, 2.55) & box(12, 5.2, 24, 11)
flor = unary_union([C(20.9 + 1.05 * math.cos(a), 2.6 + 1.05 * math.sin(a), .95) for a in [math.pi * 2 * k / 5 for k in range(5)]]) - C(20.9, 2.6, .55)
trenza = unary_union([rombo(21.9, 8.0 + k * 2.35, 1.35, 1.55).buffer(.25) for k in range(4)])
hm = fill('M23.400 21v-3.200c0-3-2.200-4.700-5.700-4.700-1 0-1.900.1-2.600.4L12.800 21z')
madre = ((cabello - G(flor, .55)) | (cara_m - G(cabello, .55)) | flor | trenza | (hm - G(trenza, .6)))
padres = ala | (copa - G(ala, .45)) | (cp - G(ala, .5)) | hp | madre
nn = busto(12, 13.9, 2.6, 9.6, 23.2)
I['familia-aca'] = (padres - G(nn.convex_hull, .95)) | nn
# ... o la misma familia, mas simple: sombrero para el, trenzas para ella
tz = lambda x: unary_union([C(x, 8.4 + k * 2.1, 1.15) for k in range(3)])
pel = (C(17.5, 5.5, 4.4) - C(17.5, 7.9, 3.35)) & box(12, 0, 24, 8.6)
mad2 = pel | (C(17.5, 7.0, 2.6) - G(pel, .5)) | tz(13.6) | tz(21.6)
hm2 = fill('M23.400 21v-1.600c0-3.300-2.200-5.300-5.700-5.300-1 0-1.900.2-2.600.5L12.800 21z')
pad2 = ala | copa | (cp - G(ala, .5)) | hp
I['familia-aca-2'] = ((pad2 | mad2 | (hm2 - G(tz(21.6), .6) - G(tz(13.6), .6))) - G(nn.convex_hull, .95)) | nn
# Su telefono: sale de una mochila tejida, con los ocho numeros a la vista
moch = fill('M2.600 13.700a1.500 1.500 0 0 1 1.500-1.500h15.800a1.500 1.500 0 0 1 1.500 1.500l.5 4.300c.4 3.300-1.700 5.300-4.900 5.300H7c-3.200 0-5.300-2-4.900-5.300z')
moch -= line('M1 15.100h22', .85, 'flat') | line('M1 21h22', .85, 'flat') | unary_union([rombo(12 + k * 4.1, 18.05, 1.65, 1.75) - rombo(12 + k * 4.1, 18.05, .6, .65) for k in (-2, -1, 0, 1, 2)])
tl = R(7.4, .7, 12, 16, 2.6) - line('M12.100 2.900h2.600', 1) - puntos(9.9, 5.9, 2.35, 3.1, .9)
asa = line('M3.600 13.500C1.600 7.500 2.200 3.400 4.300 3.100c2.200-.3 2.200 2.900 1 4.900', 1.35)
I['telefono-aca'] = moch | (tl & box(0, 0, 24, 11.2)) | (asa - G(tl, .7) - G(moch, .01))
# ... o con forro tejido: la pinta arriba y abajo
I['telefono-aca-2'] = R(4.4, .7, 15.2, 22.6, 3.4) - line('M10.200 3.300h3.600', 1.15) - puntos(7.95, 7.5, 2.7, 3.7, 1.02) - line('M4 14.800h16M4 20.600h16', .85, 'flat') - unary_union([rombo(12 + k * 3.8, 17.7, 1.55, 1.7) - rombo(12 + k * 3.8, 17.7, .5, .55) for k in (-1.5, -.5, .5, 1.5)])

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
