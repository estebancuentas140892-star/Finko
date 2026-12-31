# Un solo color para Tino (Esteban, 2026-12-31). La base es el de "¿Cómo te llamas?" (balcon), de día y de noche.
# Pasa el pelo, el pecho, la oreja y el contorno de otro dibujo a los tonos de esa base. Solo cambia el color: el dibujo,
# la expresión y el pelo quedan igual. No toca blancos, grises, verdes, amarillos ni la billetera.
# Va después de luz-suave.py o de donde/luz.py: python3 docs/relevo/tino/mismo-color.py base.webp salida dibujo.webp...
# Un dibujo con capa de adelante (-f) usa la corrección de su cuerpo: se pasa como cuerpo.webp+capa.webp
# Con "medir" en vez de la salida, solo dice cuánto se aleja cada uno: más de 3 en el pelo ya se nota.
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

M = np.array([[.4124564, .3575761, .1804375], [.2126729, .7151522, .0721750], [.0193339, .1191920, .9503041]])
B = np.array([.95047, 1, 1.08883])
PARTES = ('pelo', 'brillo', 'pecho', 'oreja', 'contorno')  # brillo: el pelo donde le da la luz


def a_lab(p):
    c = p / 255
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    x = c @ M.T / B
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def a_rgb(q):
    y = (q[..., 0] + 16) / 116
    f = np.stack([y + q[..., 1] / 500, y, y - q[..., 2] / 200], -1)
    x = np.where(f ** 3 > .008856, f ** 3, (f - 16 / 116) / 7.787) * B
    c = np.clip(x @ np.linalg.inv(M).T, 0, None)
    return np.clip(np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, 12.92 * c), 0, 1) * 255


def lch(p):
    q = a_lab(p)
    return q[..., 0], np.hypot(q[..., 1], q[..., 2]), np.degrees(np.arctan2(q[..., 2], q[..., 1]))


def medir(g, zona=None):  # luz, fuerza y matiz del medio de cada parte
    v = g[..., 3] > 250
    if zona is not None:
        v &= zona < .02
    l, c, h = lch(g[v][:, :3])
    s = {'pelo': (l > 28) & (l < 48) & (h > 40) & (h < 65) & (c > 22),
         'brillo': (l > 47) & (l < 57) & (h > 45) & (h < 66) & (c > 22),
         'pecho': (l > 58) & (l < 80) & (h > 55) & (h < 76) & (c > 30),
         'oreja': (h > 18) & (h < 42) & (c > 45) & (l > 45),
         'contorno': (l < 22) & (c > 5)}
    return {k: np.array([np.median(x[s[k]]) for x in (l, c, h)]) for k in PARTES}


def rampa(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def pasar(g, de, a, zona=None):
    l, c, h = lch(g[..., :3])
    oreja = rampa(l, 38, 48) * (1 - rampa(h, 42, 50))
    x = (de['contorno'][0], de['pelo'][0], de['brillo'][0], de['pecho'][0])
    cam = {}
    for i, f in ((0, lambda k: a[k][0] - de[k][0]), (1, lambda k: a[k][1] / de[k][1]), (2, lambda k: a[k][2] - de[k][2])):
        cafe = np.interp(l, x, [f(k) for k in ('contorno', 'pelo', 'brillo', 'pecho')])
        cam[i] = cafe * (1 - oreja) + f('oreja') * oreja
    # solo lo que es de Tino: ni blancos y grises (poca fuerza), ni verdes y amarillos (otro matiz)
    w = rampa(c, 6, 16) * rampa(h, 8, 18) * (1 - rampa(h, 74, 82))
    if zona is not None:
        w = w * (1 - zona)
    n, f, m = l + cam[0] * w, c * (1 + (cam[1] - 1) * w), np.radians(h + cam[2] * w)
    r = g.copy()
    r[..., :3] = a_rgb(np.stack([n, f * np.cos(m), f * np.sin(m)], -1))
    return r


def lee(p):
    return np.array(Image.open(p).convert('RGBA')).astype(float)


def billetera(p, g):  # su cuero ya lo escogió Esteban
    if 'donde' not in p:
        return None
    z = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'donde/billetera-zona.png')).convert('L')
    z = np.asarray(z.resize((g.shape[1], g.shape[0]))) / 255
    return nd.gaussian_filter(nd.grey_dilation(z, size=5), 1)


if __name__ == '__main__':
    meta = medir(lee(sys.argv[1]))
    for grupo in sys.argv[3:]:
        caras = grupo.split('+')
        cuerpo = lee(caras[0])
        z = billetera(caras[0], cuerpo)
        de = medir(cuerpo, z)
        if sys.argv[2] == 'medir':
            print(os.path.basename(caras[0]), {k: tuple((de[k] - meta[k]).round(1).tolist()) for k in PARTES})
            continue
        for p in caras:
            g = lee(p)
            r = pasar(g, de, meta, z if p == caras[0] else None)
            Image.fromarray(r.clip(0, 255).round().astype('uint8')).save(
                os.path.join(sys.argv[2], os.path.basename(p)), quality=90, method=6)
