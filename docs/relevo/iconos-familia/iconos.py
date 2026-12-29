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

# ── SEGUNDA VUELTA (Astrid, 2026-12-29): el carriel se queda por ahora; mandala, atrapasuenos y otras ideas ──
def gira(g, k, n, desde=0): return affinity.rotate(g, desde + k * 360 / n, origin=(12, 12))
def corona(g, n, desde=0): return unary_union([gira(g, k, n, desde) for k in range(n)])
# Mandala: el tejido redondo con que empieza una mochila wayuu
petalo = affinity.scale(C(12, 6.9, 1), 1.25, 2.3, origin=(12, 6.9))
I['ajustes-mandala'] = (C(12, 12, 9.4) | corona(C(12, 2.9, 1.95), 16)) - corona(petalo, 8) - corona(rombo(12, 3.900, 1.05, 1.25), 8, 22.5) - ring(12, 12, 2.95, .85) - C(12, 12, 1.0)
# Atrapasuenos: aro, red y tres plumas
def pluma(x, y, k=1): return affinity.scale(fill(f'M{x} {y}c1.900 1.500 2.100 4.100 0 6.500-2.100-2.400-1.900-5 0-6.500z') - line(f'M{x} {y+2.4}v5', .6, 'flat'), k, k, origin=(x, y))
est = [(12 + 6.3 * math.cos(math.radians(a - 90)), 8.4 + 6.3 * math.sin(math.radians(a - 90))) for a in range(0, 360, 45)]
red = unary_union([LineString([est[k], est[(k + 3) % 8]]).buffer(.42) for k in range(8)])
I['ajustes-atrapa'] = ring(12, 8.4, 6.8, 1.9) | red | C(12, 8.4, 1.5) | pluma(12, 16.700) | pluma(5.300, 14.900) | pluma(18.700, 14.900)
# Familia: todos bajo un mismo sombrero vueltiao
def sombrero(x, y, k):
    a = fill('M-11.700-.9c-.2-1.400 1-2.100 2.300-1.700 6 1.700 12.800 1.700 18.800 0 1.300-.4 2.500.3 2.300 1.700C11.300 1.500 6.200 3.200 0 3.200S-11.300 1.500-11.700-.9z')
    c = fill('M-6.300-3C-6.200-7 -4.200-9.300 0-9.300S6.200-7 6.300-3C2.400-2.100-2.400-2.100-6.300-3z')
    z = LineString([(-7.2 + j * 1.6, -5.1 + (-.85 if j % 2 else .85)) for j in range(10)]).buffer(.45, join_style='mitre')
    g = a | ((c - z) - G(a, .75))
    return affinity.translate(affinity.scale(g, k, k, origin=(0, 0)), x, y)
def tres(ya, yn, ra, rn, pie=23.2, dx=6.6):
    n_ = busto(12, yn, rn, 7.6, pie)
    return ((busto(12 - dx, ya, ra, 9.2, pie) | busto(12 + dx, ya, ra, 9.2, pie)) - G(n_.convex_hull, .85)) | n_
