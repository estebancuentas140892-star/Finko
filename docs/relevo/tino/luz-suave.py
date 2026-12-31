# La luz suave de los demás dibujos de Tino, de día y de noche (Esteban, 2026-12-31: "Más suave").
# El dibujo no cambia, solo sus colores. De día, el contorno pasa a café; de noche bajan apenas el naranja y los
# blancos, los bigotes van en cobre y las rayas de movimiento en arena, nunca en blanco ni en crema.
# El de "¿Dónde tienes tu dinero?" tiene la suya: donde/luz.py. Desde la raíz:
# python3 docs/relevo/tino/luz-suave.py carpeta-de-salida balcon escribe anota gaste retire
# Por cada nombre deja tino-<nombre>-dia y -noche, y si tiene capa de adelante, tino-<nombre>-f-dia y -f-noche.
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

COBRE, ARENA = np.array((212, 114, 58.)), np.array((186, 146, 104.))
# Lo que queda más abajo de esta parte del alto son rayas de movimiento, no bigotes. Se revisa en cada dibujo nuevo.
RAYAS_DESDE = .8


def gris(g):
    return (g[..., :3] * [.3, .59, .11]).sum(-1, keepdims=True)


def cafe(g):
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


def ojos(g, r, tono):  # el blanco del ojo no se vuelve gris
    z = (g[..., :3].min(-1) > 222) & (np.indices(g.shape[:2])[0] < g.shape[0] * .6)
    w = nd.gaussian_filter(z.astype(float), 1)[..., None] * z[..., None]
    r[..., :3] = r[..., :3] * (1 - w) + g[..., :3] * tono * w
    return r


def trazos(g):  # los trazos finos y oscuros que se salen del cuerpo
    k = g.shape[1] / 760
    n = max(3, round(7 * k))
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    a = g[..., 3] > 60
    cuerpo = nd.binary_erosion(a, nd.generate_binary_structure(2, 1), iterations=n)
    cuerpo = nd.binary_dilation(cuerpo, xx ** 2 + yy ** 2 <= n * n) & a
    finos = a & ~cuerpo & (g[..., :3].mean(-1) < 100)
    lejos = nd.distance_transform_edt(~cuerpo)
    partes, cuantas = nd.label(nd.binary_dilation(finos))
    m = np.zeros_like(a)
    for i in range(1, cuantas + 1):
        parte = partes == i
        if (finos & parte).sum() > 12 and lejos[parte].max() > 16 * k:
            m |= parte
    m = nd.binary_dilation(m, iterations=2) & (g[..., 3] > 0) & ~cuerpo
    return (m * np.clip(lejos / (9 * k), 0, 1))[..., None]


def dia(g):
    return ojos(g, luz(cafe(g), (1.04, 1.05, 1.02), .90, .98), .99)


def noche(g):
    r = ojos(g, luz(g, (.94, .935, .93), .95, .95), .97)
    w = trazos(g)
    alto = np.indices(g.shape[:2])[0][..., None] / g.shape[0]
    r[..., :3] = r[..., :3] * (1 - w) + np.where(alto > RAYAS_DESDE, ARENA, COBRE) * w
    return r


if __name__ == '__main__':
    salida = sys.argv[1].rstrip('/') + '/'
    for nombre in sys.argv[2:]:
        for capa in ('', '-f'):
            origen = f'assets/tino/tino-{nombre}{capa}.webp'
            if not os.path.exists(origen):
                continue
            g = np.array(Image.open(origen).convert('RGBA')).astype(float)
            for tema, f in (('dia', dia), ('noche', noche)):
                Image.fromarray(f(g).clip(0, 255).round().astype('uint8')).save(
                    f'{salida}tino-{nombre}{capa}-{tema}.webp', quality=90, method=6)
