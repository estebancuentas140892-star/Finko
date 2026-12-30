/**
 * lienzo.mjs - arma una página de "Finko · Rediseño" con la app de verdad.
 *
 * Cada ventana es un archivo de scripts/lienzo/ que dice qué toca la persona.
 * De ahí salen, listos para subir: los tableros por grupos (en claro y, a su
 * derecha, en oscuro), "Tócalo" y las sugerencias, cada una con hoy y el cambio.
 * Cómo se usa: docs/relevo/lienzo-al-dia.md.
 *
 *   pnpm run lienzo <carpeta> <ventana>     ej.: pnpm run lienzo ~/lienzo primera-impresion
 *
 * Si en `<carpeta>/project/canvas.json` está el índice del lienzo, cambia ahí
 * solo esa página. Las notas "Cambios" no las toca.
 *
 * Una ventana trae `grupos` (con `pasos`) y `sugerencias`. Un paso:
 * - id, titulo, dice : cómo se llama y qué pasa.
 * - antes  : lo que toca la persona, desde un Finko recién instalado.
 * - foco   : deja el teclado abierto.
 * - toca   : { selector: id del paso al que lleva } en "Tócalo".
 * - mejora : número de la error que lo explica.
 * - ancho, alto, letra : otro tamaño de celular.
 * Un error va en `sugerencias`: `hoy` (id de un paso, o uno propio), `antes` (el cambio),
 * `porque`, `estado` ('lista' o 'propuesta') y `otra: true` si el cambio ya
 * está programado en la copia que dice FK_OTRA. Con `opciones` (nombre, dice,
 * `antes` o `estilo`), se ven hoy y todas, y la primera es la recomendada.
 * `resuelta: true` la saca del lienzo sin cambiar el número de las demás.
 * `contraste` y `estilo` (CSS de una muestra) sirven en pasos y sugerencias.
 *
 * Con `--sugerencias` al final arma solo las sugerencias y deja "Hoy" como está.
 *
 * Variables:
 *   CHROMIUM=<ruta>   otro navegador ya instalado
 *   FK_OTRA=<ruta>    copia del repositorio con los cambios sin publicar
 */

import { chromium } from '@playwright/test';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { asentar, cacheName, HOY, levantarServidor, TELEFONO } from './capturas.mjs';

const TEMAS = [['light', 'claro'], ['dark', 'oscuro']];
const ESTADOS = { lista: 'Ya programado, falta publicarlo', propuesta: 'Propuesta: decides tú' };
/** La letra de Finko ya está subida al lienzo. */
const LETRA = '/_blob/0e66619a8cdf59660c3deef7cc9a995a';
const PAPEL = {
  claro: { fondo: '#E9ECE6', tinta: '#17201D', apoyo: '#4A554F' },
  oscuro: { fondo: '#16211D', tinta: '#EEF3F0', apoyo: '#B4C0BA' },
};
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ── CAPTURAS ─────────────────────────────────────────────────────

async function sacar(navegador, url, ventana, paso, tema, archivo) {
  const ancho = paso.ancho ?? TELEFONO.viewport.width;
  const alto = paso.alto ?? TELEFONO.viewport.height;
  const contexto = await navegador.newContext({
    ...TELEFONO, baseURL: url, viewport: { width: ancho, height: alto }, deviceScaleFactor: 1.5, colorScheme: tema, serviceWorkers: 'block',
    ...(paso.contraste && { forcedColors: 'active' }),
  });
  await contexto.addInitScript((t) => { try { localStorage.setItem('fk_theme', t); } catch { /* about:blank */ } }, tema);
  const page = await contexto.newPage();
  page.setDefaultTimeout(8_000);
  page.setDefaultNavigationTimeout(30_000);
  try {
    await page.clock.setFixedTime(HOY);
    await page.goto('/');
    await page.locator(ventana.listo).waitFor();
    if (paso.letra > 100) await page.addStyleTag({ content: `html { font-size: ${paso.letra}% !important; }` });
    if (paso.estilo) await page.addStyleTag({ content: paso.estilo });
    if (paso.antes) await paso.antes(page);
    await asentar(page, paso.foco);
    await page.screenshot({ path: archivo, animations: 'disabled', caret: 'hide', quality: 74 });
    const zonas = [];
    for (const [selector, va] of Object.entries(paso.toca ?? {})) {
      const caja = await page.locator(`${selector}:visible`).first().boundingBox();
      zonas.push({ va, x: Math.round(caja.x), y: Math.round(caja.y), w: Math.round(caja.width), h: Math.round(caja.height) });
    }
    return zonas;
  } finally {
    await contexto.close();
  }
}