so = sombrero(12, 8.6, .97)
I['familia-sombrero'] = so | (tres(12.9, 15.4, 2.5, 2.1) - G(so, .75))
# Familia: en el corredor de una casa de finca
techo = fill('M10.900 1.200a2 2 0 0 1 2.200 0l9.800 6.500c1 .7.6 2.200-.6 2.200H1.700c-1.200 0-1.600-1.500-.6-2.200z')
techo -= line('M4.700 7.300h14.600', .85, 'flat') | rombo(12, 4.600, 1.3, 1.3)
casa = techo | R(1.900, 9.2, 1.9, 13.900, .6) | R(20.200, 9.2, 1.9, 13.900, .6)
I['familia-finca'] = casa | (tres(13.200, 15.700, 2.1, 1.8, 23.1, 4.3) & box(4.600, 0, 19.400, 24))
# Familia: en la hamaca
ham = fill('M1.700 9.300C4 17 7.500 20.300 12 20.300S20 17 22.300 9.300c-3.200 4.600-6.600 6.200-10.300 6.200S4.900 13.900 1.700 9.300z')
fle = unary_union([line(f'M{x} {y}v2.300', 1.05) for x, y in ((6.2, 18.7), (9, 20.2), (12, 20.8), (15, 20.2), (17.8, 18.7))])
ham -= unary_union([rombo(x, y, .95, 1.1) for x, y in ((6.7, 15.4), (12, 17.9), (17.3, 15.4), (9.3, 17.2), (14.7, 17.2))])
postes = R(.3, 4.5, 2.1, 18.600, 1) | R(21.600, 4.5, 2.1, 18.600, 1)
cab = C(7.6, 8.7, 2.9) | C(16.4, 8.7, 2.9) | C(12, 11.4, 2.15)
gente = (cab - (G(C(12, 11.4, 2.15), .8) - C(12, 11.4, 2.15))) - G(fill('M1.700 9.300C4 17 7.500 20.300 12 20.300S20 17 22.300 9.300c-3.200 4.600-6.600 6.200-10.300 6.200S4.900 13.900 1.700 9.300z'), .8)
sh = sombrero(7.6, 6.4, .42)
I['familia-hamaca'] = postes | ham | fle | (gente - G(sh, .6)) | sh
# Su telefono: con el mismo sombrero de la familia
so2 = affinity.rotate(sombrero(12, 7.2, .78), -7, origin=(12, 7.2))
I['telefono-sombrero'] = so2 | ((R(4.900, 5, 14.2, 18.300, 3) - puntos(8.1, 14.300, 2.6, 3.6, 1.02) - line('M10.300 21.200h3.400', 1)) - G(so2, .8))
# Su telefono: en la mano, con manilla tejida
tm = R(6.200, .7, 11.200, 15.800, 2.500)
dedos = unary_union([line(f'M17.800 {y}h2.700', 2.35) for y in (6.1, 8.95, 11.8, 14.65)])
mano = fill('M2.500 9.700a1.500 1.500 0 0 1 3 0v5.300c0 1.500 1 2.500 2.500 2.500h12.800c-.3 1.700-1.500 2.700-3.300 3.100v2.700H6.700v-2.700c-2.700-1-4.200-3-4.200-5.900z')
pul = box(5, 20.1, 19, 23.4)
mano = (mano - box(5, 19.3, 19, 20.1)) - unary_union([rombo(x, 21.75, .95, 1.0) for x in (8.6, 12.1, 15.6)])
I['telefono-mano'] = (tm - puntos(8.450, 6.300, 2.230, 3.3, .85) - line('M10.600 3.100h2.400', 1)) | ((mano | dedos) - G(tm, .8))
# Su telefono: con la orquidea, flor nacional
pet = lambda a, l, w: affinity.rotate(affinity.scale(C(12, 9 - l / 2, 1), w, l / 2 + .4, origin=(12, 9 - l / 2)), a, origin=(12, 9))
sep = unary_union([pet(0, 5.9, 1.3), pet(128, 5.3, 1.3), pet(232, 5.3, 1.3)])
flo = sep | (unary_union([pet(64, 5.900, 2.15), pet(296, 5.900, 2.15)]) - G(sep, .6))
lab = fill('M12 9.900c1.700 0 2.500 1 2.300 2.300-.2 1.400-1.100 2.200-2.300 2.200s-2.100-.8-2.300-2.200c-.2-1.300.6-2.300 2.300-2.300z')
I['telefono-orquidea'] = R(4.100, .7, 15.8, 22.6, 3.4) - ((flo - G(lab, .6)) - C(12, 8.900, 1.15)) - (lab - C(12, 12.100, .7)) - puntos(7.950, 18.900, 2.7, 1, 1.05, 4, 1)

# ── TERCERA VUELTA: la hamaca, con cuerpos y sin palos ──
def cuna(yo, yb, yt, x0=.9, x1=23.1):
    """La tela: sube a los lados, con borde de arriba (yt) y fondo (yb)."""
    return fill(f'M{x0} {yo}C{x0+2.300} {yb-1.200} {x0+6.200} {yb} 12 {yb}S{x1-2.300} {yb-1.200} {x1} {yo}C{x1-3.600} {yt-.6} {x1-6.600} {yt} 12 {yt}S{x0+3.600} {yt-.6} {x0} {yo}z')
def persona(x, y, r, ancho): return C(x, y, r) | R(x - ancho / 2, y + r + .75, ancho, 12, ancho * .42)
def gente(tela, xa=6.0, ya=8.1, ra=2.75, yn=11.6, rn=2.2):
    ni = persona(12, yn, rn, 6.2)
    ad = persona(12 - xa * .87, ya, ra, 8.0) | persona(12 + xa * .87, ya, ra, 8.0)
    arriba = fill('M0-2h24V12C20 16 16 18 12 18S4 16 0 12z')
    todo = (ad - G(C(12, yn, rn) | R(12 - 3.1, yn + rn + .75, 6.2, 12, 2.6), .8)) | ni
    return (todo - G(tela, .8)) & arriba.buffer(.01)
