#!/usr/bin/env python3
"""
sync-sprite.py - Regenera el sprite <symbol> de index.html desde la
biblioteca assets/svg/ (ADR 026, BR.2).

assets/svg/ es la fuente de verdad de diseno; el sprite de index.html es
un artefacto derivado. El script:

  0. Normaliza el envoltorio tipico de un export crudo de Adobe Illustrator
     ANTES de validar (BR.5): declaracion XML, id="Capa_1", version,
     comentario del generador, xlink:href -> href, IDs de degradado
     genericos (linear-gradient1...) y un <g> bare envolviendo los paths.
     Si el archivo cambia, se reescribe de vuelta en assets/svg/ (la
     biblioteca sigue siendo la fuente de verdad; el guardarrail byte a
     byte de sprite-sync.test.js sigue valido porque compara contra el
     archivo YA normalizado en disco). No toca fill/stroke/data-fullcolor
     (decision humana, README 6b) ni una <image> incrustada (se rechaza
     con ErrorRecurso explicito, nunca se borra en silencio).
  1. Recorre iconos/{secciones,simbolos,utilitarios} (prefijo i-),
     iconos/categorias (prefijo c-), iconos/propios (prefijo p-, ADR 319), logos/** en cualquier subcarpeta
     (prefijo b-), decoracion/ (prefijo d-, formas organicas del ADR
     033 D3: viewBox propio, sin roles centinela, fill="currentColor")
     e ilustraciones/ (prefijo il-, DV.2d/ADR 033 D3: viewBox propio
     120x120, color solo por rol: currentColor o var(--fk-*), nunca
     un valor absoluto) e identidad/ (prefijo id-, ADR 103: la marca
     propia de Finko, viewBox propio y siempre a color con
     data-fullcolor="true") y comprobante/ (prefijo cmp-, GAS.C: las
     piezas del comprobante de gasto, con las reglas de ilustraciones/ y
     sus roles var(--fk-cmp-*)).
  2. Excluye los archivos con data-placeholder="true" (recurso aun sin
     disenar): el fallback de iniciales los cubre mientras tanto.
  3. Convierte los colores centinela de Illustrator a los 3 roles finales
     (README seccion 7) y valida el estandar tecnico (seccion 4): raiz
     limpia, solo path/circle/rect/line, sin transform/clase/estilo.
  4. Un archivo que no cumple el estandar (ej. export crudo de Illustrator
     a medio pulir) NO bloquea la corrida completa: se excluye del sprite
     como si fuera plantilla y se reporta como error de ese recurso
     puntual (README: "nada se rompe" mientras se itera en Illustrator).
     El sync SI se detiene sin escribir nada cuando eso implicaria borrar
     de forma silenciosa un simbolo que ya estaba publicado (proteccion
     de produccion): ahi hay que arreglar el archivo o retirar su fila de
     catalogo antes de seguir.
  5. Reescribe el bloque entre los marcadores de index.html preservando
     el orden historico de los ids ya publicados (reemplazar un archivo
     produce el menor diff posible) y agregando los nuevos al final.

Uso: python scripts/sync-sprite.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SVG_ROOT = ROOT / 'assets' / 'svg'
INDEX_HTML = ROOT / 'index.html'

MARCADOR_INICIO = (
    '<!-- INICIO bloque generado por scripts/sync-sprite.py (BR.2). '
    'No editar a mano: sobrescribir el .svg en assets/svg/ y correr el script. -->'
)
MARCADOR_FIN = '<!-- FIN bloque generado por scripts/sync-sprite.py -->'

# Carpetas de iconos/ (prefijo i- salvo categorias, que usa c-, y propios, p-). Cualquier
# subcarpeta de logos/ usa b- sin importar el nombre (organizacion humana,
# README seccion 2).
CARPETAS_ICONOS = {
    'secciones': 'i-',
    'simbolos': 'i-',
    'utilitarios': 'i-',
    'categorias': 'c-',
    'propios': 'p-',
}

# Un recurso puede cambiar de nombre de archivo sin perder su lugar en el
# sprite (BR.2 normaliza gemini.svg, antes googlegemini.svg). Este mapa
# {id nuevo: id anterior} solo sirve para PRESERVAR POSICION en la corrida
# que sigue al rename; el id que se escribe siempre sale del archivo actual.
ID_ANTERIOR = {
    'b-gemini': 'b-googlegemini',
}

ETIQUETAS_PROHIBIDAS = {
    'g', 'defs', 'clippath', 'mask', 'filter', 'text', 'image', 'style',
    'lineargradient', 'radialgradient', 'symbol', 'use', 'title', 'desc',
    'foreignobject',
}
PRIMITIVAS_PERMITIDAS = {'path', 'circle', 'rect', 'line'}
# Un logo a color (data-fullcolor) puede traer degradados: se permite el set
# ampliado, pero se sigue bloqueando lo peligroso o no reproducible por <use>
# (script, foreignObject, image, text, filtros, mascaras).
ETIQUETAS_FULLCOLOR = {
    'path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse',
    'g', 'defs', 'lineargradient', 'radialgradient', 'stop', 'pattern', 'use',
}
ATRIBUTOS_PROHIBIDOS_RAIZ = {'width', 'height', 'id', 'class', 'style'}

RE_TAG = re.compile(r'<([a-zA-Z][\w-]*)')
RE_ATTR = re.compile(r'([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"')
RE_ROOT = re.compile(r'^<svg\b([^>]*)>([\s\S]*)</svg>$')
RE_DECIMALES_LARGOS = re.compile(r'\d+\.\d{3,}')

# ── Normalizacion de exports crudos de Illustrator (BR.5) ──────────────────
RE_XML_DECL = re.compile(r'^\s*<\?xml[^>]*\?>\s*')
RE_COMMENT = re.compile(r'<!--.*?-->', re.DOTALL)
RE_XLINK_HREF = re.compile(r'\bxlink:href=')
RE_XMLNS_XLINK = re.compile(r'\s+xmlns:xlink="[^"]*"')
RE_SVG_OPEN = re.compile(r'^<svg\b([^>]*)>')
# Nombres que Adobe Illustrator asigna por defecto a los degradados: en
# ingles (linear-gradient, linear-gradient1, radial-gradient2...) o en
# espanol si la app esta en ese idioma (Degradado_sin_nombre_120, con
# espacios convertidos a guion bajo porque un id no admite espacios). Nunca
# son unicos entre dos logos, a diferencia de un id ya prefijado a mano
# (ej. bbog-g0), que la normalizacion deja intacto.
RE_GRADIENT_ID_ILLUSTRATOR = re.compile(
    r'^(?:(?:linear|radial)-gradient\d*|Degradado_sin_nombre_\d+)$', re.IGNORECASE
)
ATRIBUTOS_ILLUSTRATOR_A_QUITAR = ('id', 'version')
# `data-name` es la etiqueta de capa de Illustrator (util solo dentro del
# programa); no aporta nada al SVG final y no es un atributo de presentacion.
RE_DATA_NAME = re.compile(r'\s+data-name="[^"]*"')


class ErrorProduccion(Exception):
    """Borraria un simbolo ya publicado: el sync se detiene sin escribir nada."""


class ErrorRecurso(Exception):
    """Un archivo puntual no cumple el estandar: se excluye del sprite, no aborta la corrida."""


def prefijo_de(ruta_relativa: Path):
    partes = ruta_relativa.parts
    if partes[0] == 'logos':
        return 'b-'
    if partes[0] == 'decoracion':
        return 'd-'
    if partes[0] == 'ilustraciones':
        return 'il-'
    if partes[0] == 'identidad':
        return 'id-'
    if partes[0] == 'comprobante':
        return 'cmp-'
    if partes[0] == 'iconos' and len(partes) >= 2 and partes[1] in CARPETAS_ICONOS:
        return CARPETAS_ICONOS[partes[1]]
    return None


def es_plantilla(contenido: str) -> bool:
    primer_tag = contenido.split('>', 1)[0]
    return 'data-placeholder="true"' in primer_tag


def descubrir_archivos():
    """Devuelve (candidatos, colisiones, n_plantillas).

    candidatos = {id: (ruta, contenido_crudo)} para ids sin colision.
    colisiones = {id: [rutas]} para ids con mas de un archivo fuente.
    """
    por_id = {}
    n_plantillas = 0
    for ruta in sorted(SVG_ROOT.rglob('*.svg')):
        rel = ruta.relative_to(SVG_ROOT)
        prefijo = prefijo_de(rel)
        if prefijo is None:
            continue
        contenido = ruta.read_text(encoding='utf-8').strip()
        if es_plantilla(contenido):
            n_plantillas += 1
            continue
        id_symbol = prefijo + ruta.stem
        por_id.setdefault(id_symbol, []).append((rel, contenido))

    candidatos = {}
    colisiones = {}
    for id_symbol, entradas in por_id.items():
        if len(entradas) > 1:
            colisiones[id_symbol] = [rel for rel, _ in entradas]
        else:
            candidatos[id_symbol] = entradas[0]
    return candidatos, colisiones, n_plantillas


def _normalizar_atributos_raiz(m: re.Match, notas: list) -> str:
    attrs_str = m.group(1)
    atributos = dict(RE_ATTR.findall(attrs_str))
    quitados = [a for a in ATRIBUTOS_ILLUSTRATOR_A_QUITAR if a in atributos]
    for a in quitados:
        atributos.pop(a, None)
    if quitados:
        notas.append(f'atributo(s) de Illustrator removidos de la raiz: {", ".join(quitados)}')
    nuevos_attrs = ''.join(f' {k}="{v}"' for k, v in atributos.items())
    return f'<svg{nuevos_attrs}>'


def _renombrar_gradientes_illustrator(stem: str, cuerpo: str, notas: list) -> str:
    """IDs de degradado por defecto de Illustrator (linear-gradient,
    linear-gradient1...) no son unicos entre logos: se reescriben con el
    stem del propio archivo como espacio de nombres (linear-gradient1 ->
    <stem>-g1). Determinista e idempotente: un id ya prefijado a mano
    (ej. bbog-g0) no matchea el patron y queda intacto.
    """
    vistos = []
    for id_actual in re.findall(r'<(?:linear|radial)Gradient\b[^>]*\bid="([^"]+)"', cuerpo, re.IGNORECASE):
        if RE_GRADIENT_ID_ILLUSTRATOR.match(id_actual) and id_actual not in vistos:
            vistos.append(id_actual)
    if not vistos:
        return cuerpo
    for i, id_viejo in enumerate(vistos):
        id_nuevo = f'{stem}-g{i}'
        cuerpo = re.sub(rf'id="{re.escape(id_viejo)}"', f'id="{id_nuevo}"', cuerpo)
        cuerpo = re.sub(rf'url\(#{re.escape(id_viejo)}\)', f'url(#{id_nuevo})', cuerpo)
        cuerpo = re.sub(rf'href="#{re.escape(id_viejo)}"', f'href="#{id_nuevo}"', cuerpo)
    notas.append(f'IDs de degradado genericos de Illustrator renombrados con el prefijo "{stem}-g*"')
    return cuerpo


def _desenvolver_g_final(cuerpo: str, notas: list) -> str:
    """Un <g> bare (sin transform/class/style) envolviendo el bloque final de
    elementos es habitual en un export crudo de Illustrator y no aporta nada
    al symbol final (el patron ya establecido en la biblioteca son paths
    sueltos). Se desenvuelve solo si no hay <g> anidados dentro."""
    nuevo = re.sub(r'<g>((?:(?!<g[ >]).)*)</g>\s*$', r'\1', cuerpo, count=1, flags=re.DOTALL)
    if nuevo != cuerpo:
        notas.append('<g> envolvente sin atributos desenvuelto')
    return nuevo


def normalizar_export_illustrator(stem: str, contenido: str, notas: list) -> str:
    """Limpia el envoltorio tipico de un export crudo de Adobe Illustrator
    ANTES de validar contra el estandar (BR.5): declaracion XML, id="Capa_1",
    version, comentario del generador, xlink:href, <g> envolvente e IDs de
    degradado genericos. Deliberadamente NO toca fill/stroke/data-fullcolor
    (decision humana, README 6b) ni una <image> incrustada (sigue siendo un
    ErrorRecurso explicito en validar_y_convertir: una capa de calco
    olvidada no se borra en silencio).
    """
    contenido = RE_XML_DECL.sub('', contenido, count=1)
    if RE_COMMENT.search(contenido):
        contenido = RE_COMMENT.sub('', contenido)
        notas.append('comentario(s) de Illustrator removidos')
    if RE_XLINK_HREF.search(contenido):
        contenido = RE_XLINK_HREF.sub('href=', contenido)
        notas.append('xlink:href normalizado a href')
    contenido = RE_XMLNS_XLINK.sub('', contenido)
    if RE_DATA_NAME.search(contenido):
        contenido = RE_DATA_NAME.sub('', contenido)
        notas.append('atributo(s) data-name (etiqueta de capa de Illustrator) removidos')
    contenido = contenido.strip()

    m_open = RE_SVG_OPEN.match(contenido)
    if m_open:
        nuevo_open = _normalizar_atributos_raiz(m_open, notas)
        if nuevo_open != m_open.group(0):
            contenido = contenido[:m_open.start()] + nuevo_open + contenido[m_open.end():]

    m_root = RE_ROOT.match(contenido)
    if m_root:
        attrs_raiz, cuerpo = m_root.groups()
        atributos = dict(RE_ATTR.findall(attrs_raiz))
        if atributos.get('data-fullcolor') == 'true':
            cuerpo_nuevo = _renombrar_gradientes_illustrator(stem, cuerpo, notas)
            cuerpo_nuevo = _desenvolver_g_final(cuerpo_nuevo, notas)
            if cuerpo_nuevo != cuerpo:
                contenido = f'<svg{attrs_raiz}>{cuerpo_nuevo}</svg>'

    return re.sub(r'>\s+<', '><', contenido).strip()


def _convertir_centinela(id_symbol: str, cuerpo: str, es_logo: bool) -> str:
    if es_logo:
        # Silueta monocroma: cualquier fill autoral (menos none/currentColor)
        # pasa a currentColor; el color real vive en el catalogo (MARCAS /
        # BANCOS_CO), nunca en el archivo.
        def _fill_a_currentcolor(m):
            valor = m.group(1)
            if valor.lower() in ('none', 'currentcolor'):
                return m.group(0)
            return 'fill="currentColor"'

        cuerpo = re.sub(r'fill="([^"]*)"', _fill_a_currentcolor, cuerpo)
        return cuerpo

    # Iconos: los 3 roles centinela de la seccion 7 del README.
    # Trazo: negro sentinela -> elemento desnudo, sin atributos de color
    # (grosor y color los pone la clase CSS .icon).
    cuerpo = re.sub(
        r'\s*fill="none"\s*stroke="#000000"(\s*stroke-width="[^"]*")?',
        '', cuerpo, flags=re.IGNORECASE,
    )
    cuerpo = re.sub(
        r'\s*stroke="#000000"(\s*stroke-width="[^"]*")?',
        '', cuerpo, flags=re.IGNORECASE,
    )
    # Cuerpo duotono: cian sentinela -> currentColor al 22%.
    cuerpo = re.sub(r'fill="#00FFFF"', 'fill="currentColor" fill-opacity=".22"', cuerpo, flags=re.IGNORECASE)
    # Chispa: magenta sentinela -> variable de acento encendible por contexto.
    cuerpo = re.sub(r'fill="#FF00FF"', 'fill="var(--fk-icon-dot, currentColor)"', cuerpo, flags=re.IGNORECASE)
    return cuerpo


def _validar_fullcolor(id_symbol: str, cuerpo: str, advertencias: list) -> str:
    """Valida un logo a color (data-fullcolor) sin convertir sus colores.

    Permite degradados (defs/linearGradient/stop) ademas de las primitivas, y
    conserva el cuerpo tal cual para que la biblioteca y el sprite queden
    identicos byte a byte (el guardarrail vigila esa igualdad).

    Regla de autonomia total: todo elemento pintable debe declarar `fill` y
    `stroke` explicitos. La clase CSS `.icon` de la app pone
    `fill:none; stroke:currentColor; stroke-width:2.35` en el <svg> anfitrion
    y esas propiedades SE HEREDAN hacia adentro del <use>: un elemento sin
    `stroke` propio recibe un contorno del color `texto` de la teja (asi
    aparecio el contorno blanco en Banco de Bogota y el morado que se comia
    el acento rosa de Nequi, 2026-07-05), y uno sin `fill` propio desaparece.
    El atributo de presentacion en el elemento gana a la herencia y neutraliza
    el problema de raiz.
    """
    if re.search(r'<image\b', cuerpo, re.IGNORECASE):
        raise ErrorRecurso(
            f'{id_symbol}: <image> incrustada. Illustrator suele dejar una capa de calco/'
            f'referencia sin ocultar antes de exportar: ocultala o borrala en el artboard y '
            f'reexporta (una imagen rasterizada no es un logo vectorial reproducible por <use>)'
        )
    for etiqueta in RE_TAG.findall(cuerpo):
        nombre = etiqueta.lower()
        if nombre not in ETIQUETAS_FULLCOLOR:
            raise ErrorRecurso(
                f'{id_symbol}: elemento <{etiqueta}> no permitido ni en logo a color '
                f'(peligroso o no reproducible por <use>)'
            )
    for m in re.finditer(r'<(path|circle|rect|line|polygon|polyline|ellipse)\b([^>]*)>', cuerpo, re.IGNORECASE):
        etiqueta, attrs = m.group(1), m.group(2)
        for atributo in ('fill', 'stroke'):
            if not re.search(rf'\b{atributo}\s*=', attrs):
                raise ErrorRecurso(
                    f'{id_symbol}: <{etiqueta}> sin {atributo} explicito; en un logo a color todo '
                    f'elemento pintable debe declarar fill y stroke (ej. stroke="none") o hereda '
                    f'el contorno de la clase CSS .icon a traves del <use>'
                )
    if 'transform=' in cuerpo:
        raise ErrorRecurso(f'{id_symbol}: transform no permitido (coordenadas deben venir "horneadas")')
    if re.search(r'\bclass\s*=', cuerpo) or re.search(r'\bstyle\s*=', cuerpo):
        raise ErrorRecurso(f'{id_symbol}: class/style no permitidos (usar atributos de presentacion, ej. stop-color)')
    if RE_DECIMALES_LARGOS.search(cuerpo):
        advertencias.append(f'{id_symbol}: coordenadas con mas de 2 decimales')
    return cuerpo


# Un bloque <metadata> no dibuja nada: lo agregan Illustrator y las
# herramientas que estampan la procedencia de un archivo (C2PA) al copiarlo.
# Se ignora al validar y al comparar con el sprite (sprite-sync.test.js); el
# archivo en disco no se reescribe.
RE_METADATA = re.compile(r'<metadata\b[\s\S]*?</metadata>')


def sin_metadatos(contenido: str) -> str:
    return RE_METADATA.sub('', contenido)


def validar_y_convertir(id_symbol: str, contenido: str, advertencias: list) -> tuple:
    contenido = sin_metadatos(contenido)
    m = RE_ROOT.match(contenido)
    if not m:
        raise ErrorRecurso(f'{id_symbol}: no tiene la forma <svg ...>...</svg> esperada (revisar export)')
    attrs_raiz, cuerpo = m.groups()
    atributos = dict(RE_ATTR.findall(attrs_raiz))

    es_decor = id_symbol.startswith('d-')
    # El comprobante de gasto (GAS.C) sigue las reglas de ilustraciones/:
    # viewBox propio y cada color es un rol var(--fk-cmp-*).
    es_ilustracion = id_symbol.startswith(('il-', 'cmp-'))
    es_identidad = id_symbol.startswith('id-')
    viewbox = atributos.get('viewBox')
    if not viewbox:
        raise ErrorRecurso(f'{id_symbol}: viewBox debe estar declarado')
    if not (es_decor or es_ilustracion or es_identidad) and viewbox != '0 0 24 24':
        raise ErrorRecurso(f'{id_symbol}: viewBox debe ser "0 0 24 24"')
    prohibidos = ATRIBUTOS_PROHIBIDOS_RAIZ & atributos.keys()
    if prohibidos:
        raise ErrorRecurso(f'{id_symbol}: atributo(s) prohibido(s) en la raiz: {", ".join(sorted(prohibidos))}')
    if '<!--' in cuerpo:
        raise ErrorRecurso(f'{id_symbol}: comentarios solo se permiten en plantillas (data-placeholder)')

    # Logo de marca a color (data-fullcolor="true"): excepcion deliberada a la
    # silueta monocroma de ADR 025 para marcas cuya identidad ES el color
    # (ej. Bancolombia: bandera roja/amarilla/azul sobre blanco; Banco de
    # Bogota: remolino con degradados sobre azul). El archivo es autonomo: trae
    # sus propios fills, su fondo y sus <defs>/degradados, y su teja de catalogo
    # se pinta del color de ese fondo. El sync lo conserva tal cual, sin
    # convertir colores; valida forma con el set ampliado (permite degradados)
    # y verifica que los IDs de gradiente sean unicos en todo el sprite.
    if atributos.get('data-fullcolor') == 'true':
        return _validar_fullcolor(id_symbol, cuerpo, advertencias), viewbox
    # La marca propia (ADR 103) no cambia con el tema: sus colores son los
    # del isotipo, nunca un rol de CSS.
    if es_identidad:
        raise ErrorRecurso(f'{id_symbol}: la identidad va siempre a color (data-fullcolor="true")')

    for etiqueta in RE_TAG.findall(cuerpo):
        nombre = etiqueta.lower()
        if nombre in ETIQUETAS_PROHIBIDAS:
            raise ErrorRecurso(f'{id_symbol}: elemento prohibido <{etiqueta}>')
        if nombre not in PRIMITIVAS_PERMITIDAS:
            raise ErrorRecurso(f'{id_symbol}: elemento no permitido <{etiqueta}> (solo path/circle/rect/line)')

    if 'transform=' in cuerpo:
        raise ErrorRecurso(f'{id_symbol}: transform no permitido (coordenadas deben venir "horneadas")')
    if re.search(r'\bclass\s*=', cuerpo) or re.search(r'\bstyle\s*=', cuerpo):
        raise ErrorRecurso(f'{id_symbol}: class/style no permitidos (solo atributos de presentacion)')

    es_logo = id_symbol.startswith('b-')

    if es_decor:
        # Forma decorativa (ADR 033 D3): fill="currentColor" ya puesto a mano
        # por diseno, sin roles centinela que convertir (no es icono ni logo).
        # El dominio la tine en runtime via CSS (.decor, currentColor).
        colores = {v.lower() for v in re.findall(r'fill="([^"]*)"', cuerpo)} - {'currentcolor', 'none'}
        if colores:
            raise ErrorRecurso(
                f'{id_symbol}: color(es) propio(s) en el archivo ({", ".join(sorted(colores))}); '
                f'las formas decorativas son fill="currentColor", el color lo pone el dominio via CSS'
            )
    elif es_ilustracion:
        # Ilustracion spot (ADR 033 D3, DV.2d): retirucula 120, color solo por
        # rol para sobrevivir a ambos temas. A diferencia de decoracion/, una
        # ilustracion puede tener mas de un rol de color (varios --fk-*), no
        # solo currentColor, porque compone varias formas con jerarquia propia.
        for valor in re.findall(r'fill="([^"]*)"', cuerpo):
            v = valor.strip().lower()
            if v in ('none', 'currentcolor'):
                continue
            # El respaldo puede ser otro rol (`var(--fk-a, var(--fk-b))`, como
            # la estrella de il-insignia): la regla anterior cortaba en el
            # primer ")" y rechazaba un archivo valido, lo que dejaba el sync
            # parado para todo el sprite.
            if re.match(r'^var\(--fk-[\w-]+(?:,\s*(?:var\(--fk-[\w-]+\)|[^()]*))?\)$', valor.strip(), re.IGNORECASE):
                continue
            raise ErrorRecurso(
                f'{id_symbol}: fill="{valor}" no es un rol valido; usar currentColor '
                f'o var(--fk-*) (nunca un color absoluto, README seccion 2.2)'
            )
    else:
        cuerpo = _convertir_centinela(id_symbol, cuerpo, es_logo)
        if es_logo:
            colores = {v.lower() for v in re.findall(r'fill="([^"]*)"', cuerpo)} - {'currentcolor', 'none'}
            if colores:
                raise ErrorRecurso(
                    f'{id_symbol}: color(es) propio(s) en el archivo ({", ".join(sorted(colores))}); '
                    f'los logos son silueta monocroma (fill="currentColor"), el color vive en el catalogo'
                )
        else:
            n_elementos = len(RE_TAG.findall(cuerpo))
            if n_elementos > 6:
                advertencias.append(f'{id_symbol}: {n_elementos} elementos (guia: maximo ~6)')
            peso = len(cuerpo.encode('utf-8'))
            if peso > 1024:
                advertencias.append(f'{id_symbol}: {peso} bytes (guia: ~1 KB)')
    if RE_DECIMALES_LARGOS.search(cuerpo):
        advertencias.append(f'{id_symbol}: coordenadas con mas de 2 decimales')

    return cuerpo, viewbox


def separar_defs(id_symbol: str, cuerpo: str) -> tuple:
    """(defs, dibujo) de un icono propio; en los demas, el cuerpo va entero."""
    m = re.match(r'(<defs>.*?</defs>)(.*)$', cuerpo, re.DOTALL) if id_symbol.startswith('p-') else None
    return m.groups() if m else ('', cuerpo)


def orden_actual_del_sprite() -> list:
    html = INDEX_HTML.read_text(encoding='utf-8')
    inicio = html.index(MARCADOR_INICIO)
    fin = html.index(MARCADOR_FIN)
    return re.findall(r'<symbol id="([\w-]+)"', html[inicio:fin])


def orden_final(ids_actuales: set, orden_previo: list) -> list:
    """Preserva el orden historico; aborta si un id publicado desaparece."""
    orden = []
    vistos = set()
    id_actual_por_anterior = {v: k for k, v in ID_ANTERIOR.items()}

    for id_previo in orden_previo:
        id_actual = id_actual_por_anterior.get(id_previo, id_previo)
        if id_actual in vistos:
            continue
        if id_actual not in ids_actuales:
            raise ErrorProduccion(
                f'"{id_previo}" esta publicado en el sprite pero ya no hay un archivo valido que '
                f'lo genere: se perderia silenciosamente. Arregla el archivo en assets/svg/ o, si el '
                f'recurso se retiro a proposito, borra su fila de catalogo primero.'
            )
        orden.append(id_actual)
        vistos.add(id_actual)

    orden.extend(sorted(id_ for id_ in ids_actuales if id_ not in vistos))
    return orden


def main():
    if not SVG_ROOT.is_dir():
        print(f'No existe {SVG_ROOT}', file=sys.stderr)
        return 1

    orden_previo = orden_actual_del_sprite()
    candidatos, colisiones, n_plantillas = descubrir_archivos()

    errores = []
    advertencias = []
    normalizaciones = []
    cuerpos = {}
    viewboxes = {}
    for id_symbol, (rel, contenido) in sorted(candidatos.items()):
        notas = []
        contenido_normalizado = normalizar_export_illustrator(rel.stem, contenido, notas)
        if notas:
            (SVG_ROOT / rel).write_text(contenido_normalizado, encoding='utf-8', newline='\n')
            normalizaciones.append(f'{rel}: {"; ".join(notas)}')
        try:
            cuerpos[id_symbol], viewboxes[id_symbol] = validar_y_convertir(id_symbol, contenido_normalizado, advertencias)
        except ErrorRecurso as e:
            errores.append(f'{rel}: {e}')

    for id_symbol, rutas in sorted(colisiones.items()):
        errores.append(f'"{id_symbol}": colision de id entre {" vs ".join(str(r) for r in rutas)}')

    # Los logos a color con degradados traen sus <defs id="..."> dentro del
    # symbol. Como el sprite es un unico documento, esos IDs deben ser unicos en
    # todo el sprite (dos logos con el mismo id de gradiente se pisarian). Se
    # exige el prefijo del propio id de symbol como espacio de nombres.
    ids_internos = {}
    for id_symbol, cuerpo in cuerpos.items():
        for interno in re.findall(r'\bid="([^"]+)"', cuerpo):
            ids_internos.setdefault(interno, []).append(id_symbol)
    for interno, duenos in sorted(ids_internos.items()):
        if len(duenos) > 1:
            errores.append(
                f'id interno "{interno}" repetido en {", ".join(sorted(duenos))}: '
                f'prefija cada uno con el slug de su symbol para evitar colisiones en el sprite'
            )

    try:
        orden = orden_final(set(cuerpos), orden_previo)
    except ErrorProduccion as e:
        print(f'ERROR: {e}', file=sys.stderr)
        return 1

    # Los degradados de un icono propio (ADR 322) van fuera de su symbol: un
    # <use> copia todo lo que hay adentro, y con quince categorias a la vista
    # eran cientos de elementos de mas por toque en un celular limitado.
    bloque_nuevo = '\n'.join(
        f'    {defs}<symbol id="{id_}" viewBox="{viewboxes[id_]}">{dibujo}</symbol>'
        for id_ in orden
        for defs, dibujo in [separar_defs(id_, cuerpos[id_])]
    )

    html = INDEX_HTML.read_text(encoding='utf-8')
    inicio = html.index(MARCADOR_INICIO) + len(MARCADOR_INICIO)
    fin = html.index(MARCADOR_FIN)
    nuevo_html = (
        html[:inicio] + '\n'
        + bloque_nuevo + '\n'
        + '    ' + html[fin:]
    )

    cambio = nuevo_html != html
    if cambio:
        INDEX_HTML.write_text(nuevo_html, encoding='utf-8', newline='\n')

    print(f'Simbolos publicados: {len(orden)}')
    print(f'Plantillas excluidas: {n_plantillas}')
    print('index.html actualizado.' if cambio else 'index.html ya estaba sincronizado (sin cambios).')
    if normalizaciones:
        print(f'\nArchivos normalizados en assets/svg/ ({len(normalizaciones)}):')
        for n in normalizaciones:
            print(f'  - {n}')
    if errores:
        print(f'\nRecursos excluidos por error ({len(errores)}):')
        for e in errores:
            print(f'  - {e}')
    if advertencias:
        print(f'\nAdvertencias ({len(advertencias)}):')
        for a in advertencias:
            print(f'  - {a}')

    return 0


if __name__ == '__main__':
    sys.exit(main())
