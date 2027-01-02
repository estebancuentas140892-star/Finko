/* Arma el cuadro "Toda la app: la barra de abajo" del lienzo.
   node docs/relevo/barra-de-abajo/tablero.mjs <carpeta project> <carpeta de piezas.mjs>
   Deja Q-barra.dc.html y barra/<fila>.jpg, de dia a la izquierda y de noche a la derecha.
   Lo que se mueve sale de viva.html, copiada como index.html en la carpeta de las piezas.
   Los dos .gif de barra/ se graban aparte: miden 393 x 852. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { asentar, ESCENARIO, HOY, levantarServidor, TELEFONO } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';

const sale = path.resolve(process.argv[2]), viva = path.resolve(process.argv[3], 'index.html');
const CSS = await readFile(new URL('./barra.css', import.meta.url), 'utf8');
const ANCHO = 393, HUECO = 40, MITAD = 4 * ANCHO + 3 * HUECO, W = 2 * MITAD + 56 + 96;
const aprieta = async (p) => {
  const b = await p.locator('.nav-item--registrar').boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + 30);
  await p.mouse.down();
  await p.waitForTimeout(250);
};
/* En viva.html: x e y son la parte del telefono donde va el dedo. */
const punto = (t, x, y = 0.94) => [t.x + x * t.width, t.y + y * t.height];
const toque = (x, espera = 900, y) => async (p, t) => { await p.mouse.click(...punto(t, x, y)); await p.waitForTimeout(espera); };
const desliza = (a, b, y) => async (p, t) => {
  await p.mouse.move(...punto(t, a));
  await p.mouse.down();
  await p.waitForTimeout(400);
  await p.mouse.move(...punto(t, b), { steps: 5 });
  if (y) await p.mouse.move(...punto(t, b, y), { steps: 4 });
  await p.waitForTimeout(500);
};
/* [titulo, que hace la persona y que responde Finko, ruta, extras] */
const FILAS = [
  ['lugares', 'Saber dónde está', 852, [
    ['Está en Inicio', 'El dibujo y el nombre van en verde, con una raya corta debajo.', null, {}],
    ['Toca "Gastos"', 'El verde pasa a Gastos. La moneda se voltea: ahí el + anota un gasto.', null, { viva: toque(0.28) }],
    ['Toca "Ahorro"', 'La moneda se voltea otra vez: ahí el + anota dinero para el fondo.', null, { viva: toque(0.71) }],
    ['Toca "Más"', 'La moneda vuelve al +.', null, { viva: toque(0.9) }]]],
  ['anotar', 'Anotar con el +', 852, [
    ['Toca el + en Inicio', 'La moneda se hunde y las dos piezas se abren como puertas.', null, { viva: toque(0.5, 190) }],
    ['Se terminan de abrir', 'Alrededor de la moneda sale lo que puede anotar. El + queda en X.', null, { viva: toque(0.5) }],
    ['Toca "Gasté"', 'La barra se cierra y empieza esa pregunta. Con la X, solo se cierra.', null, { viva: async (p, t) => { await toque(0.5)(p, t); await toque(0.5, 700, 0.74)(p, t); } }],
    ['Toca el + en Gastos', 'Ya se sabe qué anota: va directo, sin abrirse.', null, { viva: async (p, t) => { await toque(0.28)(p, t); await toque(0.5, 500)(p, t); } }]]],
  ['numeros', 'Ver sus números sin entrar', 852, [
    ['Deja el dedo en "Inicio"', 'Sale la tarjeta de ese lugar, con su cifra.', null, { viva: desliza(0.1, 0.1) }],
    ['Desliza a "Gastos"', 'Pasa la tarjeta y, detrás, la pantalla.', null, { viva: desliza(0.1, 0.28) }],
    ['Desliza a "Ahorro"', 'Si suelta ahí, entra a Ahorro.', null, { viva: desliza(0.1, 0.71) }],
    ['Sube el dedo', 'Si suelta arriba, se queda donde estaba.', null, { viva: desliza(0.1, 0.71, 0.3) }]]],
  ['casos', 'Otros casos', 420, [
    ['Aprieta el +', 'La moneda se hunde. Es lo único dorado de la barra.', 'dash', { toca: aprieta }],
    ['Principiante', 'La misma barra: el + va sin la palabra.', 'dash', { nivel: 'principiante' }],
    ['Celular muy pequeño', 'Los cinco nombres caben.', 'dash', { w: 320, h: 568, nivel: 'principiante' }],
    ['Letra al 130 %', 'Nada se corta.', 'dash', { nivel: 'principiante', letra: 130 }]]],
  ['acostado', 'El celular acostado', 300, [
    ['Acostado', 'Los botones quedan al centro.', 'gast', { w: 852, h: 393 }],
    ['Alto contraste', 'El celular pone sus propios colores, y la barra se sigue leyendo.', 'dash', { contraste: true }]]],
];
const ENCONTRE = [
  ['"Se abre" cambia una ventana de Registrar.', 'En Inicio reemplaza "¿Qué quieres anotar?", donde está Tino. Él sigue en las preguntas que vienen después.'],
  ['Las cifras de las tarjetas respetan el ojo.', 'Si la persona ocultó sus números, las tarjetas también los esconden.'],
  ['Deslizar es un atajo, nunca el único camino.', 'Un toque lleva siempre al lugar. Falta probarlo en un iPhone y un Android de verdad, por el gesto de volver.'],
  ['Arriba sigue el dorado.', 'Las pestañas de Gastos y Ahorro y los cuadros de Inicio marcan lo abierto en dorado. Propongo pasarlos a este mismo estilo cuando le toque a cada sección.'],
  ['La barra de Registrar es aparte.', 'La lleva la cuenta de Carlos Mario. No cambia con esto.'],
  ['El computador y el modo niño no cambian.', 'Esta barra es solo del teléfono.'],
];
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const servidor = await levantarServidor();
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
await mkdir(path.join(sale, 'barra'), { recursive: true });