def pinta(y, xs, a=1.0, b=1.2): return unary_union([rombo(12 + x, y - abs(x) ** 2 * .055, a, b) for x in xs])
def flecos(yb, xs): return unary_union([line(f'M{12+x} {yb-.5-abs(x)**2*.052}v2.500', 1.15) for x in xs])
tela = cuna(7.2, 20.6, 16.3)
nudo = lambda x, y: ring(x, y, 1.25, 1.1)
te = tela - pinta(18.450, (-6.2, -3.1, 0, 3.1, 6.2))
puntas = nudo(1.350, 8.300) | nudo(22.650, 8.300)
te = (tela - pinta(18.450, (-6.2, -3.1, 0, 3.1, 6.2)) - C(1.350, 8.300, .7) - C(22.650, 8.300, .7)) | puntas
sh1 = affinity.rotate(sombrero(7.0, 5.7, .43), -6, origin=(7.0, 5.7))
mono = C(17.4, 3.5, 1.65)
g1 = gente(tela)
F = flecos(20.6, (-6, -3, 0, 3, 6))
# a) la mama con mono y el papa con sombrero
I['familia-hamaca-a'] = te | F | (g1 - G(sh1, .7)) | sh1 | (mono - G(C(17.2, 8.1, 2.75), .5))
# b) a la sombra de una palma
def hoja(a, l, w=1.5): return affinity.rotate(fill(f'M0 0C{l*.3} {-w*1.5} {l*.75} {-w*1.3} {l} {w*.9}C{l*.7} {w*.1} {l*.35} {w*.3} 0 {w*.45}z'), a, origin=(0, 0))
copa_p = affinity.translate(unary_union([hoja(12, 11.5, 1.9), hoja(-24, 10, 1.8), hoja(-68, 5.2, 1.5), affinity.scale(hoja(10, 4.6, 1.5), -1, 1, origin=(0, 0))]), 4.0, 5.2)
tronco = line('M3.600 5C2.500 11 2.500 17 3.200 23', 1.9)
tb = cuna(12.6, 22.0, 18.2, 3.0, 23.2)
gb = affinity.translate(affinity.scale(gente(tela), .74, .74, origin=(12, 20.6)), 1.3, 1.300) - G(tb, .7)
I['familia-hamaca-b'] = (copa_p | tronco) - G(gb, .7) | ((tb - pinta(20.300, (-2, 1.1, 4.2), .8, .95)) - G(tronco, .0)) | gb | nudo(22.700, 13.0)
# c) la mas sencilla
I['familia-hamaca-c'] = te | F | gente(tela, 5.9, 6.6, 3.1, 10.7, 2.5)

# ── CUARTA VUELTA: Familia como un solo objeto, igual que el mandala y el celular con sombrero ──
# a) una sola ruana para los tres
rua = fill('M6.400 9.300C8.500 8.300 15.500 8.300 17.600 9.300c1.700.8 2.500 2 3.100 3.800l2.500 7.200c.3.900-.2 1.500-1.100 1.500H1.900c-.9 0-1.400-.6-1.100-1.500l2.500-7.200c.6-1.800 1.400-3 3.100-3.800z')
cabs = C(6.900, 6.100, 3.0) | C(17.100, 6.100, 3.0)
crio = C(12, 9.700, 2.55)
fr = unary_union([line(f'M{x} 21.300v2', 1.2) for x in (2.9, 5.9, 8.95, 12, 15.05, 18.1, 21.1)])
rua -= line('M0 14.900h24', .85, 'flat') | line('M0 19.900h24', .85, 'flat') | unary_union([rombo(12 + k * 3.7, 17.4, 1.25, 1.35) for k in (-2, -1, 0, 1, 2)])
sr = affinity.rotate(sombrero(6.700, 3.900, .5), -5, origin=(6.7, 3.9))
mo = C(17.300, 1.750, 1.6)
I['familia-ruana'] = ((rua - G(cabs, .75) - G(crio, .75)) | fr) | (cabs - G(crio, .75) - G(sr, .7)) | crio | sr | (mo - G(C(17.1, 6.1, 3.0), .5))
I['familia-ruana'] = affinity.translate(affinity.scale(I['familia-ruana'], .95, .95, origin=(12, 24)), 0, -.55)
# b) papa, mama e hijo con sombrero, hechos como el celular
def munieco(x, y, w, alto, k, giro=0):
    h = affinity.rotate(sombrero(x, y, k), giro, origin=(x, y))
    return h, R(x - w / 2, y - 2, w, alto, min(w * .3, 3)) - G(h, .7)