// ── TABLEROS ─────────────────────────────────────────────────────

const telefono = (src, alt, { ancho = 393, alto = 873 } = {}) =>
  `<img src="${src}" width="${ancho}" height="${alto}" alt="${esc(alt)}" style="display: block; width: ${ancho}px; height: ${alto}px; border-radius: 32px; box-shadow: 0 10px 30px rgba(0,0,0,.28)">`;

/** Una captura no se mueve: donde la casilla falta por marcar, encima va la mano apretando (`mano: true` en el paso). */
const MANO = 'mano-aprieta';
const conMano = (paso, tema, tel) => (paso.mano ? `<div style="position: relative; width: 393px; height: 873px; overflow: hidden; border-radius: 32px">${tel}${laMano(tema)}</div>` : tel);
const laMano = (tema) => `<img src="${MANO}-${tema}.webp" alt="La mano de Tino aprieta la casilla y suelta" width="389" height="80" style="position: absolute; left: 2px; top: 649px; width: 389px; height: 80px; max-width: none; clip-path: inset(9px 316px 9px 8px)">`;

const caja = ({ fondo, tinta }, w, dentro) =>
  `<div style="box-sizing: border-box; width: ${w}px; padding: 48px; background: ${fondo}; color: ${tinta}; font-family: Onest, 'Helvetica Neue', Arial, sans-serif">${dentro}</div>`;

function tableroGrupo(grupo, tema, img) {
  const p = PAPEL[tema];
  // Más de ocho celulares bajan a otro renglón: se lee de corrido, sin irse tan lejos.
  const renglon = grupo.pasos.slice(0, 8);
  const w = renglon.reduce((s, x) => s + (x.ancho ?? 393), 0) + 56 * (renglon.length - 1) + 96;
  // Cada celular lleva su número (4.7), para nombrarlo al corregir.
  const apartado = /^\d+/.exec(grupo.titulo)?.[0];
  const numero = (i) => (apartado ? `${apartado}.${i + 1} ` : '');
  const columnas = grupo.pasos.map((x, i) => {
    const ancho = x.ancho ?? 393;
    return `
<div style="width: ${ancho}px; display: flex; flex-direction: column; gap: 18px">
<div style="min-height: 72px; display: flex; align-items: flex-end; font-size: 28px; line-height: 36px; font-weight: 700">${numero(i)}${esc(x.titulo)}</div>
${conMano(x, tema, telefono(img(x.id, tema), `${x.titulo}. ${x.dice}`, x))}
<div style="font-size: 22px; line-height: 31px; color: ${p.apoyo}">${esc(x.dice)}</div>${x.mejora ? `
<div style="align-self: flex-start; padding: 8px 16px; border-radius: 18px; background: #F9DE9C; color: #573500; font-size: 20px; line-height: 26px; font-weight: 700">Mira la falla ${x.mejora}</div>` : ''}
</div>`;
  }).join('');
  return { w, html: caja(p, w, `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 72px 56px">${columnas}
</div>`) };
}

