# La oreja por dentro, el lápiz y el cuero del carriel de Tino, con la misma luz y textura del pelo (Esteban, 2026-12-31: la oreja "tiene un color
# plano", "mejorar el lápiz", el carriel "no parece" de cuero, "que todo conserve la misma línea gráfica"). Solo cambia el color: la forma queda igual.
# Va al final, después de mismo-color.py: python3 docs/relevo/tino/acabados.py canela salida dibujo.webp...
# Con capa de adelante: cuerpo.webp+capa.webp, y la capa toma el color del cuerpo.
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
mc = __import__('mismo-color')
hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
# sombra, medio y luz
OREJA = {'canela': ('843a22', 'c66c47', 'e89a72'), 'durazno': ('9c5732', 'd99561', 'efbd8f'), 'terracota': ('7f2a1a', 'bb4a2e', 'd97453')}
LAPIZ = {'pintura': ('8f4d14', 'd58a24', 'f0b850'), 'metal': ('6b5442', 'ab967f', 'dccfbd'), 'madera': ('b9793f', 'dea566', 'f3cb95')}
# el cuero del carriel, de la familia de la billetera pero más oscuro: así no se pierde con el pelo
CUERO = ('42241a', '7a4932', 'bd8462')
LENGUA = ('8c3a34', 'cb6a5e', 'efa392')
BOCA = {'donde': (325, 415, 400, 465), 'escribe': (368, 470, 422, 522), 'balcon': (380, 430, 455, 515), 'anota': (410, 380, 490, 460)}
PAPEL = ('b5834e', 'eccb9a', 'fbeacd')
LIBRETA = {'escribe': (430, 680, 760, 823), 'anota': (490, 515, 735, 750)}
OJOS = {'donde': (330, 180, 600, 370), 'escribe': (270, 220, 625, 420), 'balcon': (280, 180, 600, 400), 'anota': (370, 190, 610, 340)}
PUPILA = {'donde': ((421, 317, 22), (531, 327, 15)), 'escribe': ((441, 371, 36), (576, 385, 18)), 'balcon': ((401, 308, 36), (548, 295, 22)), 'anota': ((469, 298, 30), (569, 267, 18))}
BLANCO = ('c9a98a', 'f3e6d3', 'fffaf0')
NARIZ = ('2c110d', '64322a', 'a06a5c')
CORREA = {'donde': ((130, 420, 360, 612), (370, 680, 512, 748), (610, 523, 662, 604), (594, 764, 628, 818)), 'escribe': ((335, 520, 412, 712),),
          'balcon': ((285, 500, 410, 753),), 'anota': ((355, 520, 440, 650), (410, 440, 445, 520), (20, 640, 312, 880))}
TAPA = {'donde': ((519, 711), (662, 705), (683, 755), (680, 768), (650, 781), (542, 795), (530, 786), (522, 755))}
# el borde de la nariz, sobre la que ya tiene
BORDE = {'donde': ((567, 451), (588, 448), (608, 451), (613, 463), (609, 478), (599, 486), (586, 490), (575, 489), (572, 478), (568, 468)),
         'escribe': ((606, 543), (621, 540), (639, 544), (654, 551), (662, 565), (662, 572), (657, 582), (646, 592), (630, 596), (614, 596), (606, 585), (601, 566), (603, 551)),
         'balcon': ((619, 448), (631, 451), (645, 458), (659, 461), (669, 461), (666, 473), (656, 486), (645, 492), (634, 491), (626, 481), (619, 469), (618, 458)),
         'anota': ((630, 403), (641, 407), (655, 412), (669, 415), (682, 412), (684, 421), (680, 432), (669, 440), (655, 442), (645, 439), (636, 430), (629, 418))}
# de la goma a la punta, y medio ancho, en el dibujo de 760 de ancho
EJE = {'balcon': ((140, 291), (330, 75), 28), 'escribe': ((407, 587), (514, 767), 19), 'anota': ((380, 484), (547, 615), 20)}


def tono(q, tres, k):
    a, b, e = (hexa(z) * k for z in tres)
    q = np.clip(q, 0, 1)[..., None]
    return np.where(q < .5, a + (b - a) * q * 2, b + (e - b) * (q - .5) * 2)


def rayas(forma, largo, ancho, giro):
    r = nd.gaussian_filter(np.random.default_rng(7).normal(size=(1200, 1200)), (ancho, largo))
    r = nd.rotate(r, giro, reshape=False, mode='wrap')[:forma[0], :forma[1]]
    return r / r.std()


