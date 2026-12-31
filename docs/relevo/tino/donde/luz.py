# La "Luz suave" que escogió Esteban (2026-12-31): Tino combina con cada tema y el dibujo no cambia.
# De día, el contorno pasa a café y el naranja se suaviza; de noche bajan el naranja y los blancos, sin apagar los ojos.
# Se corre después de billetera.py, desde la raíz:
# python3 docs/relevo/tino/donde/billetera.py salida && python3 docs/relevo/tino/donde/luz.py salida
# Deja cuatro dibujos: tino-donde-dia, tino-donde-f-dia, tino-donde-noche y tino-donde-f-noche (la f es la capa de adelante).
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

salida = sys.argv[1].rstrip('/') + '/'
DIA = dict(mult=(1.04, 1.05, 1.02), color=.90, blancos=.98)
NOCHE = dict(mult=(.89, .89, .89), color=.88, blancos=.92)
OJOS = (300, 190, 760, 420)  # caja del blanco de los ojos: x0, y0, x1, y1


def gris(g):
    return (g[..., :3] * [.3, .59, .11]).sum(-1, keepdims=True)


def cafe(g):  # solo de día: el contorno casi negro toma un café cálido
    y = gris(g)
    t = np.clip((62 - y) / 34, 0, 1) * .55
    r = g.copy()
    r[..., :3] = g[..., :3] * (1 - t) + (np.array((92, 42, 22)) + (y - 22)) * t
    return r


def luz(g, mult, color, blancos):
    y = gris(g)
    r = (y + (g[..., :3] - y) * color) * np.array(mult)
    r *= 1 - (1 - blancos) * np.clip((g[..., :3].min(-1, keepdims=True) / 255 - .35) / .45, 0, 1)
    return np.concatenate([r.clip(0, 255), g[..., 3:]], -1)


def ojos(r, g, tono):  # el blanco del ojo no se vuelve gris
    y, x = np.indices(g.shape[:2])
    x0, y0, x1, y1 = OJOS
    z = (g[..., :3].min(-1) > 215) & (x > x0) & (x < x1) & (y > y0) & (y < y1)
    w = nd.gaussian_filter(z.astype(float), 1)[..., None] * z[..., None]
    r[..., :3] = r[..., :3] * (1 - w) + g[..., :3] * np.array(tono) * w
    return r


def lee(p):
    return Image.open(p).convert('RGBA')


def guarda(g, nombre):
    Image.fromarray(g.clip(0, 255).round().astype('uint8')).save(salida + nombre + '.webp', quality=90, method=6)


base = lee(salida + 'tino-donde.webp')
completo = base.copy()
completo.alpha_composite(lee(salida + 'tino-donde-noche.webp'))
dia, noche = np.array(base).astype(float), np.array(completo).astype(float)
f_dia = np.array(lee('docs/relevo/tino/tino-donde-f.webp')).astype(float)
f_noche = np.array(lee(salida + 'tino-donde-f-noche.webp')).astype(float)
guarda(ojos(luz(cafe(dia), **DIA), dia, (.99, .985, .96)), 'tino-donde-dia')
guarda(luz(cafe(f_dia), **DIA), 'tino-donde-f-dia')
guarda(ojos(luz(noche, **NOCHE), noche, (.93, .93, .91)), 'tino-donde-noche')
guarda(luz(f_noche, **NOCHE), 'tino-donde-f-noche')
