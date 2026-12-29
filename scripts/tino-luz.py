"""Le pone luz, volumen y pelo a un dibujo plano de Tino (ADR 325).

Uso: lo llama scripts/tino.mjs con el dibujo pintado sin fondo, la imagen de
salida y su ancho. Pide numpy, scipy y pillow.

Cómo: las líneas oscuras separan las partes; cada parte se infla como un globo
y se alumbra desde arriba a la izquierda. No mueve ni redibuja nada.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy import sparse
from scipy.sparse.linalg import spsolve

MARGEN = 40
CAFE = ['944e24', '783d1e', '6e381c', '7f401d', '8a4722']
PANZA = ['f6b571', 'd6985e', 'cc9a6e', 'f2b362', 'c98650', 'e5a767']
LINEA = np.array([62, 26, 15])
GRIS = np.array([.3, .59, .11])

# Lo que comparte color con Tino y no tiene pelo: desde qué parte del ancho y del alto.
SIN_PELO = {'tino-meta-cumplida': (.59, 0), 'tino-sembrar': (.50, .80), 'tino-ataja': (.62, 0)}

# Dibujos con las líneas en negro: se pintan del café de los demás.
LINEA_NEGRA = {'tino-festeja', 'tino-oreja', 'tino-melena'}

# Dibujos con el café más anaranjado: se llevan al de los demás.
CAFE_NARANJA = {'tino-carriel', 'tino-cafe', 'tino-antojo', 'tino-gaste'}


def suave(m, s):
    return nd.gaussian_filter(m.astype('f4'), s)


def inflar(parte, paso=3):
    """Altura de cada parte como si fuera un globo: cero en el borde, alta al centro."""
    alto, ancho = parte.shape
    chica = Image.fromarray((parte * 255).astype('uint8')).resize((ancho // paso, alto // paso), Image.BOX)
    m = np.pad(np.asarray(chica) > 140, 1)
    n = m.sum()
    num = -np.ones(m.shape, int)
    num[m] = np.arange(n)
    y, x = np.nonzero(m)
    filas, cols = [], []
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        vecino = num[y + dy, x + dx]
        ok = vecino >= 0
        filas.append(num[y, x][ok])
        cols.append(vecino[ok])
    filas, cols = np.concatenate(filas), np.concatenate(cols)
    a = sparse.csc_matrix((-np.ones(len(filas)), (filas, cols)), (n, n)) + sparse.eye(n, format='csc') * 4
    h = np.zeros(m.shape)
    h[m] = np.sqrt(np.maximum(spsolve(a, np.ones(n)) * 2, 0))
    h = h[1:-1, 1:-1]
    return nd.zoom(h, (alto / h.shape[0], ancho / h.shape[1]), order=1) * paso


def hebras(forma, semilla, giro=0):
    """Ruido alargado: las hebras del pelo, derechas o inclinadas."""
    alto, ancho = forma
    lado = int(np.hypot(alto, ancho)) + 20 if giro else 0
    r = np.random.default_rng(semilla).standard_normal((lado, lado) if giro else forma).astype('f4')
    r = nd.gaussian_filter(r, (5, .7))
    if giro:
        r = nd.rotate(r, giro, reshape=False, order=1)
        r = r[(lado - alto) // 2:, (lado - ancho) // 2:][:alto, :ancho]
    return r / r.std()


def con_luz(imagen, nombre):
    a = np.asarray(imagen.convert('RGBA')).astype('f4') / 255
    alfa = np.pad(a[..., 3], MARGEN)
    color = np.pad(a[..., :3], ((MARGEN, MARGEN), (MARGEN, MARGEN), (0, 0)))
    figura = alfa > .5
    i = nd.distance_transform_edt(alfa < .98, return_distances=False, return_indices=True)
    color = color[i[0], i[1]]
    if nombre in LINEA_NEGRA:
        negro = (color @ GRIS)[..., None] < 26 / 255
        color = np.where(negro, np.maximum(color, LINEA / 255), color)
    if nombre in CAFE_NARANJA:
        r, g, b = (color[..., k] * 255 for k in range(3))
        naranja = (r > 95) & (r - g > 60) & (g < 92) & (b < 38)
        color = np.where(naranja[..., None], color * [.93, 1.055, 1.4], color)
    rgb = color * 255
    brillo = rgb @ GRIS

    # 1. Las partes: líneas, pelo café, panza y papel
    linea = figura & ((np.linalg.norm(rgb - LINEA, axis=-1) < 24) | (brillo < 22))

    def cerca(tonos, limite):
        d = [np.linalg.norm(rgb - [int(t[k:k + 2], 16) for k in (0, 2, 4)], axis=-1) for t in tonos]
        return figura & ~linea & (np.min(d, axis=0) < limite)

    cafe, panza = cerca(CAFE, 16), cerca(PANZA, 18)
    if nombre in SIN_PELO:
        x0, y0 = SIN_PELO[nombre]
        fuera = np.zeros(figura.shape, bool)
        fuera[MARGEN + int(y0 * imagen.height):, MARGEN + int(x0 * imagen.width):] = True
        cafe, panza = cafe & ~fuera, panza & ~fuera
    papel = figura & (rgb.min(-1) > 165) & (rgb.max(-1) - rgb.min(-1) < 75)

    # 2. Los dos tonos planos de cada parte se funden en uno que cambia de a poco
    base = color.copy()
    for m in (cafe, panza):
        peso = suave(m, 13) + 1e-5
        for k in range(3):
            base[..., k] = np.where(m, suave(color[..., k] * m, 13) / peso, base[..., k])

    # 3. Las líneas, un poco más delgadas y del color de lo que tocan. Ojos y bigotes quedan igual
    gruesa = nd.binary_dilation(nd.binary_opening(linea, iterations=9), iterations=10) & linea
    limpio = figura & ~nd.binary_dilation(linea, iterations=2)
    j = nd.distance_transform_edt(~limpio, return_distances=False, return_indices=True)
    relleno = np.stack([suave(base[j[0], j[1], k], 1) for k in range(3)], -1)
    distancia = suave(nd.distance_transform_edt(linea | ~figura) - nd.distance_transform_edt(~linea), .9)
    nucleo = nd.binary_dilation(nd.binary_opening(linea, iterations=4), iterations=5) & linea & ~gruesa
    trazo = np.clip((distancia - suave(nucleo * 2., 3)) * .8 + .6, 0, 1)
    vecino = np.stack([suave(relleno[..., k], 6) for k in range(3)], -1)
    mezcla = (~gruesa)[..., None] * .6
    tinta = np.where(linea[..., None], base, LINEA / 255)
    tinta = tinta * (1 - mezcla) + np.minimum(vecino * [.34, .25, .24], .36) * mezcla
    junto = nd.binary_dilation(linea, iterations=2)
    base = np.where(junto[..., None], relleno * (1 - trazo[..., None]) + tinta * trazo[..., None], base)
    trazo = np.where(junto, trazo, 0)
    lleno = figura & (trazo < .5)

    # 4. El relieve y hacia dónde mira cada punto
    h = 1.15 * np.minimum(suave(inflar(figura & ~linea), 3), 90) + .55 * suave(inflar(figura), 8)
    h = suave(h, 3.5)
    gy, gx = np.gradient(h)
    nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    nx, ny = -gx * nz, -gy * nz

    def luz(x, y, z):
        n = np.sqrt(x * x + y * y + z * z)
        return (nx * x + ny * y + nz * z) / n

    difusa = np.clip(luz(-.55, -.75, .75) * .5 + .5, 0, 1) ** 1.5
    sombra = .60 + .52 * difusa
    sombra = sombra * (1 + .16 * np.clip((h - suave(h, 28)) / 26, -1, .6))
    # El papel y el vidrio casi no se abomban: sus renglones no hacen sombra
    p = suave(papel, 2) * .65
    sombra = sombra * (1 - p) + p

    # 5. Sombras cálidas, luces doradas, pelo y un filo de luz a la derecha
    t = np.clip((sombra - .55) / .7, 0, 1)[..., None]
    tono = np.array([.93, .84, .90]) * (1 - t) + np.array([1.09, 1.04, .94]) * t
    gris = (base @ GRIS)[..., None]
    vivo = np.clip(gris + (base - gris) * 1.05, 0, 1) ** .97
    plano = (np.clip(1 - suave(trazo, .6), 0, 1) * figura)[..., None]
    o = vivo * sombra[..., None] * tono * plano + base * (1 - plano)
    lado = np.clip(suave(nx * 1.4 + .5, 10), 0, 1)
    pelo = hebras(figura.shape, 3) * (1 - lado) + hebras(figura.shape, 4, 28) * lado
    o *= (1 + .075 * np.clip(pelo, -2, 2) * suave(cafe | panza, 2) * (.6 + .8 * difusa))[..., None]
    reflejo = np.clip(luz(-.42, -.62, 1.1), 0, 1) ** 12 * .07 * np.where(cafe | panza, 1, .8)
    o += (reflejo * lleno)[..., None] * [1, .93, .80]
    filo = np.clip((1 - nz) * np.clip(luz(.9, -.15, -.05), 0, 1) * 1.5, 0, 1) ** 1.6 * .6
    o += (filo * lleno)[..., None] * [1., .74, .36]
    tope = o.max(-1, keepdims=True)
    o *= np.where(tope > .86, .86 + .14 * np.tanh((tope - .86) / .3), tope) / np.maximum(tope, 1e-4)
    ojos = suave(figura & (brillo > 247), 1.2)[..., None]
    o = o * (1 - ojos) + np.clip(.90 + .12 * difusa, 0, 1)[..., None] * ojos

    salida = (np.dstack([np.clip(o, 0, 1), alfa]) * 255 + .5).astype('uint8')
    return Image.fromarray(salida[MARGEN:-MARGEN, MARGEN:-MARGEN])


if __name__ == '__main__':
    entrada, destino, ancho = sys.argv[1], sys.argv[2], int(sys.argv[3])
    imagen = con_luz(Image.open(entrada), os.path.splitext(os.path.basename(entrada))[0])
    imagen = imagen.resize((ancho, round(imagen.height * ancho / imagen.width)), Image.LANCZOS)
    imagen.save(destino, quality=80, alpha_quality=80, method=6)