def oreja(g, tres, k):
    H, W = g.shape[:2]
    l, c, h = mc.lch(g[..., :3])
    s = (g[..., 3] > 200) & (h > 14) & (h < 43) & (c > 42) & (l > 36)
    s[:, W // 2:] = False
    s[int(H * .3):] = False
    n, t = nd.label(s)
    m = nd.binary_fill_holes(n == 1 + int(np.argmax(nd.sum(s, n, range(1, t + 1)))))
    m = nd.gaussian_filter(m.astype(float), 1.8) > .5
    d = nd.distance_transform_edt(m)
    y, x = np.nonzero(m)
    Y, X = np.mgrid[:H, :W]
    u, v = (X - x.min()) / np.ptp(x), (Y - y.min()) / np.ptp(y)
    # honda junto a la cabeza; la luz le llega de arriba, a la izquierda, como al resto
    q = np.clip(d / (d.max() * .7), 0, 1) ** .8 * .78 + .3 - .45 * np.clip(v * .7 + u * .5 - .35, 0, 1)
    q = nd.gaussian_filter(q, 2) + rayas((H, W), 4.5, .75, -62) * .04
    cont = np.median(g[(l < 22) & (g[..., 3] > 250)][:, :3], 0)
    base = np.median(g[m][:, :3], 0)
    # la orilla conserva la suavidad que ya tenía con el contorno
    w = np.clip(((g[..., :3] - cont) @ (base - cont)) / ((base - cont) @ (base - cont)), 0, 1)
    halo = ~m & (h > 46) & (l > 58)  # brillo suelto en la orilla: pasa a contorno
    w = nd.median_filter(np.where(d > 2, 1, np.where(halo, 0, w)), 5)
    w = np.where(d > 4, 1, nd.gaussian_filter(w, .7))[..., None]
    zona = nd.binary_dilation(m, iterations=5) & (nd.binary_dilation(m, iterations=3) | ~((h > 50) & (l > 30)) | halo)
    zona = zona[..., None]
    g[..., :3] = g[..., :3] * (1 - zona) + (cont * (1 - w) + tono(q, tres, k) * w) * zona


def lapiz(g, eje, goma, k):
    H, W = g.shape[:2]
    (x0, y0), (x1, y1), a = eje
    L = np.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / L, (y1 - y0) / L
    Y, X = np.mgrid[:H, :W]
    s = ((X - x0) * ux + (Y - y0) * uy) / L
    t = ((X - x0) * -uy + (Y - y0) * ux) / a
    if -uy * -1 + ux * -1 < 0:  # el lado de la luz es el de arriba a la izquierda
        t = -t
    l, c, h = mc.lch(g[..., :3])
    z = (g[..., 3] > 0) & (np.abs(t) < 1.05) & (s > -.12) & (s < 1.02)
    partes = (('pintura', LAPIZ['pintura'], (h > 64) & (s > .16) & ((c > 54) & (l > 40) | (c > 26) & (np.abs(t) < .8) & (l > np.where(s < .45, 50, 62)) & (s < .84))),
              ('goma', goma, (h < 45) & (c > 28) & (l > 36) & (s < .16)),
              ('metal', LAPIZ['metal'], (c < 21) & (l > 44) & (s < .34)),
              ('madera', LAPIZ['madera'], (l > 58) & (c > 14) & (s > .8) & (h > 50)))
    # tres caras, como un lápiz de verdad: con luz, media y en sombra
    q = .52 + .3 * mc.rampa(t, .12, .3) - .3 * mc.rampa(-t, .2, .38) - .16 * np.clip(np.abs(t) - .55, 0, 1)
    q = q + rayas((H, W), 9, .6, -np.degrees(np.arctan2(uy, ux))) * .035
    cont = np.median(g[(l < 22) & (g[..., 3] > 250)][:, :3], 0)
    usado = np.zeros((H, W), bool)
    for nombre, tres, sel in partes:
        m = sel & ~usado
        if nombre != 'metal':
            m = nd.binary_closing(m, iterations=1) & ~usado
        n, r = nd.label(m)
        for i, o in enumerate(nd.find_objects(n)):  # solo lo que cabe en el lápiz: lo demás es pelo, libreta o carriel
            v = n[o] == i + 1
            if v.sum() < 25 or (v & z[o]).sum() < .93 * v.sum():
                n[o][v] = 0
        m = n > 0
        usado |= m
        qq = q + (.1 if nombre == 'goma' else 0)
        if not m.any():
            continue
        # la orilla conserva la suavidad que ya tenía con el contorno
        w = np.clip((l - 17) / (np.percentile(l[m], 25) - 17), 0, 1)[..., None]
        m = (nd.binary_dilation(m, iterations=2) & (m | (l < 44)) & ~(usado & ~m))[..., None]
        g[..., :3] = g[..., :3] * (1 - m) + (cont * (1 - w) + tono(qq, tres, k) * w) * m


def cuero(g, nombre, k):
    H, W = g.shape[:2]
    l, c, h = mc.lch(g[..., :3])
    cont = np.median(g[(l < 22) & (g[..., 3] > 250)][:, :3], 0)
    Y, X = np.mgrid[:H, :W]
    caja = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in CORREA[nombre]:
        caja[y0:y1, x0:x1] = True
    tope = 21.3 if nombre == 'donde' else 17
    m = caja & (g[..., 3] > 200) & (nd.gaussian_filter(c, .8) < tope) & (l > 15) & (l < 62)
    m = nd.binary_opening(nd.median_filter(m, 5), iterations=1)
    n, r = nd.label(m)
    for i, o in enumerate(nd.find_objects(n)):
        if (n[o] == i + 1).sum() < 90:
            m[o] &= n[o] != i + 1
    tapa = np.zeros((H, W), bool)
    if nombre in TAPA:
        i = Image.new('L', (W, H))
        ImageDraw.Draw(i).polygon(TAPA[nombre], fill=255)
        tapa = nd.gaussian_filter(np.asarray(i) / 255., 2.2) > .5
        tapa &= ~nd.binary_dilation(m, iterations=5)
    # el filo gris que queda en la orilla también es cuero
    m |= nd.binary_dilation(m, iterations=7) & caja & (c < tope + 2) & (l > 23) & (l < 70)
    grano = np.random.default_rng(3).normal(size=(H, W))
    grano = nd.gaussian_filter(grano, .8) / .35 + nd.gaussian_filter(np.random.default_rng(4).normal(size=(H, W)), 2.2) / .13
    for z in (m, tapa):
        if not z.any():
            continue
        d = nd.distance_transform_edt(z)
        n, r = nd.label(z)
        for i in range(1, r + 1):
            p = n == i
            b = min(d[p].max(), 16)
            t = np.clip(d / b, 0, 1)
            y, x = np.nonzero(p)
            luz = np.clip(((X - x.min()) / max(np.ptp(x), 1) * .4 + (Y - y.min()) / max(np.ptp(y), 1) * .6), 0, 1)
            med = np.median(l[p])
            q = .2 + .36 * np.sin(t * np.pi / 2) + (.13 - .26 * luz) + (l - med) * .022 * (nombre != 'donde')
            if b > 14:  # la tapa: brillo suave atravesado, como el de la billetera
                q += .24 * np.exp(-((luz - .36) / .15) ** 2)
            q = nd.gaussian_filter(q, 1) + grano * .011
            # costura hundida, como la de la billetera
            if z is tapa:
                q = q - .16 * np.exp(-((d - 6) / 1.1) ** 2) + .1 * np.exp(-((d - 8.2) / 1.1) ** 2)
            w = np.clip(nd.gaussian_filter(p.astype(float), .8) * 1.1, 0, 1)[..., None] * nd.binary_dilation(p, iterations=2)[..., None]
            g[..., :3] = g[..., :3] * (1 - w) + tono(q, CUERO, k) * w


def lengua(g, nombre, k):
    H, W = g.shape[:2]
    l, c, h = mc.lch(g[..., :3])
    x0, y0, x1, y1 = BOCA[nombre]
    s = np.zeros((H, W), bool)
    s[y0:y1, x0:x1] = True
    s &= (h > 8) & (h < 44) & (c > 26) & (l > 33)
    n, t = nd.label(s)
    m = nd.binary_fill_holes(n == 1 + int(np.argmax(nd.sum(s, n, range(1, t + 1)))))
    m = nd.gaussian_filter(m.astype(float), 1) > .5
    cont = np.median(g[(l < 22) & (g[..., 3] > 250)][:, :3], 0)
    d = nd.distance_transform_edt(m)
    y, x = np.nonzero(m)
    Y, X = np.mgrid[:H, :W]
    u, v = (X - x.min()) / np.ptp(x), (Y - y.min()) / np.ptp(y)
    t = np.clip(d / (d.max() * .9), 0, 1)
    raya = np.clip((np.median(l[m]) - l) * .03, 0, .3) * (d > 2)  # el doblez que ya traía el dibujo
    q = nd.gaussian_filter(.16 + .5 * np.sin(t * np.pi / 2) + .16 * (.5 - u) + .1 * (v - .4) - raya, 1)
    col = tono(q, LENGUA, k)
    i = np.argmax(d * (1.2 - u))
    by, bx = np.unravel_index(i, d.shape)
    r = d.max()
    b = np.exp(-((X - bx + r * .1) / (r * .5)) ** 2 - ((Y - by + r * .25) / (r * .24)) ** 2)[..., None] * .5
    col = col * (1 - b) + np.array([255, 226, 214.]) * k * b
    w = np.clip(nd.gaussian_filter(m.astype(float), .8), 0, 1)[..., None]
    zona = nd.binary_dilation(m, iterations=3)[..., None]
    g[..., :3] = g[..., :3] * (1 - zona) + (cont * (1 - w) + col * w) * zona


def libreta(g, nombre, k):
    H, W = g.shape[:2]
    l, c, h = mc.lch(g[..., :3])
    x0, y0, x1, y1 = LIBRETA[nombre]
    caja = np.zeros((H, W), bool)
    caja[y0:y1, x0:x1] = True
    hoja = caja & (l > 50) & (h > 70) & (h < 125) & (c > 12) & (c < 44)
    n, t = nd.label(nd.binary_opening(hoja, iterations=2))
    m = n == 1 + int(np.argmax(nd.sum(hoja, n, range(1, t + 1))))
    m = nd.binary_dilation(nd.binary_closing(np.pad(m, 20), iterations=10)[20:-20, 20:-20], iterations=2)
    m &= (g[..., 3] > 200) & (l > 44) & (c < 48) & (h > 58)
    n, t = nd.label(m)
    m = n == 1 + int(np.argmax(nd.sum(m, n, range(1, t + 1))))
    y, x = np.nonzero(m)
    Y, X = np.mgrid[:H, :W]
    u, v = (X - x.min()) / np.ptp(x), (Y - y.min()) / np.ptp(y)
    fibra = nd.gaussian_filter(np.random.default_rng(5).normal(size=(H, W)), (.7, 2)) / .22 + nd.gaussian_filter(np.random.default_rng(6).normal(size=(H, W)), 5) / .055
    d = nd.distance_transform_edt(nd.binary_closing(np.pad(m, 9), iterations=6)[9:-9, 9:-9])
    q = .86 - .24 * (u * .35 + v * .65) - .34 * np.exp(-d / 5) + fibra * .02
    tinta = np.clip((nd.gaussian_filter(l, 6) - nd.gaussian_filter(l, .4) - 3) / 14, 0, 1) * (d > 5)  # lo que ya estaba escrito
    col = tono(nd.gaussian_filter(q, .7), PAPEL, k)
    col = col * (1 - tinta[..., None]) + hexa('7a5438') * k * tinta[..., None]
    w = np.clip(nd.gaussian_filter(m.astype(float), .7) * 1.08, 0, 1)[..., None] * m[..., None]
    g[..., :3] = g[..., :3] * (1 - w) + col * w
    canto = (caja & ~m & (l > 48) & (c < 40) & (h > 55))[..., None]  # las hojas de lado, del mismo papel
    canto = nd.gaussian_filter(canto.astype(float), (.6, .6, 0)) * canto
    g[..., :3] = g[..., :3] * (1 - canto) + g[..., :3] * np.array([.98, .91, .8]) * canto
    if nombre == 'anota':
        return
    # las argollas, del mismo metal del lápiz
    r = nd.binary_dilation(m, iterations=26) & caja & (c < 16) & (l > 50) & ~m
    n, t = nd.label(r)
    for i, o in enumerate(nd.find_objects(n)):
        p = n == i + 1
        if not 12 < p.sum() < 700:
            continue
        q = .5 + .5 * (.5 - (Y - o[0].start) / max(o[0].stop - o[0].start - 1, 1))
        g[p, :3] = (tono(q, LAPIZ['metal'], k) * .85 + g[..., :3] * .15)[p]


def ojos(g, nombre, k):
    H, W = g.shape[:2]
    l, c, h = mc.lch(g[..., :3])
    x0, y0, x1, y1 = OJOS[nombre]
    s = np.zeros((H, W), bool)
    s[y0:y1, x0:x1] = True
    s &= (l > 74) & (c < 14)
    n, t = nd.label(s)
    Y, X = np.mgrid[:H, :W]
    for i, a in enumerate(nd.sum(s, n, range(1, t + 1))):
        if a < 500:  # el brillo de la pupila queda como está
            continue
        p = n == i + 1
        ojo = nd.binary_fill_holes(nd.binary_closing(np.pad(p, 40), iterations=34)[40:-40, 40:-40] | p)
        d = nd.distance_transform_edt(ojo)
        y, x = np.nonzero(ojo)
        v = (Y - y.min()) / np.ptp(y)
        techo = np.where(ojo, np.cumsum(ojo, 0), 0)  # cuánto hay desde el párpado hacia abajo
        alto = np.ptp(y)
        q = .93 - .62 * np.exp(-(techo / (alto * .24)) ** 1.4) - .3 * np.exp(-d / (alto * .07)) - .12 * np.clip(v - .55, 0, 1)
        col = tono(nd.gaussian_filter(q, 1.2), BLANCO, k)
        cont = np.median(g[(l < 22) & (g[..., 3] > 250)][:, :3], 0)
        z = nd.binary_dilation(p, iterations=2)
        w = np.clip((l - 20) / (np.percentile(l[p], 30) - 20), 0, 1)
        w = np.where(z & (c < 26), w, 0)[..., None]
        z = (z & (c < 26))[..., None]
        g[..., :3] = g[..., :3] * (1 - z) + (cont * (1 - w) + col * w) * z
    # la pupila: luz café abajo, del lado contrario al brillo
    for cx, cy, r in PUPILA[nombre]:
        b = np.exp(-(((X - cx + r * .2) / (r * .5)) ** 2 + ((Y - cy - r * .34) / (r * .38)) ** 2)) * .62
        b = (b * np.clip((32 - l) / 6, 0, 1))[..., None]
        g[..., :3] = g[..., :3] * (1 - b) + hexa('a5603a') * k * b


def nariz(g, nombre, k):
    H, W = g.shape[:2]
    i = Image.new('L', (W * 4, H * 4))
    ImageDraw.Draw(i).polygon([(x * 4, y * 4) for x, y in BORDE[nombre]], fill=255)
    m = nd.gaussian_filter(np.asarray(i.resize((W, H), Image.BOX)) / 255., 2)
    m = np.clip((m - .5) / .5 * 1.6 + .5, 0, 1)
    y, x = np.nonzero(m > .5)
    cx, cy, a, b = (x.min() + x.max()) / 2, (y.min() + y.max()) / 2, np.ptp(x) / 2, np.ptp(y) / 2
    Y, X = np.mgrid[:H, :W]
    u, v = (X - cx) / a, (Y - cy) / b
    bola = np.sqrt(np.clip(1 - (u * u + v * v) * .8, 0, 1))  # redonda: clara al frente, oscura al darse vuelta
    q = .08 + .5 * bola + .24 * np.clip(-(u * .45 + v * .8), -1, 1)
    col = tono(nd.gaussian_filter(q, .8), NARIZ, k)
    brillo = np.exp(-(((u + .16) * .9 + (v + .5) * .35) / .34) ** 2 - ((v + .46) / .17) ** 2)[..., None] * .72
    col = col * (1 - brillo) + np.array([246, 214, 200.]) * k * brillo
    g[..., :3] = g[..., :3] * (1 - m[..., None]) + col * m[..., None]


if __name__ == '__main__':
    for grupo in sys.argv[3:]:
        caras = grupo.split('+')
        g = mc.lee(caras[0])
        k = .93 if 'noche' in caras[0] else 1
        tres = OREJA[sys.argv[1]]
        oreja(g, tres, k)
        for n in LIBRETA:
            if n in os.path.basename(caras[0]):
                libreta(g, n, k)
        for n, e in EJE.items():
            if n in os.path.basename(caras[0]):
                lapiz(g, e, tres, k)
        for n in CORREA:
            if n in os.path.basename(caras[0]):
                cuero(g, n, k)
                if n == 'anota':  # el fuelle, del mismo cuero claro que en el de la billetera
                    l, c, h = mc.lch(g[..., :3])
                    z = Image.new('L', l.shape[::-1])
                    ImageDraw.Draw(z).polygon(((243, 722), (262, 690), (301, 700), (301, 868), (170, 882), (212, 795)), fill=1)
                    z = np.asarray(z) * 1.
                    z = (z * mc.rampa(h, 62, 68) * mc.rampa(c, 38, 48) * mc.rampa(l, 30, 40))[..., None]
                    g[..., :3] = g[..., :3] * (1 - z) + tono((l - 34) / 46, ('8a4a1c', 'c67f3a', 'e9b06a'), k) * z
                nariz(g, n, k)
                ojos(g, n, k)
                lengua(g, n, k)
        for p in caras:
            r = mc.lee(p)
            r[..., :3] = g[..., :3]
            Image.fromarray(r.clip(0, 255).round().astype('uint8')).save(os.path.join(sys.argv[2], os.path.basename(p)), quality=92, method=6)
