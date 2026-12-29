"""El paisaje de la foto de Tino, con el mismo acabado que el: luz desde arriba a la izquierda, volumen y textura (381 D32).

Uso, desde la raiz: python3 docs/relevo/factura-al-final/perfil/paisaje.py <carpeta>
Lee <carpeta>/perfil-antes.png, perfil-despues.png y perfil-alfa.png (los deja pelaje.py) y escribe perfil-dia.png y perfil-tarde.png.
Pide numpy, scipy y pillow. A Tino no lo toca: solo cambia lo que va detras.
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

GRIS = np.array([.3, .59, .11])


def hexa(c):
    return np.array([int(c[k:k + 2], 16) for k in (0, 2, 4)], 'f4')


def suave(m, s):
    return nd.gaussian_filter(m.astype('f4'), s)


def dentro(c, m, s):
    """Suaviza el color sin salirse de su parte."""
    p = suave(m, s) + 1e-4
    return np.dstack([suave(c[..., k] * m, s) / p for k in range(3)])


def alumbrar(h, fuerza):
    gy, gx = np.gradient(h * fuerza)
    nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    return (gx * .55 + gy * .75 + .75) * nz / 1.195


def globo(m, tope):
    return np.sqrt(np.minimum(nd.distance_transform_edt(m), tope) / tope) * tope


def rampa(t, paradas):
    xs = [p for p, _ in paradas]
    return np.dstack([np.interp(t, xs, [hexa(c)[k] for _, c in paradas]) for k in range(3)])


TEMAS = {
    'dia': dict(cielo=[(0, '4a9fa0'), (.26, '8fcabb'), (.46, 'f3f1d2')], lejos='8fb8a6', piedra=('4d534e', 'd3c6a2'), musgo='7f9150',
                hoja=('1f4a35', '9cb257'), agua=('1f6d70', '8ccab4'), arena='dcbf85', escalera='fff3d2', luz=(1.03, 1.01, .95)),
    'tarde': dict(cielo=[(0, '2f7a70'), (.20, '8fbf9f'), (.36, 'f4d68c'), (.50, 'ffebb8')], lejos='9fae83', piedra=('4b4238', 'edbd77'), musgo='8a8540',
                  hoja=('17392c', 'a79a3f'), agua=('1d6a62', 'efd592'), arena='e2b468', escalera='fff0c4', luz=(1.05, 1.0, .9)),
}


def main():
    d = sys.argv[1]
    a = np.asarray(Image.open(f'{d}/perfil-antes.png').convert('RGB')).astype('f4')
    tino = np.asarray(Image.open(f'{d}/perfil-despues.png').convert('RGB')).astype('f4')
    alfa = np.asarray(Image.open(f'{d}/perfil-alfa.png').convert('L')).astype('f4') / 255
    n = a.shape[0]
    yy, xx = np.mgrid[:n, :n] / n * 1000
    # detras de Tino, el color de lo mas cercano: asi no queda halo
    i = nd.distance_transform_edt(nd.binary_dilation(alfa > .02, iterations=4), return_distances=False, return_indices=True)
    f = a[i[0], i[1]]
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    brillo = f @ GRIS

    azul = b - r > 45
    cielo = (yy < 470) & (azul | (brillo > 205)) & ~((xx > 640) & (xx < 925) & (yy > 175) & (b - r < 45))
    montes = (yy > 405) & (yy < 560) & azul & (brillo < 196) & (r > 112)
    cielo &= ~montes
    piedra = (xx > 585) & (xx < 938) & (yy > 130) & (yy < 468) & ~cielo
    piedra &= ~(montes & (xx > 915))
    piedra = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(piedra, iterations=4)), iterations=3)
    musgo = piedra & (g > r + 3) & (g - b > 16)
    escalera = piedra & (brillo > 172) & (xx > 779) & (xx < 866) & ~((xx > 838) & (yy > 284) & (yy < 385))
    cielo &= ~piedra
    arena = ~cielo & ~piedra & (r > g + 6) & (g > b + 14) & (brillo > 128)
    agua = ~cielo & ~piedra & ~montes & (yy > 515) & azul
    hoja = ~cielo & ~piedra & ~montes & ~arena & ~agua & (g > r) & (g - b > -12) & (yy > 440)
    lejos = ~(cielo | piedra | arena | agua | hoja)
    lejos = (lejos & (yy < 560)) | (montes & ~piedra)
    resto = ~(cielo | piedra | arena | agua | hoja | lejos)
    hoja |= resto

    azar = np.random.default_rng(7)
    ruido = lambda s: (lambda z: z / z.std())(nd.gaussian_filter(azar.standard_normal((n, n)).astype('f4'), s))
    copas = ruido(9) * 5 + ruido(4.5) * 2.4 + ruido(2.2) * .9
    vetas = ruido((26, 3)) * 2.6 + ruido((9, 1.6)) * 1.1 + ruido(12) * 2
    ondas = ruido((1.8, 22)) * .8 + ruido((1.2, 9)) * .35

    # cuanto alumbra el dibujo original dentro de cada parte, sin sus manchas duras
    def tono(m, s, x0, x1):
        v = suave(brillo * m, s) / (suave(m, s) + 1e-4)
        return np.clip((v - x0) / (x1 - x0), 0, 1)

    # la forma: la piedra es una sola masa redonda; los arboles, montones de copas
    masa = suave(globo(piedra, 190), 10) * 1.0
    lp = np.clip(alumbrar(masa + vetas * 1.3, .9), .12, 1.25)
    bosque = suave(globo(hoja, 34), 4) * .75 + suave(tono(hoja, 3, 95, 150), 3) * 13
    lh = np.clip(alumbrar(bosque + copas * 1.15, 1.0), .1, 1.25)

    for nombre, t in TEMAS.items():
        o = rampa(yy / 1000, t['cielo'])
        velo = np.exp(-((xx - 180) ** 2 / 2 / 260 ** 2 + (yy - 250) ** 2 / 2 / 200 ** 2))[..., None]
        o = o + (hexa('fff4d0') - o) * velo * .38
        capas = [(lejos, hexa(t['lejos']) * (.86 + .22 * tono(lejos, 6, 135, 190))[..., None])]
        prof = np.clip((yy - 520) / 480, 0, 1)
        c = hexa(t['agua'][1]) + (hexa(t['agua'][0]) - hexa(t['agua'][1])) * (np.clip(prof * 1.25 + .1 + ondas * .10 - tono(agua, 3, 150, 200) * .12, 0, 1))[..., None]
        orilla = np.exp(-nd.distance_transform_edt(agua) / 9)[..., None]
        capas.append((agua, c * (1 - .28 * orilla)))
        capas.append((arena, hexa(t['arena']) * np.clip(.82 + .30 * alumbrar(suave(globo(arena, 12), 2) + ruido(1.2) * .35, 1), .6, 1.12)[..., None]))
        k = np.clip(lp * .62 + tono(piedra, 3, 70, 135) * .32, 0, 1)[..., None]
        c = hexa(t['piedra'][0]) + (hexa(t['piedra'][1]) - hexa(t['piedra'][0])) * k
        mu = (suave(musgo, 2) * .78)[..., None]
        c = c * (1 - mu) + hexa(t['musgo']) * (.45 + .72 * np.clip(alumbrar(masa + copas * .9, .9), 0, 1.2))[..., None] * mu
        es = np.clip(suave(escalera, .9) * 1.15, 0, 1)[..., None]
        so = np.clip(suave(np.roll(escalera, (4, 4), (0, 1)), 2), 0, 1)[..., None]
        c = c * (1 - .45 * so) * (1 - es) + hexa(t['escalera']) * es
        capas.append((piedra, c))
        k = np.clip(lh * .66 + tono(hoja, 4, 95, 150) * .26 - .04, 0, 1)[..., None]
        c = hexa(t['hoja'][0]) + (hexa(t['hoja'][1]) - hexa(t['hoja'][0])) * k
        bruma = np.clip((700 - yy) / 300, 0, 1)[..., None] * .38
        capas.append((hoja, c * (1 - bruma) + hexa(t['lejos']) * bruma))
        for m, c in capas:
            p = np.clip(suave(m, 1.1), 0, 1)[..., None]
            o = o * (1 - p) + c * p
        o = o * np.array(t['luz'])
        # mas suave que Tino: un poco fuera de foco, y una sombra apenas detras de el
        o = np.dstack([suave(o[..., q], 1.5) for q in range(3)])
        o *= (1 - .22 * suave(alfa, 16))[..., None]
        w = alfa[..., None]
        tn = tino
        Image.fromarray((o * (1 - w) + tn * w).clip(0, 255).round().astype('uint8')).save(f'{d}/perfil-{nombre}.png')


main()
