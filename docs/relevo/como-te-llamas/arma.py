"""Arma la muestra de "¿Cómo te llamas?" con los estilos de verdad de la app.
Uso, desde la raíz: python3 docs/relevo/como-te-llamas/arma.py <carpeta de salida>"""
import base64, json, os, re, shutil, sys

AQUI = 'docs/relevo/como-te-llamas'
SALE = sys.argv[1]
VAN = 'reset base tokens iconos components modals themes a11y responsive identidad primer-uso aspecto botones-y-ventanas claro oscuro saludo nombre utils'.split()
PIEZAS = ('buttons', 'forms', 'atoms')
os.makedirs(SALE, exist_ok=True)


def lee(ruta):
    with open(ruta, encoding='utf-8') as f:
        return f.read()


def junta(ruta):
    css = re.sub(r'/\*.*?\*/', '', lee(ruta), flags=re.S)
    return re.sub(r"@import\s+'\./components/(\w+)\.css'\s*;", lambda m: junta(f'styles/components/{m[1]}.css') if m[1] in PIEZAS else '', css)


main = re.sub(r'/\*.*?\*/', '', lee('styles/main.css'), flags=re.S)
css = ''.join(re.findall(r'@layer [^;{]+;', main))
for archivo, capa in re.findall(r"@import '\./([\w/-]+)\.css'\s+layer\((\w+)\)", main):
    if archivo in VAN:
        css += f'@layer {capa}{{{junta(f"styles/{archivo}.css")}}}\n'
css = re.sub(r'\s+', ' ', css)
onest = base64.b64encode(open('assets/fonts/onest-variable.woff2', 'rb').read()).decode()
css += f"@font-face{{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,{onest}) format('woff2')}}"
# Solo los dibujos de esta ventana, al lado de la página.
for ruta in set(re.findall(r'\.\./assets/([\w/-]+\.webp)', css)):
    nombre = os.path.basename(ruta)
    if nombre in ('dia.webp', 'noche.webp', 'tino-mano.webp') or nombre.startswith('tino-balcon'):
        shutil.copy(f'assets/{ruta}', f'{SALE}/{nombre}')
css = re.sub(r'\.\./(?:\.\./)?assets/[\w/-]*?([\w-]+\.webp)', r'\1', css)
with open(f'{SALE}/app.css', 'w', encoding='utf-8') as f:
    f.write(css)

indice = lee('index.html')
simbolos = ''.join(re.search(rf'<symbol id="{i}".*?</symbol>', indice, re.S)[0] for i in ('i-check', 'i-aviso-sombrero', 'id-isotipo-metal', 'i-ruta-familia', 'i-ruta-telefono'))
simbolos += ''.join(re.search(rf'<linearGradient id="ruta-{i}-metal".*?</linearGradient>', indice, re.S)[0] for i in ('familia', 'telefono'))
logica = re.sub(r'/\*\*.*?\*/', '', lee('modules/infra/nombre-persona.js'), flags=re.S).replace('export ', '')
marco = lee(f'{AQUI}/marco.html').replace('<!--simbolos-->', simbolos).replace('/*nombre-persona*/', logica)
with open(f'{SALE}/marco.html', 'w', encoding='utf-8') as f:
    f.write(marco)
shutil.copy(f'{AQUI}/muestra.html', f'{SALE}/index.html')
print({n: os.path.getsize(f'{SALE}/{n}') for n in sorted(os.listdir(SALE))})
