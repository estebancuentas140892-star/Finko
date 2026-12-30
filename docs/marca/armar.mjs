/**
 * Arma el manual de marca: la página (en <carpeta>/project) y sus láminas en imagen.
 *   node docs/marca/armar.mjs <carpeta>
 * Los colores salen de styles/, para que nunca queden viejos.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { metalDe } from '../../scripts/metal-iconos.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '../..');
const salida = process.argv[2];
if (!salida) { console.error('Falta la carpeta: node docs/marca/armar.mjs <carpeta>'); process.exit(1); }
const P = resolve(salida, 'project');
const leer = r => readFileSync(join(RAIZ, r), 'utf8');
const poner = (r, t) => { mkdirSync(dirname(join(P, r)), { recursive: true }); writeFileSync(join(P, r), t); };
rmSync(P, { recursive: true, force: true });

// Los colores de la app: :root es el oscuro; el primer body.light-theme, el claro.
const bloque = (css, abre) => { const i = css.indexOf(abre); return css.slice(i + abre.length, css.indexOf('\n}', i)).replace(/\/\*[\s\S]*?\*\//g, ''); };
const oscuro = bloque(leer('styles/tokens.css'), ':root {');
const claro = bloque(leer('styles/themes.css'), 'body.light-theme {');
const mapa = css => Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const [O, C] = [mapa(oscuro), { ...mapa(oscuro), ...mapa(claro) }];
const color = (de, n) => { const v = de[n]; const r = v?.match(/^var\(--([\w-]+)\)$/); return r ? color(de, r[1]) : v; };

const PARTES = { gast: 'Día a día', fijos: 'Fijos', deudas: 'Deudas', presupuesto: 'Límites', fondo: 'Fondo', apartados: 'Reservas', metas: 'Metas', inversion: 'Guardado', tesoreria: 'Mis cuentas', movimientos: 'Movimientos', personales: 'Me deben', agenda: 'Calendario', analisis: 'Análisis', config: 'Ajustes', inicio: 'Inicio' };
const USOS = {
  'fk-brand-bosque': 'Verde del logo', 'fk-brand-girasol': 'Amarillo del logo', 'fk-brand-coral': 'Coral del logo',
  'fk-bg-base': 'Fondo de la app', 'fk-bg-surface': 'Tarjetas',
  'fk-text-primary': 'Títulos y cifras, sobre el fondo y las tarjetas', 'fk-text-secondary': 'Texto de apoyo, sobre el fondo y las tarjetas',
  'fk-success-text': 'Entra dinero o va bien', 'fk-warning-text': 'Cuidado', 'fk-danger-text': 'Vencido o eliminar',
  'fk-barra-aqui': 'Dorado: dónde estás', 'fk-barra-metal-2': 'Verde noche de la barra de abajo',
  ...Object.fromEntries(Object.entries(PARTES).flatMap(([id, n]) => [1, 2].map(k => [`fk-portada-${id}-${k}`, `${n}: ${k === 1 ? 'arriba' : 'abajo'} de su portada. Letra blanca encima`]))),
};
const faltan = Object.keys(USOS).filter(n => !/^(#|rgba?\()/.test(color(C, n) ?? '') || !/^(#|rgba?\()/.test(color(O, n) ?? color(C, n)));
if (faltan.length) { console.error('Ya no están en styles/:', faltan.join(', ')); process.exit(1); }
const estilo = (name, px, peso) => ({ name, fontSize: `${px}px`, lineHeight: 1.3, fontWeight: peso });
const tokens = {
  name: 'Finko', version: 1,
  color: { themes: [{ id: 'claro', name: 'Claro' }, { id: 'oscuro', name: 'Oscuro' }], tokens: Object.entries(USOS).map(([name, usage]) => ({ name, value: { claro: color(C, name), oscuro: color(O, name) ?? color(C, name) }, usage })) },
  type: {
    fonts: [{ family: 'Onest', file: 'fonts/onest-variable.woff2', weight: '100 900' }, { family: 'DM Mono', file: 'fonts/dm-mono-500.woff2', weight: '500' }],
    families: { onest: '"Onest", system-ui, sans-serif', factura: '"DM Mono", ui-monospace, monospace' },
    groups: [
      { name: 'En toda la app', family: 'onest', styles: [{ ...estilo('cifra', 44, 700), sample: '$1.350.000' }, { ...estilo('titulo', 26, 700), sample: '¿Dónde tienes tu dinero?' }, { ...estilo('texto', 16, 400), sample: 'Tu fondo alcanza para cubrirlo' }, { ...estilo('apoyo', 14, 400), sample: 'Incluye lo de tu fondo' }] },
      { name: 'Solo la factura', family: 'factura', styles: [{ ...estilo('factura', 16, 500), sample: 'TOTAL $50.000' }] },
    ],
  },
  spacing: { tokens: [2, 3, 4, 6].map((n, i) => ({ name: `fk-space-${n}`, value: O[`fk-space-${n}`], usage: ['Entre dos cosas que se tocan', 'Dentro de una pieza', 'Aire de una tarjeta', 'Entre grupos'][i] })) },
  radius: { tokens: [['sm', 'Hacia adentro, entre piezas juntas'], ['lg', 'Piezas medianas'], ['xl', 'Hacia afuera, en las tarjetas'], ['2xl', 'Portadas y ventanas']].map(([n, usage]) => ({ name: `fk-radius-${n}`, value: O[`fk-radius-${n}`], usage })) },
};
poner('tokens.json', JSON.stringify(tokens, null, 1));
poner('components/bundle.css', `/* De styles/tokens.css, styles/themes.css y docs/marca/piezas/estilo.css */\n:root{${oscuro}}\n[data-theme="claro"]{${claro}}\n${readFileSync(join(AQUI, 'piezas/estilo.css'), 'utf8')}`);

for (const f of ['onest-variable', 'dm-mono-500']) cpSync(join(RAIZ, `assets/fonts/${f}.woff2`), join(P, `fonts/${f}.woff2`), { recursive: true });
const copiar = (de, a) => cpSync(de, join(P, 'assets', a), { recursive: true });
copiar(join(RAIZ, 'assets/svg/identidad/isotipo-metal.svg'), 'Logo/isotipo-metal.svg');
for (const t of ['saluda', 'gaste', 'retire']) copiar(join(RAIZ, `assets/tino/tino-${t}.webp`), `Tino/tino-${t}.webp`);
// Los íconos no traen color: acá llevan el metal de día, para que se vean solos.
for (const i of ['mercado', 'cafe', 'bus', 'moto', 'salud', 'mascotas']) {
  const [a, b, c, d] = metalDe(i).dia;
  const metal = [['0', a], ['.3', b], ['.5', c], ['.7', d], ['1', c]].map(([x, h]) => `<stop offset="${x}" stop-color="${h}"/>`).join('');
  poner(`assets/Iconos/${i}.svg`, leer(`assets/svg/iconos/propios/${i}.svg`).replace('<path ', `<linearGradient id="m" gradientUnits="userSpaceOnUse" x1="2.2" y1="1.5" x2="21.8" y2="22.5">${metal}</linearGradient><path fill="url(#m)" `));
}
copiar(join(AQUI, 'imagenes'), 'Pantallas');

// En la página, los enlaces a los documentos van a GitHub.
const web = t => t.replace(/\]\((?:\.\.\/)+([^)]+)\)/g, '](https://github.com/estebancuentas140892-star/Finko/blob/main/docs/$1)');
const piezas = readdirSync(join(AQUI, 'piezas')).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
for (const n of piezas) {
  poner(`components/${n}/preview.html`, readFileSync(join(AQUI, `piezas/${n}.html`), 'utf8'));
  if (n !== 'Cover') poner(`components/${n}/README.md`, web(readFileSync(join(AQUI, `piezas/${n}.md`), 'utf8')));
}
const LEEME = readFileSync(join(AQUI, 'README.md'), 'utf8');
poner('README.md', web(LEEME.replace(/^# .*\n+/, '').replace(/## Las láminas[\s\S]*?(?=\n## )/, '')));

// El índice de la página. Si ya está publicada, se conserva lo que alguien haya cambiado allá.
poner('design-system.json', JSON.stringify({
  v: 3, layout: 'files', createdOnFiles: { v: 1, at: '2026-12-29T23:10:00Z' }, title: 'Finko · Manual de marca', namespace: 'Finko', libraries: [], sections: {},
  groups: ['Logo', 'Tino', 'Iconos', 'Pantallas'], assetGroups: Object.fromEntries(['Logo', 'Tino', 'Iconos', 'Pantallas'].map(n => [n, { name: n, tile: 'm', order: [], files: {} }])),
  blobs: {}, docs: { readme: 'project/README.md', sections: [] }, lastChange: { by: 'Claude', at: new Date().toISOString(), via: 'docs/marca/armar.mjs', note: 'Desde el repositorio' },
}, null, 1));
const USO = { Logo: 'El logo se usa tal cual, sin redibujarlo.', Tino: 'Los tres dibujos aprobados. Claude no los cambia.', Iconos: 'Seis de las categorías que están en la app.', Pantallas: 'Capturas con datos inventados. Las de Registrar y los lugares están en proceso.' };
for (const [n, t] of Object.entries(USO)) poner(`assets/${n}/README.md`, t);

// Las láminas en imagen, para verlas en GitHub sin abrir la página.
const { chromium } = createRequire(import.meta.url)('playwright');
const nav = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
mkdirSync(join(AQUI, 'laminas'), { recursive: true });
const caras = '@font-face{font-family:Onest;src:url(../../fonts/onest-variable.woff2);font-weight:100 900}@font-face{font-family:"DM Mono";src:url(../../fonts/dm-mono-500.woff2)}';
for (const [tema, ancho, donde] of [['claro', 960, join(AQUI, 'laminas')], ['oscuro', 960, join(salida, 'revisar')], ['claro', 390, join(salida, 'revisar')], ['oscuro', 320, join(salida, 'revisar')]]) {
  mkdirSync(donde, { recursive: true });
  const pag = await nav.newPage({ viewport: { width: ancho, height: 300 } });
  for (const n of piezas) {
    if (n === 'Cover' && ancho < 960) continue;
    const tmp = join(P, `components/${n}/_ver.html`);
    writeFileSync(tmp, `<!doctype html><html lang="es" data-theme="${tema}"><meta charset="utf-8"><style>${caras}</style><link rel="stylesheet" href="../bundle.css"><body>${readFileSync(join(P, `components/${n}/preview.html`), 'utf8')}`);
    await pag.goto(pathToFileURL(tmp).href);
    await pag.evaluate(() => document.fonts.ready);
    const m = await pag.evaluate(() => ({ alto: document.body.scrollHeight, sale: document.documentElement.scrollWidth - innerWidth, rotas: [...document.images].filter(i => !i.naturalWidth).length }));
    if (m.sale > 0 || m.rotas) console.error(`${n} (${tema}, ${ancho}): se sale ${m.sale} px, ${m.rotas} imágenes sin cargar`);
    if (tema === 'claro' && ancho === 960) console.log(n, m.alto);
    await pag.screenshot({ path: join(donde, donde.endsWith('laminas') ? `${n}.jpg` : `${n}-${tema}-${ancho}.jpg`), type: 'jpeg', quality: 80, fullPage: true });
    rmSync(tmp);
  }
}
await nav.close();