async function foto(tema, [, , ruta, { w = 393, h = 852, nivel = 'intermedio', letra = 100, toca, contraste }], alto) {
  const c = await nav.newContext({ ...TELEFONO, baseURL: servidor.url, viewport: { width: w, height: h }, deviceScaleFactor: 1.5, colorScheme: tema, serviceWorkers: 'block', ...(contraste && { forcedColors: 'active' }) });
  await c.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
  const p = await c.newPage();
  await p.clock.setFixedTime(HOY);
  await sembrar(p, { ...ESCENARIO, config: { ...ESCENARIO.config, nivel } });
  await p.goto(`/#${ruta}`);
  await p.locator('.sidebar .nav-item').first().waitFor();
  await p.addStyleTag({ content: CSS + (letra > 100 ? `html { font-size: ${letra}% !important; }` : '') });
  await asentar(p);
  await toca?.(p);
  const a = Math.min(alto, h);
  const b = await p.screenshot({ clip: { x: 0, y: h - a, width: w, height: a } });
  await c.close();
  return { src: `data:image/png;base64,${b.toString('base64')}`, w, a };
}

async function fotoViva(tema, [, , , { viva: hace }], alto) {
  const p = await nav.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(`file://${viva}`);
  if (tema === 'dark') await p.click('[data-t=dark]');
  await p.waitForTimeout(500);
  const t = await p.locator('#tel').boundingBox();
  await hace?.(p, t);
  const b = await p.screenshot({ clip: { x: t.x, y: t.y + t.height - alto, width: 393, height: alto } });
  await p.close();
  return { src: `data:image/png;base64,${b.toString('base64')}`, w: 393, a: alto };
}