function tableroSugerencia(s, n, img) {
  const p = PAPEL.claro;
  const ancho = s.ancho ?? 393;
  const n1 = s.columnas ?? 2;
  const w = n1 * ancho + 56 * (n1 - 1) + 96;
  const lado = (titulo, color, src, dice = '', medida = s) => `
<div style="width: ${ancho}px; display: flex; flex-direction: column; gap: 18px">
<div style="align-self: flex-start; padding: 6px 18px; border-radius: 20px; background: ${color}; color: #FFFFFF; font-size: 24px; line-height: 32px; font-weight: 700">${titulo}</div>
${telefono(src, `${s.titulo}: ${titulo}`, medida)}${dice && `
<div style="font-size: 22px; line-height: 31px; color: ${p.apoyo}">${esc(dice)}</div>`}
</div>`;
  const hoy = typeof s.hoy === 'string' ? img(s.hoy, 'claro') : img(`s${n}-hoy`, 'claro');
  const cambios = s.opciones?.map((o, i) => lado(`${o.nombre}${i || s.escogida ? '' : ' (recomendada)'}`, i && !s.escogida ? '#7A4700' : '#184E40', img(`s${n}-${i}`, 'claro'), o.dice, { ...s, ...o })).join('')
    ?? lado('Mi propuesta', '#184E40', img(`s${n}-cambio`, 'claro'));
  return { w, html: caja(p, w, `<div style="min-height: 84px; font-size: 34px; line-height: 42px; font-weight: 800">${n}. ${esc(s.titulo)}</div>
<div style="display: flex; flex-wrap: wrap; gap: 40px 56px; margin-top: 20px">${lado('Lo que falla', '#55615B', hoy, s.diceHoy)}${cambios}
</div>
<div style="min-height: 128px; margin-top: 24px; font-size: 23px; line-height: 32px">${esc(s.porque)}</div>
<div style="margin-top: 16px; font-size: 21px; line-height: 28px; font-weight: 700; color: ${s.estado === 'lista' ? '#184E40' : '#7A4700'}">${ESTADOS[s.estado]}</div>`) };
}

const documento = (titulo, html, w, h, clase = '') => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
@font-face{font-family:Onest;src:url(${LETRA}) format('woff2');font-weight:400 800;font-display:swap}
body{margin:0}
a{color:inherit}a:hover{color:inherit}
</style>
</helmet>
${html}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
${clase || 'renderVals() {\nreturn {};\n}'}
}
</script>
</body>
</html>
`;

/** El teléfono que se toca: cada pantalla es una captura, y las zonas son los botones de verdad. */
function tableroTocar(todos, zonas, img) {
  // Solo las pantallas a las que se llega tocando desde la primera.
  const llega = new Set([todos[0].id]);
  for (const id of llega) for (const z of zonas[id] ?? []) llega.add(z.va);
  const pasos = todos.filter((x) => llega.has(x.id));
  const datos = Object.fromEntries(pasos.map((x) => [x.id, {
    titulo: x.titulo, dice: x.dice, zonas: zonas[x.id] ?? [],
  }]));
  // Una etiqueta por imagen: el lienzo no encuentra un archivo si su ruta sale del código.
  const fotos = pasos.flatMap((x, i) => ['claro', 'oscuro'].map((tema) => ({ tema, llave: `${tema}${i}`, src: img(x.id, tema), x })));
  const html = `<div style="box-sizing: border-box; width: 1000px; height: 969px; padding: 48px; display: flex; gap: 56px; background: #E9ECE6; color: #17201D; font-family: Onest, 'Helvetica Neue', Arial, sans-serif">