hp1, cp1 = munieco(6.0, 6.0, 8.2, 19, .52, -6)
hp2, cp2 = munieco(18.0, 6.9, 8.0, 18.1, .5, 6)
hp3, cp3 = munieco(12, 14.3, 6.6, 10.7, .40)
cp1 -= unary_union([rombo(4.5, y, .95, 1.15) for y in (13.2, 16.7, 20.2)])
cp2 -= unary_union([rombo(19.5, y, .95, 1.15) for y in (13.6, 17.0, 20.4)])
del_ = hp3 | cp3
I['familia-sombreros'] = ((hp1 | cp1 | hp2 | cp2) - G(del_.buffer(.6).buffer(-.6), .85)) | hp3 | cp3
# c) la casa con corazon: techo de teja, balcon y corazon en la puerta
tj = fill('M4.900 2.100h14.200c.7 0 1.200.3 1.500.9l3 5.700c.5 1-.1 2-1.200 2H1.600c-1.100 0-1.700-1-1.200-2l3-5.700c.3-.6.8-.9 1.500-.9z')
tj -= unary_union([line(f'M{12+x*.8} 4.300L{12+x*1.05} 8.500', 1.4) for x in (-5.4, 0, 5.4)])
cz = fill('M12 21.100l-4.500-4.400c-1.300-1.300-1.300-3.200-.1-4.300s2.900-1 4 .1l.6.6.6-.6c1.100-1.100 2.800-1.200 4-.1s1.200 3-.1 4.300z')
I['familia-casa'] = tj | (R(2.500, 11.500, 19, 11.700, 1.8) - affinity.translate(affinity.scale(cz, .8, .8), 0, .35))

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
I['ajustes-mandala-p'] = (corona(affinity.scale(C(12, 4.8, 4.05), 1, 1), 8) | C(12, 12, 8)) - corona(gota, 8) - C(12, 12, 1.35)
I['ajustes-mandala-q'] = (corona(C(12, 4.400, 3.65), 8) | C(12, 12, 8)) - corona(C(12, 4.500, 1.55), 8) - ring(12, 12, 4.0, 1.35) - C(12, 12, 1.2)
# El celular, con la pinta gruesa y los ocho numeros mas grandes
s8 = sombrero_p(12, 7.4, .78, -7)
I['telefono-sombrero-p'] = s8 | ((R(4.700, 5, 14.6, 18.300, 3) - puntos(7.800, 14.200, 2.8, 4.200, 1.17)) - G(s8, .9))
# La ruana: tres rombos grandes y franjas gruesas
rua2 = fill('M6.400 9.300C8.500 8.300 15.500 8.300 17.600 9.300c1.700.8 2.500 2 3.100 3.800l2.500 8c.3.900-.2 1.500-1.100 1.500H1.900c-.9 0-1.400-.6-1.100-1.500l2.500-7.200c.6-1.800 1.400-3 3.100-3.800z')
rua2 -= unary_union([rombo(12 + k * 4.900, 16.500, 1.75, 2.05) for k in (-1, 0, 1)]) | line('M0 20.700h24', 1.25, 'flat')
fr2 = unary_union([line(f'M{x} 21.900v1.500', 1.7) for x in (3.2, 7.6, 12, 16.4, 20.8)])
sr2 = sombrero_p(6.700, 4.100, .5, -5)
g_ = ((rua2 - G(cabs, .95) - G(crio, .95)) | fr2) | (cabs - G(crio, .95) - G(sr2, .8)) | crio | sr2 | (C(17.400, 1.700, 1.75) - G(C(17.1, 6.1, 3.0), .75))
I['familia-ruana-p'] = affinity.translate(affinity.scale(g_, .95, .95, origin=(12, 24)), 0, -.55)

# Los tres con sombrero, con la misma revision
def mun_p(x, y, w, alto, k, giro=0):
    h = sombrero_p(x, y, k, giro)
    return h, R(x - w / 2, y - 2, w, alto, min(w * .3, 3)) - G(h, .8)
a1, b1 = mun_p(6.0, 6.2, 8.2, 18.8, .52, -6); a2, b2 = mun_p(18.0, 7.1, 8.0, 17.9, .5, 6); a3, b3 = mun_p(12, 14.4, 6.6, 10.6, .42)
b1 -= unary_union([rombo(4.500, y, 1.3, 1.65) for y in (14.300, 19.0)]); b2 -= unary_union([rombo(19.500, y, 1.3, 1.65) for y in (14.300, 19.0)])
I['familia-sombreros-p'] = ((a1 | b1 | a2 | b2) - G((a3 | b3).buffer(.6).buffer(-.6), 1.0)) | a3 | b3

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
