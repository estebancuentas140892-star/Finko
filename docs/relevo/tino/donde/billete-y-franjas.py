# Propuesta para el Tino de "¿Dónde tienes tu dinero?": un billete sale de la billetera, hacia arriba, y es más verde, y la tapa del carriel
# lleva las franjas de la bandera, como en Retiré. No toca a Tino. Desde la raíz, sobre los cuatro de finales/:
# python3 docs/relevo/tino/donde/billete-y-franjas.py carpeta-de-salida
import sys
import numpy as np
from PIL import Image, ImageDraw

S, sal = 6, sys.argv[1].rstrip('/') + '/'
W, H = 760, 839
B = lambda p: (310 + p[0] / 5, 30 + p[1] / 5)                       # medido en un recorte a 5 x
C = lambda p: (480 + (p[0] - 1000) / 2.917, 680 + p[1] / 2.917)     # y en otro a 2,917 x


BI, BD, AD, AI = (B(p) for p in ((162, 150), (388, 95), (352, -122), (126, -66)))   # el billete, de pie


def en(u, v):
    """u: de izquierda a derecha. v: de abajo arriba. Se comba un poco, como papel."""
    c = 3.2 * np.sin(v * np.pi) + 1.6 * np.sin(u * np.pi) * v
    x = [(BI[j] * (1 - u) + BD[j] * u) * (1 - v) + (AI[j] * (1 - u) + AD[j] * u) * v for j in (0, 1)]
    return ((x[0] + c) * S, (x[1] + 1.6 * np.sin(u * np.pi) * v) * S)


def pieza(u0, u1, v0, v1, n=30):
    L = np.linspace(0, 1, n)
    return [en(u0 + (u1 - u0) * t, v1) for t in L] + [en(u1, v1 + (v0 - v1) * t) for t in L] + \
        [en(u1 + (u0 - u1) * t, v0) for t in L] + [en(u0, v0 + (v1 - v0) * t) for t in L]


def billete(noche):
    o = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(o)
    linea, orilla, verde, hondo, sello = ((66, 30, 20), (176, 192, 130), (98, 148, 78), (62, 108, 60), (186, 198, 138)) if noche else \
        ((84, 40, 24), (214, 229, 168), (124, 180, 96), (76, 132, 70), (226, 234, 180))
    t = pieza(0, 1, 0, 1)
    d.line(t + t[:2], fill=linea, width=int(8 * S), joint='curve')
    d.polygon(t, fill=orilla)
    d.polygon(pieza(.1, .9, 0, .88), fill=verde)
    for a, b in ((.17, .34), (.66, .83)):
        d.polygon(pieza(a, b, .68, .79), fill=hondo)
    d.polygon([en(.5 + .2 * np.cos(k), .36 + .22 * np.sin(k)) for k in np.linspace(0, 6.28, 60)], fill=sello)
    # Va detrás de la billetera: se corta en su borde de arriba.
    m = Image.new('L', o.size); ImageDraw.Draw(m).polygon([tuple(c * S for c in B(p)) for p in
        ((-200, -200), (900, -200), (900, 70), (432, 74), (395, 66), (350, 68), (76, 141), (-200, 200))], fill=255)
    g = np.array(o).astype(float); g[..., 3] *= np.array(m) / 255.
    y = np.mgrid[0:H * S, 0:W * S][0] / S; x = np.mgrid[0:H * S, 0:W * S][1] / S
    dist = (B((76, 141))[1] - .262 * (x - B((76, 141))[0])) - y     # sombra al pie, donde entra
    g[..., :3] *= np.clip(.62 + dist / 22, .62, 1)[..., None]
    return Image.fromarray(g.clip(0, 255).astype('uint8')).resize((W, H), 1)


def punta_verde(img):
    """La punta de billete que ya traía el dibujo, del mismo verde."""
    m = Image.new('L', (W * S, H * S)); ImageDraw.Draw(m).polygon([tuple(c * S for c in B(p)) for p in
        ((508, 470), (745, 398), (832, 452), (628, 566))], fill=255)
    m = (np.array(m.resize((W, H), 1)) / 255.)[..., None]
    g = np.array(img).astype(float)
    g[..., :3] = g[..., :3] * (1 - m) + g[..., :3] * np.array((.76, .97, .66)) * m
    return Image.fromarray(g.clip(0, 255).astype('uint8'))


def franjas(img, noche):
    col = [(222, 160, 48), (44, 74, 142), (184, 44, 40)] if not noche else [(190, 134, 44), (40, 66, 124), (156, 42, 38)]
    TL, TR, BL, BR = (C(p) for p in ((1124, 108), (1534, 92), (1158, 303), (1572, 262)))
    g = np.array(img).astype(float); luz = g[..., :3].mean(-1)
    med = np.median(luz[int(C((0, 140))[1]):int(C((0, 200))[1]), int(C((1180, 0))[0]):int(C((1480, 0))[0])])
    def q(s, t): return tuple(((TL[j] * (1 - s) + TR[j] * s) * (1 - t) + (BL[j] * (1 - s) + BR[j] * s) * t) * S for j in (0, 1))
    for c, a, b in zip(col, (.13, .35, .48), (.35, .48, .61)):
        m = Image.new('L', (W * S, H * S)); ImageDraw.Draw(m).polygon([q(0, a), q(1, a), q(1, b), q(0, b)], fill=255)
        m = (np.array(m.resize((W, H), 1)) / 255.)[..., None]
        l = np.clip(1 + (luz / med - 1) * .75, .45, 1.15)[..., None]
        g[..., :3] = g[..., :3] * (1 - m) + np.array(c) * l * m
    return Image.fromarray(g.clip(0, 255).astype('uint8'))


for t in ('dia', 'noche'):
    a = franjas(Image.open(f'docs/relevo/tino/finales/tino-donde-{t}.webp').convert('RGBA'), t == 'noche')
    a = punta_verde(a)
    a.alpha_composite(billete(t == 'noche'))
    a.save(f'{sal}tino-donde-{t}.webp', quality=90, method=6)
    franjas(Image.open(f'docs/relevo/tino/finales/tino-donde-f-{t}.webp').convert('RGBA'), t == 'noche').save(f'{sal}tino-donde-f-{t}.webp', quality=90, method=6)