<div style="position: relative; width: 393px; height: 873px; flex: none">
${fotos.map(({ tema, llave, src, x }) => `<sc-if value="{{ ${llave} }}" hint-placeholder-val="{{ ${llave === 'claro0'} }}">${telefono(src, x.titulo)}${x.mano ? laMano(tema) : ''}</sc-if>`).join('\n')}
<sc-for list="{{ zonas }}" as="z" hint-placeholder-count="2">
<button type="button" aria-label="{{ z.nombre }}" onClick="{{ z.ir }}" style="{{ z.caja }}"></button>
</sc-for>
</div>
<div style="flex: 1; display: flex; flex-direction: column; gap: 20px; padding-top: 24px">
<div style="font-size: 40px; line-height: 48px; font-weight: 800">{{ titulo }}</div>
<div style="font-size: 25px; line-height: 35px; color: #4A554F">{{ dice }}</div>
<div style="font-size: 22px; line-height: 31px; font-weight: 700; color: #7A4700">{{ pista }}</div>
<div style="margin-top: auto; display: flex; flex-direction: column; gap: 12px">
<button type="button" onClick="{{ atras }}" style="height: 60px; border: 0; border-radius: 30px; background: #FFFFFF; color: #184E40; font: 700 22px Onest, Arial, sans-serif; cursor: pointer">Volver un paso</button>
<button type="button" onClick="{{ inicio }}" style="height: 60px; border: 0; border-radius: 30px; background: #FFFFFF; color: #184E40; font: 700 22px Onest, Arial, sans-serif; cursor: pointer">Empezar de nuevo</button>
<button type="button" onClick="{{ cambiarTema }}" style="height: 60px; border: 0; border-radius: 30px; background: #184E40; color: #FFFFFF; font: 700 22px Onest, Arial, sans-serif; cursor: pointer">{{ otroTema }}</button>
</div>
</div>
</div>`;
  const clase = `constructor(props) {
super(props);
this.state = { ruta: ['${pasos[0].id}'], tema: 'claro' };
}
renderVals() {
const pasos = ${JSON.stringify(datos)};
const { ruta, tema } = this.state;
const actual = ruta[ruta.length - 1];
const paso = pasos[actual];
const fotos = {};
Object.keys(pasos).forEach((id, i) => { fotos['claro' + i] = id === actual && tema === 'claro'; fotos['oscuro' + i] = id === actual && tema === 'oscuro'; });
const ir = (id) => this.setState({ ruta: ruta.concat(id) });
return {
...fotos,
titulo: paso.titulo,
dice: paso.dice,
pista: paso.zonas.length ? 'Toca los botones del celular.' : 'Hasta aquí llega este camino.',
zonas: paso.zonas.map((z) => ({
nombre: 'Ir a: ' + pasos[z.va].titulo,
ir: () => ir(z.va),
caja: { position: 'absolute', left: z.x + 'px', top: z.y + 'px', width: z.w + 'px', height: z.h + 'px', padding: 0, border: 0, borderRadius: '18px', background: 'transparent', cursor: 'pointer' },
})),
atras: () => this.setState({ ruta: ruta.length > 1 ? ruta.slice(0, -1) : ruta }),
inicio: () => this.setState({ ruta: ruta.slice(0, 1) }),
cambiarTema: () => this.setState({ tema: tema === 'claro' ? 'oscuro' : 'claro' }),
otroTema: tema === 'claro' ? 'Ver en oscuro' : 'Ver en claro',
};
}`;
  return { w: 1000, h: 969, html, clase };
}

/** Los temas de un renglón que el usuario no ha aprobado. `visto` son los que ya aprobó: no se vuelven a dibujar. */
const porVer = (g) => (g.soloClaro ? TEMAS.slice(0, 1) : TEMAS).filter(([, tema]) => !g.visto?.includes(tema));

// ── EL ÍNDICE DEL LIENZO ─────────────────────────────────────────

/** Cambia solo la página de esta ventana. "Cambios" es del usuario y no se toca. */
function unir(indice, ventana, tableros, notas) {
  const { pagina } = ventana;
  for (const [archivo, t] of Object.entries(indice.boards)) if (t.page === pagina) delete indice.boards[archivo];
  for (const [id, n] of Object.entries(indice.notes)) if (n.page === pagina && !id.startsWith('cambios-')) delete indice.notes[id];
  for (const t of tableros) indice.boards[t.archivo] = { x: t.x, y: t.y, w: t.w, h: t.h, title: t.titulo, page: pagina, ...(t.tocar ? { is_interactive: true } : {}) };
  Object.assign(indice.notes, notas);
  const nuevos = tableros.map((t) => t.archivo);
  indice.order = [...nuevos, ...indice.order.filter((a) => indice.boards[a] && !nuevos.includes(a))];
  if (indice.noteOrder) indice.noteOrder = [...indice.noteOrder.filter((id) => indice.notes[id] && !notas[id]), ...Object.keys(notas)];
  if (!indice.pages.some((p) => p.id === pagina)) indice.pages.push({ id: pagina, name: `${ventana.numero} ${ventana.nombre}` });
}

const _titulo = (notas, pagina) => (id, x, y, text, maxW, size) => { notas[`${pagina}-${id}`] = { kind: 'title1', page: pagina, x, y, w: 240, maxW, text, ...(size ? { size } : {}) }; };

/** Las sugerencias, aparte y debajo de todo. */
function acomodarSugerencias(ventana, tableros, y) {
  const { pagina } = ventana;
  const notas = {};
  const titulo = _titulo(notas, pagina);
  titulo('sugerencias', 0, y - 420, 'Posibles fallas', 3400, 150);
  notas[`${pagina}-sugerencias-n`] = { page: pagina, x: 3560, y: y - 460, w: 900, size: 40, fill: 'orange', text: ventana.sugerencias.length ? 'Nada de esto está en la app todavía.\n\nEscoge cuáles sí y cuáles no: en el chat o en la nota ESCRIBE AQUÍ.' : 'Todas las que escogiste ya están en la app.\n\n¿Quieres cambiar algo? Dilo en el chat o en la nota ESCRIBE AQUÍ.' };
  const filas = { lista: 'Ya programadas, falta publicarlas', propuesta: 'Propuestas para que decidas' };
  for (const [estado, texto] of Object.entries(filas)) {
    const fila = tableros.filter((t) => t.estado === estado);
    if (!fila.length) continue;
    titulo(`sugerencias-${estado}`, 0, y - 170, texto, 2400, 96);
    let x = 0;
    for (const t of fila) { Object.assign(t, { x, y }); x += t.w + 80; }
    y += Math.max(...fila.map((t) => t.h)) + 360;
  }
  return notas;
}

/**
 * Una sola ventana por sección (METODO, sección 3): cada función con su paso a
 * paso, los escenarios debajo de su paso y, al final, "Qué encontré". En claro a
 * la izquierda y en oscuro a la derecha.
 */
function tableroSeccion(funciones, img) {
  const wLado = 8 * 449 + 40;
  const lado = (tema) => {
    const p = PAPEL[tema];
    const fila = (lista) => `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 56px">${lista.map((x) => `
