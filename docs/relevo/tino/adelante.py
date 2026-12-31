# La capa de adelante completa: la mano, la libreta o el carriel enteros, para que la sombra de lo de abajo caiga
# sobre el cuerpo y no los corte (Esteban, 2026-12-31). Sale del mismo dibujo: no se redibuja nada.
# python3 docs/relevo/tino/adelante.py carpeta   (con tino-<nombre>-dia/-noche y sus -f, que quedan reemplazadas)
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# El contorno de lo que va adelante, en puntos del dibujo de 760 de ancho.
FORMAS = {
    'balcon': [(85, 716), (85, 700), (78, 686), (92, 670), (115, 662), (148, 662), (174, 672), (192, 690), (197, 702),
               (197, 716)],
    'escribe': [(422, 823), (430, 772), (455, 722), (488, 684), (692, 684), (716, 698), (760, 780), (760, 823)],
    'donde': [(470, 839), (470, 600), (760, 600), (760, 839)],
}
c = sys.argv[1].rstrip('/') + '/'
for nombre, forma in FORMAS.items():
    for tema in ('dia', 'noche'):
        cuerpo = np.array(Image.open(f'{c}tino-{nombre}-{tema}.webp').convert('RGBA')).astype(float)
        capa = np.array(Image.open(f'{c}tino-{nombre}-f-{tema}.webp').convert('RGBA')).astype(float)
        m = Image.new('L', (cuerpo.shape[1], cuerpo.shape[0]), 0)
        ImageDraw.Draw(m).polygon(forma, fill=255)
        m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))) / 255
        nueva = cuerpo.copy()
        nueva[..., 3] *= m
        # donde ya había capa manda esa: ahí está recortada con cuidado
        y = np.nonzero(capa[..., 3].max(1) > 128)[0][0] + 3
        nueva[y:] = capa[y:]
        x0 = min(p[0] for p in forma)
        nueva[:, :max(0, x0 - 12), 3] = 0  # motas sueltas del recorte viejo
        Image.fromarray(nueva.round().astype('uint8')).save(f'{c}tino-{nombre}-f-{tema}.webp', quality=92, method=6)
