# Pone el pelo y la luz al Tino de "¿Dónde tienes tu dinero?" sin mover su forma ni sus colores,
# y saca sus dos capas. Desde la raíz: python3 docs/relevo/tino/donde/pelo.py dibujo.png carpeta
# El dibujo.png es ../tino-donde.svg a 2464 px de alto, con fondo transparente.
import importlib.util, sys
from collections import Counter
import numpy as np
from PIL import Image
from scipy import ndimage as nd
spec = importlib.util.spec_from_file_location('luz', 'scripts/tino-luz.py')
luz = importlib.util.module_from_spec(spec)
spec.loader.exec_module(luz)
entrada, salida = sys.argv[1], sys.argv[2].rstrip('/') + '/'

p = Image.open(entrada).convert('RGBA')
p = p.crop(p.getbbox())
p = p.resize((round(p.width * 2048 / p.height), 2048), Image.LANCZOS)
im = np.array(p).astype(float)
q = im.copy()
hx = lambda t: np.array([int(t[k:k + 2], 16) for k in (0, 2, 4)], float)

# Los tonos de este dibujo, a los que reconoce la herramienta. La billetera es del café del pelo:
# se corre para que no le salga pelo. Después cada color vuelve a su tono.
for src, dst, lim in (((170, 56, 1), hx(luz.CAFE[0]), 26), ((251, 140, 61), hx(luz.PANZA[0]), 26),
                      ((66, 3, 1), np.array(luz.LINEA, float), 12), ((127, 64, 33), np.array([127, 92, 33.]), 16)):
    dd = np.linalg.norm(im[..., :3] - np.array(src), axis=-1)
    w = np.clip((lim - dd) / lim * 3, 0, 1)[..., None]
    q[..., :3] += (np.array(dst) - np.array(src)) * w
o = np.array(luz.con_luz(Image.fromarray(q.clip(0, 255).astype('uint8')), 'donde')).astype(float)

cuenta = Counter(map(tuple, (im[im[..., 3] == 255][:, :3] / 3).astype(int)))
tonos = np.array([c for c, _ in cuenta.most_common(40)], float) * 3 + 1
dist = ((im[..., None, :3] - tonos[None, None]) ** 2).sum(-1)
zona, opaco = dist.argmin(-1), im[..., 3] > 250
aj = np.ones(im.shape[:2] + (3,))
for i, c in enumerate(tonos):
    m = (zona == i) & opaco & (dist.min(-1) < 40)
    if m.sum() > 500:
        aj[zona == i] = np.clip(im[m][:, :3].mean(0) / np.maximum(o[m][:, :3].mean(0), 1), .05, 1.5)
aj = np.dstack([nd.gaussian_filter(aj[..., k], 1.2) for k in range(3)])
o[..., :3] = np.clip(o[..., :3] * aj, 0, 255)

# Las capas. El dibujo trae cuerpo de sobra y la línea lo corta en PIE (de alto). Atrás va todo;
# adelante, lo que sale por encima de la línea: el carriel, sus rayas y el polvo, no el cuerpo.
PIE, CARRIEL = .952, .55
H, W = im.shape[:2]
pie = round(PIE * H)
w, h = 760, round(H * 760 / W)
Image.fromarray(o.astype('uint8')).resize((w, h), Image.LANCZOS).save(salida + 'tino-donde.webp', quality=82, alpha_quality=80, method=6)
g = np.array(Image.open(salida + 'tino-donde.webp').convert('RGBA'))
g[:int(pie * h / H)] = 0
g[:, :int(w * CARRIEL)] = 0
g[g[..., 3] == 0] = 0
Image.fromarray(g).save(salida + 'tino-donde-f.webp', quality=90, method=6)
print(w, h, 'cuelga %', (H - pie) / H * 100, 'linea al ancho', pie / W)