<div style="width: ${x.ancho ?? 393}px; display: flex; flex-direction: column; gap: 16px">
<div style="min-height: 72px; display: flex; align-items: flex-end; font-size: 28px; line-height: 36px; font-weight: 700">${esc(x.titulo)}</div>
${conMano(x, tema, telefono(img(x.id, tema), `${x.titulo}. ${x.dice}`, x))}
<div style="font-size: 24px; line-height: 33px; color: ${p.apoyo}">${esc(x.dice)}</div>${x.propongo ? `
<div style="padding: 12px 18px; border-radius: 18px; background: #F9DE9C; color: #573500; font-size: 24px; line-height: 33px; font-weight: 700">Propongo: ${esc(x.propongo)}</div>` : ''}
</div>`).join('')}
</div>`;
    const paso = (texto, lista) => `<div style="margin-top: 56px; padding-top: 32px; border-top: 3px solid ${p.apoyo}; font-size: 48px; line-height: 60px; margin-bottom: 20px; font-weight: 800">${esc(texto)}</div>
${fila(lista)}`;
    return caja(p, wLado, funciones.map((g, i) => `<div style="margin-top: ${i ? 160 : 0}px; font-size: 88px; line-height: 104px; font-weight: 800">${esc(g.titulo)}</div>
${g.pasos.map((x) => paso(x.titulo, x.escenarios)).join('\n')}
${paso(g.subtitulo ? g.subtitulo : g.hallazgos.length ? 'Qué encontré, para que decidas' : 'Qué encontré: todo funciona', g.hallazgos)}`).join('\n'));
  };
  return { w: wLado * 2, html: `<div style="display: flex; align-items: stretch; width: ${wLado * 2}px">${lado('claro')}${lado('oscuro')}</div>` };
}

