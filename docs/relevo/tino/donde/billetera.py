# Pone el color de la billetera al Tino de "¿Dónde tienes tu dinero?": suela de día, suela apagada de noche
# (Esteban, 2026-12-31). No toca nada más. Desde la raíz:
# python3 docs/relevo/tino/donde/billetera.py carpeta-de-salida
# Entra ../tino-donde.webp, que trae la billetera café del original. La zona es billetera-zona.png.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

salida = sys.argv[1].rstrip('/') + '/'
mapa = Image.open('docs/relevo/tino/donde/billetera-zona.png').convert('L')
g = np.array(Image.open('docs/relevo/tino/tino-donde.webp').convert('RGBA')).astype(float)
zona = (np.array(mapa) / 255.)[..., None]
luz = g[..., :3].mean(-1, keepdims=True)
medio = np.median(luz[zona[..., 0] > .9])


def pinta(color, fuerza, piso, techo):
    r = g.copy()
    brillo = np.clip(1 + (luz / medio - 1) * fuerza, piso, techo)
    r[..., :3] = g[..., :3] * (1 - zona) + np.clip(np.array(color) * brillo, 0, 255) * zona
    return r.clip(0, 255).astype('uint8')


dia, noche = pinta((156, 98, 64), .6, .6, 1.18), pinta((124, 78, 52), .42, .68, 1.06)
Image.fromarray(dia).save(salida + 'tino-donde.webp', quality=90, method=6)
# De noche va encima solo la billetera, en una capa del mismo tamaño.
noche[..., 3] = np.where(nd.binary_dilation(zona[..., 0] > 0, iterations=2), noche[..., 3], 0)
Image.fromarray(noche).save(salida + 'tino-donde-noche.webp', quality=90, method=6)
