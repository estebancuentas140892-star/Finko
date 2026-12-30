"""El Tino de "¿Dónde tienes tu dinero?" (ADR 389): el dibujo de Astrid, con pelo.

No cambia nada del dibujo: ni forma, ni granos, ni color. `scripts/tino-luz.py` le da el
pelo y la luz; después, cada color vuelve al tono exacto que Astrid escogió, y los granos
de la cabeza quedan sin pelo.

Uso, con numpy, scipy y pillow:
  1. Pasar `../tino-donde.svg` a `donde.png`, 2048 px de alto (Chromium, sin fondo).
  2. python3 pelo.py donde.png ../../../../scripts/tino-luz.py <carpeta de salida>
Deja `tino-donde.webp` y `tino-donde-f.webp`, el carriel que pasa delante de la línea.
"""
import importlib.util
import sys
from collections import Counter

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

entrada, luz_py, salida = sys.argv[1:4]
spec = importlib.util.spec_from_file_location('luz', luz_py)
luz = importlib.util.module_from_spec(spec)
spec.loader.exec_module(luz)

plano = Image.open(entrada).convert('RGBA')
plano = plano.crop(plano.getbbox())
im = np.array(plano).astype(float)
o = np.array(luz.con_luz(plano, 'donde')).astype(float)

# Cada color vuelve a su tono: la luz mueve el brillo, no el color.
cuenta = Counter(map(tuple, im[im[..., 3] == 255][:, :3].astype(int)))
tonos = np.array([c for c, _ in cuenta.most_common(14)], float)
dist = ((im[..., None, :3] - tonos[None, None]) ** 2).sum(-1)
zona, opaco = dist.argmin(-1), im[..., 3] > 250
ajuste = np.ones(im.shape[:2] + (3,))
for i, c in enumerate(tonos):
    m = (zona == i) & opaco & (dist.min(-1) < 30)
    if m.sum() > 500:
        ajuste[zona == i] = np.clip(c / np.maximum(o[m][:, :3].mean(0), 1), 0.6, 1.5)
ajuste = np.dstack([nd.gaussian_filter(ajuste[..., k], 1.2) for k in range(3)])
o[..., :3] = np.clip(o[..., :3] * ajuste, 0, 255)

# Los granos, lisos, con la misma luz.
k = 1570 / 750
mascara = Image.new('L', plano.size)
ImageDraw.Draw(mascara).polygon([(x * k, y * k) for x, y in [
    (340, -9), (480, -9), (484, 166), (462, 177), (400, 176), (370, 173), (304, 166), (304, 130), (331, 95)]], fill=255)
m = nd.gaussian_filter(np.array(mascara) / 255.0, 2)[..., None]
op = im[..., 3] / 255
brillo = o[..., :3].mean(-1) / np.maximum(im[..., :3].mean(-1), 8)
suave = (nd.gaussian_filter(brillo * op, 13) / np.maximum(nd.gaussian_filter(op, 13), 0.02))[..., None]
o[..., :3] = np.clip(o[..., :3] * (1 - m) + im[..., :3] * np.clip(suave, 0.8, 1.2) * m, 0, 255)

ancho, alto = 760, round(2048 * 760 / 1570)
Image.fromarray(o.astype('uint8')).resize((ancho, alto), Image.LANCZOS).save(
    f'{salida}/tino-donde.webp', quality=82, alpha_quality=80, method=6)

# Delante de la línea, solo el carriel: el borde izquierdo sigue su cuero.
y = np.arange(2048)
borde = np.interp(y, [1840, 1864, 1888, 1900, 1912, 1924, 1936, 1950], [418, 417, 420, 424, 428, 436, 448, 470])
deja = np.clip(np.arange(1570)[None] - borde[:, None] + 0.5, 0, 1) * (y >= 1850)[:, None]
o[..., 3] = np.minimum(o[..., 3], deja * 255)
f = np.array(Image.fromarray(o.astype('uint8')).resize((ancho, alto), Image.LANCZOS))
f[f[..., 3] == 0] = 0
Image.fromarray(f).save(f'{salida}/tino-donde-f.webp', quality=90, method=6)