/** El tablero de la sección, con su número y en qué va. */
function acomodarSeccion(ventana, tableros) {
  const { pagina, numero, nombre } = ventana;
  const notas = {};
  Object.assign(tableros[0], { x: 0, y: 0 });
  _titulo(notas, pagina)('hoy', 0, -300, `${numero} ${nombre} · ${ventana.estado}`, 3000, 150);
  notas[`${pagina}-hoy-n`] = { page: pagina, x: 3632, y: -700, w: 2100, size: 40, fill: 'orange', text: ventana.nota };
  return notas;
}

/** Una fila por grupo, en claro y a la derecha en oscuro; después "Tócalo" y, aparte, las sugerencias. */
function acomodar(ventana, tableros, version) {
  const { pagina, numero, nombre } = ventana;
  const notas = {};
  const titulo = _titulo(notas, pagina);
  const deGrupos = tableros.filter((t) => t.grupo);
  titulo('hoy', 0, -620, `${numero} ${nombre}, todo lo que puede hacer una persona`, 3400, 150);
  const fecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date());
  notas[`${pagina}-hoy-n`] = { page: pagina, x: 3560, y: -860, w: 900, size: 40, fill: 'green', text: `Son imágenes de la app, versión ${version.replace('finko-', '')}, ${fecha}.\n\nA la izquierda, en claro; a la derecha, en oscuro. Es igual en los tres niveles: todos empiezan en Principiante. Lo que puede fallar está abajo, en Posibles fallas: al subirlo, va al lado de su apartado.` };
  let y = 0;
  for (const g of ventana.grupos) {
    const fila = deGrupos.filter((t) => t.grupo === g.id);
    if (!fila.length) continue;
    // El oscuro va pegado a su claro, con campo para el título. Si ya se aprobó uno, el otro toma su lugar.
    const xOscuro = Math.max(fila[0].w, `${g.titulo}, en claro`.length * 54) + 240;
    for (const t of fila) {
      t.x = t.tema === 'claro' || fila.length === 1 ? 0 : xOscuro;
      t.y = y;
      titulo(`${g.id}-${t.tema}`, t.x, y - 170, g.soloClaro ? g.titulo : `${g.titulo}, en ${t.tema}`, Math.max(t.w, 1400), 96);
    }
    y += Math.max(...fila.map((t) => t.h)) + 360;
  }
  const tocar = tableros.find((t) => t.tocar);
  Object.assign(tocar, { x: 0, y });
  titulo('tocar', 0, y - 170, 'Tócalo: recorre todo como en el celular', 2400, 96);
  y += tocar.h + 700;
  return { ...notas, ...acomodarSugerencias(ventana, tableros, y) };
}

// ── PRINCIPAL ────────────────────────────────────────────────────

/** Solo las sugerencias en el índice: lo de "Hoy" cambia al publicar. */
function unirSugerencias(indice, ventana, tableros) {
  const { pagina, prefijo } = ventana;
  const mia = (id) => id.startsWith(`${prefijo}-sugerencia-`);
  for (const a of Object.keys(indice.boards)) if (mia(a)) delete indice.boards[a];
  for (const id of Object.keys(indice.notes)) if (id.startsWith(`${pagina}-sugerencias`)) delete indice.notes[id];
  const y = Math.max(...Object.values(indice.boards).filter((b) => b.page === pagina).map((b) => b.y + b.h)) + 700;
  const notas = acomodarSugerencias(ventana, tableros, y);
  Object.assign(indice.notes, notas);
  for (const t of tableros) indice.boards[t.archivo] = { x: t.x, y: t.y, w: t.w, h: t.h, title: t.titulo, page: pagina };
  indice.order = [...indice.order.filter((a) => indice.boards[a]), ...tableros.map((t) => t.archivo)];
  if (indice.noteOrder) indice.noteOrder = [...indice.noteOrder.filter((id) => indice.notes[id] && !notas[id]), ...Object.keys(notas)];
}

