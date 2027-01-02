/* Arma el cuadro "Toda la app: la barra de abajo" del lienzo.
   node docs/relevo/barra-de-abajo/tablero.mjs <carpeta project>
   Deja Q-barra.dc.html y barra/<fila>.jpg, de dia a la izquierda y de noche a la derecha. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { asentar, ESCENARIO, HOY, levantarServidor, TELEFONO } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';

const sale = path.resolve(process.argv[2]);
const CSS = await readFile(new URL('./barra.css', import.meta.url), 'utf8');
const ANCHO = 393, HUECO = 40, MITAD = 4 * ANCHO + 3 * HUECO, W = 2 * MITAD + 56 + 96;
const aprieta = async (p) => {
  const b = await p.locator('.nav-item--registrar').boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + 30);
  await p.mouse.down();
  await p.waitForTimeout(250);
};
/* [titulo, que hace la persona y que responde Finko, ruta, extras] */
const FILAS = [
  ['abierta', 'Saber dónde está', 700, [
    ['Está en Inicio', 'El dibujo y el nombre van en verde, con una raya corta debajo.', 'dash', {}],
    ['Toca "Gastos"', 'El verde pasa a Gastos.', 'gast', {}],
    ['Toca "Ahorro"', 'Igual, en Ahorro.', 'fondo', {}],
    ['Toca "Más"', 'Igual, en Más.', 'mas', {}]]],
  ['casos', 'Otros casos', 420, [
    ['Aprieta el +', 'La moneda se hunde. Es lo único dorado de la barra.', 'dash', { toca: aprieta }],
    ['Principiante', 'El + lleva su nombre: "Registrar".', 'dash', { nivel: 'principiante' }],
    ['Celular muy pequeño', 'Los cinco nombres caben.', 'dash', { w: 320, h: 568, nivel: 'principiante' }],
    ['Letra al 130 %', 'Nada se corta.', 'dash', { nivel: 'principiante', letra: 130 }]]],
  ['acostado', 'El celular acostado', 300, [
    ['Acostado', 'Los botones quedan al centro.', 'gast', { w: 852, h: 393 }],
    ['Alto contraste', 'El celular pone sus propios colores, y la barra se sigue leyendo.', 'dash', { contraste: true }]]],
];
const ENCONTRE = [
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

const filas = [];
for (const [id, titulo, alto, casos] of FILAS) {
  const mitades = await Promise.all(['light', 'dark'].map(async (t) => {
    const f = await Promise.all(casos.map((k) => foto(t, k, alto)));
    return `<div class="m ${t}">${f.map((x, i) => `<div style="width:${Math.max(x.w, ANCHO)}px"><b>${esc(casos[i][0])}</b><p>${esc(casos[i][1])}</p><img src="${x.src}" width="${x.w}" height="${x.a}"></div>`).join('')}</div>`;
  }));
  const p = await nav.newPage({ viewport: { width: W - 96, height: 900 }, deviceScaleFactor: 1.5 });
  await p.goto(servidor.url + '/manifest.json');
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(${process.env.FK_LETRA ?? ''})}body{margin:0;display:flex;gap:56px;width:${W - 96}px;background:#E9ECE6;font-family:Onest,Arial,sans-serif}.m{box-sizing:border-box;width:${MITAD}px;display:flex;gap:${HUECO}px}.dark{background:#0E1927;color:#F3F7F5;outline:20px solid #0E1927}.light{color:#17201D;outline:20px solid #E9ECE6}b{display:block;font-size:26px;line-height:32px}p{margin:6px 0 16px;min-height:60px;font-size:20px;line-height:30px}img{display:block;border-radius:0 0 22px 22px}</style>${mitades.join('')}`);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const h = await p.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));
  await p.screenshot({ path: path.join(sale, 'barra', `${id}.jpg`), type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: W - 96, height: h } });
  await p.close();
  filas.push({ id, titulo, h });
}
await nav.close();
servidor.cerrar();
const H = 48 + filas.reduce((s, f) => s + 64 + f.h + 64, 0) + 64 + ENCONTRE.length * 92 + 48;
const cuerpo = filas.map((f) => `<div style="height: 64px; font-size: 40px; line-height: 48px; font-weight: 800">${esc(f.titulo)}</div><img src="barra/${f.id}.jpg" width="${W - 96}" height="${f.h}" alt="${esc(f.titulo)}, de día y de noche" style="display: block; margin-bottom: 64px; width: ${W - 96}px; height: ${f.h}px">`).join('')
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
