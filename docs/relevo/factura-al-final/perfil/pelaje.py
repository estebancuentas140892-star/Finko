"""La foto de perfil de Tino, con el pelo y la luz de los demas dibujos (ADR 325, 381 D32).

Uso, desde la raiz: python3 docs/relevo/factura-al-final/perfil/pelaje.py <foto cuadrada> <carpeta>
Pide numpy, scipy y pillow. Deja <carpeta>/perfil-antes.png, perfil-despues.png y perfil-alfa.png, de 1400 px.

No redibuja nada: separa a Tino del paisaje por su contorno y le pasa scripts/tino-luz.py, el mismo de la app.
Las gafas y el paisaje quedan como llegaron.
"""
import importlib.util
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

LADO = 1400
# Un punto de cada pedazo de paisaje, en milesimas: lo que no cruza el contorno desde ahi, es fondo.
PAISAJE = [(5, 5), (995, 5), (995, 700), (5, 700), (20, 480), (800, 950), (700, 300), (100, 800), (600, 640), (900, 900), (240, 970)]
GAFAS = (195, 720, 300, 505)
# La nariz y la correa llegan con manchas del color del contorno: se quedan como llegaron. Centro y radios, en milesimas.
QUIETO = [(760, 560, 46, 36), (492, 890, 26, 14)]
# Los tonos con que llego esta foto, ya llevados al cafe de la app
CAFE = ['904f28', '944e24', '743c20', '783d1e', '7f401d', '6e381c', '9a5428']
PANZA = ['feb166', 'f8a85c', 'd08850', 'c47c48', 'e39a58', 'ffb870']


def main():
    entrada, carpeta = sys.argv[1:3]
    foto = Image.open(entrada).convert('RGB').resize((LADO, LADO), Image.LANCZOS)
    a = np.asarray(foto).astype(float)
    yy, xx = np.mgrid[:LADO, :LADO] / LADO * 1000
    gris = a @ [.3, .59, .11]
    contorno = (np.linalg.norm(a - [62, 26, 15], axis=-1) < 42) & (a[..., 0] >= a[..., 2] - 4)
    x0, x1, y0, y1 = GAFAS
    negro = (gris < 75) & (abs(a[..., 0] - a[..., 2]) < 30) & (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)
    partes, _ = nd.label(~(contorno | negro))
    fondo = np.zeros(gris.shape, bool)
    for x, y in PAISAJE:
        n = partes[int(y * LADO / 1000), int(x * LADO / 1000)]
        if n:
            fondo |= partes == n
    alfa = np.clip(nd.gaussian_filter((~fondo).astype('f4'), .8), 0, 1)
    gafas = nd.binary_fill_holes(nd.binary_opening(nd.binary_closing(negro, iterations=6), iterations=3))

    receta = importlib.util.spec_from_file_location('luz', 'scripts/tino-luz.py')
    luz = importlib.util.module_from_spec(receta)
    receta.loader.exec_module(luz)
    luz.CAFE, luz.PANZA = CAFE, PANZA
    luz.CAFE_NARANJA.add('perfil')
    tino = Image.fromarray(np.dstack([a, alfa * 255]).round().astype('uint8'))
    o = np.asarray(luz.con_luz(tino, 'perfil')).astype(float)[..., :3]
    quieto = sum(((xx - x) / w) ** 2 + ((yy - y) / h) ** 2 < 1 for x, y, w, h in QUIETO) > 0
    g = np.maximum(nd.gaussian_filter(gafas.astype('f4'), 1.2), nd.gaussian_filter(quieto.astype('f4'), 5))[..., None]
    o = o * (1 - g) + a * g
    k = alfa[..., None]
    foto.save(f'{carpeta}/perfil-antes.png')
    Image.fromarray((alfa * 255).round().astype('uint8')).save(f'{carpeta}/perfil-alfa.png')
    Image.fromarray((o * k + a * (1 - k)).clip(0, 255).round().astype('uint8')).save(f'{carpeta}/perfil-despues.png')


main()