async function main() {
  const [carpeta, cual, solo] = process.argv.slice(2);
  if (!carpeta || !cual) throw new Error('Uso: pnpm run lienzo <carpeta> <ventana>. Las ventanas están en scripts/lienzo/.');
  const soloSugerencias = solo === '--sugerencias';
  const completa = { ...(await import(`./lienzo/${cual}.mjs`)).default };
  const ventana = soloSugerencias ? { ...completa, grupos: [], funciones: undefined } : completa;
  if (ventana.funciones) {
    // Un escenario trae sus propios toques (`antes`) o usa los de un paso ya escrito en `grupos`.
    const todos = ventana.grupos.flatMap((g) => g.pasos);
    const pasoDe = (x) => ({ ...todos.find((p) => p.id === x.id), ...x, toca: {} });
    ventana.funciones = ventana.funciones.map((g) => ({ ...g, pasos: g.pasos.map((x) => ({ ...x, escenarios: x.escenarios.map(pasoDe) })), hallazgos: g.hallazgos.map(pasoDe) }));
    ventana.grupos = [{ pasos: ventana.funciones.flatMap((g) => [...g.pasos.flatMap((x) => x.escenarios), ...g.hallazgos]) }];
    ventana.sugerencias = [];
  }
  const project = path.join(path.resolve(carpeta), 'project');
  const fotos = path.join(project, cual);
  const rehacer = process.env.FK_SOLO?.split(','); // FK_SOLO=id,id rehace esas imágenes y deja las demás
  if (!rehacer) await rm(fotos, { recursive: true, force: true });
  await mkdir(fotos, { recursive: true });
  const img = (id, sub) => `${cual}/${id}-${sub}.jpg`;
  for (const [, sub] of TEMAS) await copyFile(new URL(`./lienzo/${MANO}-${sub}.webp`, import.meta.url), path.join(project, `${MANO}-${sub}.webp`));

  const pasos = ventana.grupos.flatMap((g) => g.pasos);
  const conocidos = new Set(pasos.map((p) => p.id));
  for (const p of pasos) for (const va of Object.values(p.toca ?? {})) if (!conocidos.has(va)) throw new Error(`"${p.id}" lleva a "${va}", que no existe`);

  let trabajos = ventana.grupos.flatMap((g) => g.pasos.flatMap((paso) =>
    (g.soloClaro ? TEMAS.slice(0, 1) : TEMAS).map(([tema, sub]) => ({ paso, tema, sub }))));
  ventana.sugerencias.forEach((s, i) => {
    if (s.resuelta) return;
    if (typeof s.hoy === 'object') trabajos.push({ paso: { ...s.hoy, id: `s${i + 1}-hoy` }, tema: s.tema ?? 'light', sub: 'claro' });
    if (s.opciones) s.opciones.forEach((o, j) => trabajos.push({ paso: { ...s, ...o, id: `s${i + 1}-${j}` }, tema: o.tema ?? s.tema ?? 'light', sub: 'claro', otra: s.otra }));
    else trabajos.push({ paso: { ...s, id: `s${i + 1}-cambio` }, tema: s.tema ?? 'light', sub: 'claro', otra: s.otra });
  });
  if (rehacer) trabajos = trabajos.filter((t) => rehacer.includes(t.paso.id));
  if (trabajos.some((t) => t.otra) && !process.env.FK_OTRA) throw new Error('Hay cambios sin publicar: di en FK_OTRA dónde está su copia');

  const servidor = await levantarServidor();
  const otra = process.env.FK_OTRA ? await levantarServidor(path.resolve(process.env.FK_OTRA)) : null;
  const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const zonas = {};
  const fallas = [];
  const tableros = [];
  try {
    const pendientes = [...trabajos];
    await Promise.all([1, 2, 3, 4].map(async () => {
      for (let t = pendientes.shift(); t; t = pendientes.shift()) {
        // `fija`: la imagen se copia a mano, porque todavía no hay pantalla que la dibuje.
        if (t.paso.fija) continue;
        try {
          const z = await sacar(navegador, (t.otra ? otra : servidor).url, ventana, t.paso, t.tema, path.join(fotos, `${t.paso.id}-${t.sub}.jpg`));
          if (t.sub === 'claro') zonas[t.paso.id] = z;
        } catch (err) {
          // Con el equipo ocupado una pantalla puede tardar: se intenta otra vez.
          if (!t.repetida) { pendientes.push({ ...t, repetida: true }); continue; }
          fallas.push(`${t.paso.id}, ${t.sub}: ${String(err.message).split('\n')[0]}`);
        }
      }
    }));
    if (fallas.length) throw new Error(`Fallaron ${fallas.length}:\n- ${fallas.join('\n- ')}`);

    // El alto sale de medirlo con la misma letra.
    const regla = await navegador.newPage({ baseURL: servidor.url });
    await regla.goto('/index.html');
    const medir = async (t) => {
      await regla.setContent(`<style>@font-face{font-family:Onest;src:url(${servidor.url}/assets/fonts/onest-variable.woff2);font-weight:400 800}body{margin:0}</style>${t.html}`);
      await regla.evaluate(() => document.fonts.ready);
      return regla.evaluate(() => Math.ceil(document.body.firstElementChild.getBoundingClientRect().height) + 84);
    };
    const agregar = async (datos, t) => {
      const h = t.h ?? await medir(t);
      await writeFile(path.join(project, datos.archivo), documento(datos.titulo, t.html, t.w, h, t.clase), 'utf8');
      tableros.push({ ...datos, w: t.w, h });
    };
    const de = `${ventana.numero} ${ventana.nombre}`;
    if (ventana.funciones) await agregar({ archivo: `${ventana.prefijo}-seccion.dc.html`, titulo: de }, tableroSeccion(ventana.funciones, img));
    for (const g of ventana.funciones ? [] : ventana.grupos) {
      for (const [, tema] of porVer(g)) {
        await agregar({ archivo: `${ventana.prefijo}-${g.id}-${tema}.dc.html`, titulo: `${de} · ${g.titulo}, ${tema}`, grupo: g.id, tema }, tableroGrupo(g, tema, img));
      }
    }
    if (!soloSugerencias && !ventana.funciones) await agregar({ archivo: `${ventana.prefijo}-tocar.dc.html`, titulo: `Tócalo: ${ventana.nombre}`, tocar: true },
      tableroTocar(ventana.grupos.filter((g) => !g.soloClaro).flatMap((g) => g.pasos), zonas, img));
    for (const [i, s] of ventana.sugerencias.entries()) {
      if (s.resuelta) continue;
      await agregar({ archivo: `${ventana.prefijo}-sugerencia-${i + 1}.dc.html`, titulo: `${de} · Error ${i + 1}: ${s.titulo}`, estado: s.estado }, tableroSugerencia(s, i + 1, img));
    }
  } finally {
    await navegador.close();
    servidor.cerrar();
    otra?.cerrar();
  }

  const archivoIndice = path.join(project, 'canvas.json');
  if (existsSync(archivoIndice)) {
    const indice = JSON.parse(await readFile(archivoIndice, 'utf8'));
    if (soloSugerencias) unirSugerencias(indice, ventana, tableros);
    else unir(indice, ventana, tableros, ventana.funciones ? acomodarSeccion(ventana, tableros) : acomodar(ventana, tableros, await cacheName()));
    await writeFile(archivoIndice, JSON.stringify(indice, null, 2), 'utf8');
  }
  console.log(`${tableros.length} tableros y ${trabajos.length} imágenes en ${project}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