const filas = [];
for (const [id, titulo, alto, casos] of FILAS) {
  const mitades = await Promise.all(['light', 'dark'].map(async (t) => {
    const f = await Promise.all(casos.map((k) => (k[2] === null ? fotoViva : foto)(t, k, alto)));
    return `<div class="m ${t}">${f.map((x, i) => `<div style="width:${Math.max(x.w, ANCHO)}px"><b>${esc(casos[i][0])}</b><p>${esc(casos[i][1])}</p><img src="${x.src}" width="${x.w}" height="${x.a}"></div>`).join('')}</div>`;
  }));
  const p = await nav.newPage({ viewport: { width: W - 96, height: 1100 }, deviceScaleFactor: 1.5 });
  await p.goto(servidor.url + '/manifest.json');
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(${process.env.FK_LETRA ?? ''})}body{margin:0;display:flex;gap:56px;width:${W - 96}px;background:#E9ECE6;font-family:Onest,Arial,sans-serif}.m{box-sizing:border-box;width:${MITAD}px;display:flex;gap:${HUECO}px}.dark{background:#0E1927;color:#F3F7F5;outline:20px solid #0E1927}.light{color:#17201D;outline:20px solid #E9ECE6}b{display:block;font-size:26px;line-height:32px}p{margin:6px 0 16px;min-height:60px;font-size:20px;line-height:30px}img{display:block;border-radius:${alto === 852 ? '30px' : '0 0 22px 22px'}}</style>${mitades.join('')}`);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const h = await p.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));
  await p.screenshot({ path: path.join(sale, 'barra', `${id}.jpg`), type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: W - 96, height: h } });
  await p.close();
  filas.push({ id, titulo, h });
}
await nav.close();
servidor.cerrar();
const MUEVE = [
  ['Se abre como puertas', 'Tocas el + en Inicio y las dos piezas se apartan. Alrededor de la moneda sale lo que puedes anotar.'],
  ['La moneda se voltea', 'Al cambiar de sección gira y muestra lo que se anota ahí. Un toque más y ya estás anotando.'],
  ['Tarjetas al deslizar', 'El dedo pasa por los nombres y cada lugar muestra su cifra. Suelta para entrar, o sube para quedarte.'],
];
const GIF = `<div style="height: 64px; font-size: 40px; line-height: 48px; font-weight: 800">Cómo se mueve</div><div style="display: flex; gap: 40px; height: 852px; margin-bottom: 64px">${['claro', 'oscuro'].map((t) => `<img src="barra/mueve-${t}.gif" width="393" height="852" alt="La barra en movimiento, en ${t}" style="display: block; width: 393px; height: 852px; border-radius: 30px">`).join('')}<div style="display: flex; flex-direction: column; justify-content: center; gap: 72px; padding-left: 56px; width: 1500px">${MUEVE.map(([t, d]) => `<div><div style="font-size: 52px; line-height: 64px; font-weight: 800">${t}</div><div style="font-size: 36px; line-height: 50px">${d}</div></div>`).join('')}</div></div>`;
const H = 48 + 980 + filas.reduce((s, f) => s + 64 + f.h + 64, 0) + 64 + ENCONTRE.length * 92 + 48;
const cuerpo = GIF + filas.map((f) => `<div style="height: 64px; font-size: 40px; line-height: 48px; font-weight: 800">${esc(f.titulo)}</div><img src="barra/${f.id}.jpg" width="${W - 96}" height="${f.h}" alt="${esc(f.titulo)}, de día y de noche" style="display: block; margin-bottom: 64px; width: ${W - 96}px; height: ${f.h}px">`).join('')
  + `<div style="height: 64px; font-size: 40px; line-height: 48px; font-weight: 800">Qué encontré, para que decidas</div>${ENCONTRE.map(([a, b]) => `<div style="height: 92px; font-size: 26px; line-height: 36px"><b>${esc(a)}</b><br>${esc(b)}</div>`).join('')}`;
await writeFile(path.join(sale, 'Q-barra.dc.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Toda la app · La barra de abajo</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
@font-face{font-family:Onest;src:url(/_blob/0e66619a8cdf59660c3deef7cc9a995a) format('woff2');font-weight:400 800;font-display:swap}
body{margin:0}
a{color:inherit}a:hover{color:inherit}
</style>
</helmet>
<div style="box-sizing: border-box; width: ${W}px; height: ${H}px; padding: 48px; background: #E9ECE6; color: #17201D; font-family: Onest, 'Helvetica Neue', Arial, sans-serif">${cuerpo}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${W},"height":${H}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
console.log(JSON.stringify({ w: W, h: H }));
