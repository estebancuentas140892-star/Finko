"""Parte un Tino en dos capas para que la linea dorada pase entre ellas (regla de Astrid, 2026-12-28).

Uso, desde la raiz: python3 docs/relevo/tino/capas.py <pose> <dibujo.png de 2048 de ancho, sin fondo> <carpeta>
Pide numpy, scipy y pillow. Deja <pose>.webp (todo, con el cuerpo que sigue por debajo de la linea) y <pose>-f.webp
(solo lo que va por delante: el carriel, la mano o la libreta). Las dos miden lo mismo y van una encima de la otra.

No redibuja a Tino: le quita el contorno recto de abajo y alarga el cuerpo hacia abajo, donde lo tapa la linea.
"""
import importlib.util
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

# arriba y abajo: el contorno recto donde termina el cuerpo. fila: de donde se copia el cuerpo.
# huecos: donde se ve el cuerpo entre lo que va por delante, como [borde izquierdo, borde derecho]; cada borde es una
# lista de (y, x) sobre el contorno. panza: columna con el color del cuerpo que queda detras de la mano.
POSES = {'gaste': {'arriba': 1841, 'abajo': 1862, 'fila': 1838, 'panza': 1060, 'huecos': [
    [[(1760, 826.5), (1800, 825), (1844, 817), (1860, 811), (1864, 809)], [(1760, 838.5), (1785, 838), (1810, 841), (1830, 847.5), (1844, 855), (1852, 850), (1862, 844)]],
    [[(1760, 1014), (1785, 1030), (1810, 1040), (1844, 1047), (1859, 1049), (1864, 1049.5)], [(1760, 1400), (1864, 1400)]]]},
    'balcon': {'arriba': 1939, 'abajo': 1956, 'fila': 1934, 'panza': 650, 'huecos': [
        [[(1900, 5), (1920, 5), (1934, 5), (1944, 5), (1956, 5)], [(1900, 236), (1918, 237), (1936, 239.5), (1945, 242.5), (1956, 246.5)]],
        [[(1900, 578), (1920, 591), (1935, 591), (1942, 593), (1956, 593)], [(1900, 2048), (1956, 2048)]]]},
    # por delante va la libreta; el dibujo mide 2048 x 2218
    'escribe': {'arriba': 2112, 'abajo': 2136, 'fila': 2127, 'panza': 650, 'huecos': [
        [[(2112, -5), (2118, -5), (2124, 3), (2130, 3), (2136, 3)], [(2112, 1140), (2122, 1141), (2128, 1144), (2132, 1146.5), (2136, 1148)]]]}}


def main():
    pose, entrada, carpeta = sys.argv[1:4]
    p = POSES[pose]
    a = np.array(Image.open(entrada).convert('RGBA')).astype(float)
    alto, ancho = a.shape[:2]
    x, y = np.arange(ancho)[None, :] + .5, np.arange(alto)
    hueco = np.zeros((alto, ancho))
    for izq, der in p['huecos']:
        i = np.interp(y, *zip(*izq))[:, None]
        d = np.interp(y, *zip(*der))[:, None]
        hueco = np.maximum(hueco, np.clip(x - i + .5, 0, 1) * np.clip(d - x + .5, 0, 1))
    # el cuerpo, alargado
    fila = a[p['fila']].copy()
    detras = slice(int(p['huecos'][0][1][4][1]) + 15, p['panza'])
    fila[detras] = a[p['fila'], p['panza']]
    izq = int(p['huecos'][0][0][2][1])
    fila[:izq + 12] = a[p['fila'], izq + 14] * (np.arange(izq + 12) > izq - 30)[:, None]
    # lo que va por delante: todo menos el cuerpo que se ve en los huecos
    banda = ((y >= p['arriba']) & (y < p['abajo']))[:, None]
    delante = a[..., 3] / 255 * np.where(banda, 1 - hueco, 1)
    todo = a.copy()
    b = y >= p['arriba']
    k = delante[b][..., None]
    fa = fila[None, :, 3:] / 255 * (1 - k)
    alfa = k + fa
    todo[b, :, :3] = np.where(alfa > 0, (a[b][..., :3] * k + fila[None, :, :3] * fa) / np.maximum(alfa, 1e-6), 0)
    todo[b, :, 3] = alfa[..., 0] * 255
    im = Image.fromarray(todo.round().clip(0, 255).astype('uint8'))
    caja = Image.fromarray(a.astype('uint8')).getbbox()
    receta = importlib.util.spec_from_file_location('luz', 'scripts/tino-luz.py')
    luz = importlib.util.module_from_spec(receta)
    receta.loader.exec_module(luz)
    luz.CAFE_NARANJA.add(pose)  # llega con el cafe mas anaranjado
    im = luz.con_luz(im.crop(caja), pose)
    im.resize((760, round(im.height * 760 / im.width)), Image.LANCZOS).save(f'{carpeta}/{pose}.webp', quality=80, alpha_quality=80, method=6)
    # la capa de adelante, recortada de la misma imagen ya con pelo y luz
    w = Image.open(f'{carpeta}/{pose}.webp').convert('RGBA')
    m = np.where((y >= p['arriba'] - 40)[:, None], a[..., 3] / 255 * np.where((y < p['abajo'])[:, None], 1 - hueco, 1), 0)
    m = Image.fromarray((m * 255).astype('uint8')).crop(caja).resize(w.size, Image.LANCZOS)
    f = np.array(w)
    f[..., 3] = np.minimum(f[..., 3], np.array(m))
    # el filo, del cafe del contorno: que no se le pegue el color de la panza
    m = np.array(m)
    lleno = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 9) > 128, iterations=4))[9:-9, 9:-9]
    filo = ~nd.binary_erosion(lleno, iterations=2, border_value=1) & (m > 0) & (np.arange(w.height)[:, None] > w.height - (caja[3] - p['arriba'] + 34) * w.height / (caja[3] - caja[1]))
    f[filo, :3] = np.minimum(f[filo, :3], (56, 20, 10))
    f[f[..., 3] == 0] = 0
    Image.fromarray(f).save(f'{carpeta}/{pose}-f.webp', quality=90, method=6)
    print(pose, w.size, 'linea al', round((caja[3] - p['arriba']) / (caja[3] - caja[1]) * 100, 2), '% de abajo')


main()
