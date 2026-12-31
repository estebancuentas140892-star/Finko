# Colores por tema del Tino de "¿Dónde tienes tu dinero?" (Esteban, 2026-12-31): billetera suela de día y
# suela apagada de noche; de noche, además, bigotes en cobre y rayas del carriel en arena. No toca nada más. Desde la raíz:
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

# De noche, el trazo oscuro se pierde con el fondo: los bigotes van en cobre, como su pelo, y las rayas del carriel
# en arena suave. Nunca crema ni blanco (Esteban). Son los trazos finos que se salen del cuerpo, en estas cajas.
COBRE, ARENA = np.array((212, 114, 58.)), np.array((186, 146, 104.))
BIGOTES = [(425, 450, 478, 508), (618, 452, 698, 516)]
RAYAS = [(688, 495, 762, 582), (470, 760, 575, 830)]


def trazos(g, cajas):
    yy, xx = np.mgrid[-7:8, -7:8]
    a = g[..., 3] > 60
    cuerpo = nd.binary_erosion(a, nd.generate_binary_structure(2, 1), iterations=7)
    cuerpo = nd.binary_dilation(cuerpo, xx ** 2 + yy ** 2 <= 49) & a
    finos = a & ~cuerpo
    partes, _ = nd.label(nd.binary_dilation(finos))
    m = np.zeros_like(a)
    for i, (y, x) in enumerate(nd.find_objects(partes), 1):
        dentro = any(x.start >= p - 4 and y.start >= q - 4 and x.stop <= r + 4 and y.stop <= t + 4 for p, q, r, t in cajas)
        if dentro and finos[partes == i].sum() > 12:
            m |= partes == i
    m = nd.binary_dilation(m, iterations=2) & (g[..., 3] > 0) & ~cuerpo
    # Cerca del cuerpo se funde con el contorno.
    return (m * np.clip(nd.distance_transform_edt(~cuerpo) / 9, 0, 1))[..., None]


w = np.zeros(g.shape[:2] + (1,))
for color, cajas in ((COBRE, BIGOTES), (ARENA, RAYAS)):
    parte = trazos(g, cajas)
    noche = noche * (1 - parte) + np.append(color, 0) * parte
    w = np.maximum(w, parte)
noche = noche.round()
noche[..., 3] = g[..., 3]
# De noche va encima una capa del mismo tamaño, solo con la billetera, los bigotes y las rayas.
noche[..., 3] = np.where(nd.binary_dilation(zona[..., 0] > 0, iterations=2) | (w[..., 0] > 0), noche[..., 3], 0)
Image.fromarray(noche.astype('uint8')).save(salida + 'tino-donde-noche.webp', quality=90, method=6)
# La capa de adelante se cambia completa: las rayas de abajo, en arena; el polvo, un tono más bajo; la tapa del
# carriel, igual.
f = np.array(Image.open('docs/relevo/tino/tino-donde-f.webp').convert('RGBA'))
rayas = (f[..., 3] > 0) & (np.indices(f.shape[:2])[1] < 543) & (f[..., :3].mean(-1) < 90)
polvo = (f[..., 3] > 0) & ~rayas & (f[..., :3].min(-1) > 95)
f[polvo, :3] = f[polvo, :3] * np.array((.86, .8, .72))
f[rayas, :3] = ARENA
Image.fromarray(f).save(salida + 'tino-donde-f-noche.webp', quality=92, method=6)
