/**
 * Arma el tablero "Decir tu nombre" del lienzo, de día y de noche, y las imágenes sueltas para otros tableros.
 * Antes: python3 docs/relevo/como-te-llamas/arma.py <muestra>
 * Uso:   node docs/relevo/como-te-llamas/tablero.mjs <muestra> <salida>   (CHROMIUM=<ruta>: otro navegador ya instalado)
 */
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const [muestra, salida] = process.argv.slice(2).map((p) => path.resolve(p));
await mkdir(salida, { recursive: true });
const campo = '#onboarding-nombre';
const pone = (t) => async (p) => { await p.fill(campo, t); await p.locator(campo).blur(); };
const acepta = (p) => p.evaluate(() => document.querySelector('#onboarding-acepto').click());
const sigue = (p) => p.click('.pu-boton');
const toca = (m) => (p) => p.click(`[data-modo=${m}]`);
const haz = (...pasos) => async (p) => { for (const paso of pasos) await paso(p); };
const nada = async () => {};

const FILAS = [
  ['Abre Finko y escribe su nombre', [
    ['abre', 'Así abre', '“Continuar” está apagado: todavía falta el nombre.', nada],
    ['laura', 'Escribe su nombre', 'Tino le responde y “Continuar” se llena a la mitad.', pone('Laura')],
    ['dos', 'Pone nombres y apellidos', 'Se leen completos. Tino responde con el primero.', pone('María del Pilar Rodríguez Santamaría')],
    ['largo', 'Un nombre larguísimo', 'La letra baja de tamaño y se ve todo.', pone('Maximiliano Bartolomé Hernández de la Santísima Trinidad')],
  ]],
  ['Acepta y toca “Continuar”', [
    ['listo', 'Con nombre y aceptado', '“Continuar” se llena del todo.', haz(pone('Laura'), acepta)],
    ['faltan', 'Lo toca sin llenar nada', 'Le dice qué falta. No marca nada por la persona.', sigue],
    ['faltanombre', 'Aceptó, pero sin nombre', 'Pide solo el nombre.', haz(acepta, sigue)],
    ['faltaacepta', 'Puso el nombre, pero no aceptó', 'Pide solo eso. El nombre no se borra.', haz(pone('Laura'), sigue)],
  ]],
  ['Toca “Para un niño”', [
    ['nino', 'Cambia ahí mismo', 'Pregunta cómo se llama, y acepta quien lo cuida.', toca('nino')],
    ['sofia', 'Escribe el nombre del niño', 'Tino lo saluda.', haz(toca('nino'), pone('Sofía'))],
    ['ninolisto', 'Quien lo cuida acepta', 'Sigue con su edad y su dibujo, como hoy.', haz(toca('nino'), pone('Sofía'), acepta)],
    ['vuelve', 'Se arrepiente: “Para mí”', 'Vuelve a preguntarle a la persona. Pide aceptar otra vez.', haz(pone('Laura'), acepta, toca('nino'), toca('mi'))],
  ]],
  ['Toca “Código familiar”', [
    ['codigo', 'Cambia ahí mismo', 'La casilla muestra los ocho lugares y dice dónde sacarlo.', toca('codigo')],
    ['mitad', 'Mientras lo escribe', 'Si lo escribe donde va el nombre, también lo reconoce.', haz(toca('codigo'), pone('48271'))],
    ['entrar', 'Lo escribió completo', '“Entrar” se llena de verde.', haz(toca('codigo'), pone('48271596'))],
    ['incompleto', 'Toca “Entrar” antes de tiempo', 'Le dice cuántos números faltan.', haz(toca('codigo'), pone('48271'), sigue)],
  ]],
  ['En otros celulares', [
    ['pequeno', 'Muy pequeño', 'Tino no va: la información manda.', nada, { w: 320, h: 568 }],
    ['mediano', 'Mediano', 'Todo cabe sin deslizar.', nada, { w: 360, h: 640 }],
    ['grande', 'Grande', 'Igual, con más aire.', nada, { w: 430, h: 932 }],
  ]],
  ['Con el teclado, letra grande y acostado', [
    ['teclado', 'Con el teclado abierto', 'Tino se guarda y la pregunta sigue en dos niveles, sobre el cielo.', haz(pone('Laura'), (p) => p.evaluate(() => { document.documentElement.dataset.teclado = ''; document.documentElement.style.setProperty('--fk-vv-alto', '480px'); document.body.style.height = '480px'; window.dispatchEvent(new Event('resize')); })), { h: 480 }],
    ['letra', 'Letra grande', 'Todo sigue en su lugar.', nada, { letra: 130 }],
    ['acostado', 'Acostado', 'Las dos opciones siguen a la vista.', pone('Laura'), { w: 780, h: 360 }],
  ]],
];
const ENCONTRE = [
  ['“¡Mucho gusto, Laura!” saldría dos veces', 'También lo dice la ventana que sigue, “Anota dónde está tu dinero”. Propongo que allá quede solo la pregunta.'],
  ['Lo que acepta quien cuida al niño quedó más corto', 'Antes de llevarlo a la app hay que comparar ese texto con el de hoy, para no perder nada de lo legal. El de hoy dice “Soy su mamá, papá o quien lo cuida”.'],
];
// Las mismas pantallas, en los tamaños que usan "Escoger el tema" y "Mejoras por decidir".
const SUELTAS = [
  ['mensaje', pone('Bancolombia: Transferiste $50.000'), { luego: haz(acepta, sigue) }],
  ['sintino', nada, { estilo: '.pu__tino,.pu__tino *{visibility:hidden!important}' }],
  ['alto360', nada, { w: 360, h: 780 }],
];

const navegador = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
async function foto(tema, id, hacer, { w = 393, h = 873, letra, estilo, luego } = {}) {
  const c = await navegador.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, hasTouch: true });
  const p = await c.newPage();
  await p.goto(`file://${muestra}/marco.html#idea1`);
  await p.evaluate(() => document.fonts.ready);
  if (letra) await p.addStyleTag({ content: `html{font-size:${letra}%!important}` });
  if (estilo) await p.addStyleTag({ content: estilo });
  await p.evaluate((t) => { document.body.classList.toggle('light-theme', t === 'dia'); window.dispatchEvent(new Event('resize')); }, tema);
  await hacer(p);
  if (luego) await luego(p);
  await p.evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(1000);
  const sobra = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  if (sobra > 0) console.log('desliza', tema, id, sobra);
  await p.screenshot({ path: `${salida}/${id}-${tema}.png`, animations: 'disabled' });
  await c.close();
}
const casos = FILAS.flatMap(([, cs]) => cs.map(([id, , , hacer, o]) => [id, hacer, o])).concat(SUELTAS);
const cola = ['dia', 'noche'].flatMap((t) => casos.map((c) => [t, ...c]));
await Promise.all(Array.from({ length: 4 }, async () => { while (cola.length) await foto(...cola.shift()); }));

const letra = (await readFile(`${muestra}/app.css`, 'utf8')).match(/@font-face\s*\{[^}]*Onest[^}]*\}/)?.[0] ?? '';
const hoja = (tema) => `<!doctype html><meta charset="utf-8"><style>${letra}
body{margin:0;width:1816px;box-sizing:border-box;padding:56px 48px;font-family:Onest,sans-serif;${tema === 'dia' ? 'background:#E9ECE6;color:#17201D' : 'background:#16211D;color:#EEF3F0'}}
h1{margin:0;font-size:60px;line-height:70px}h2{margin:52px 0 22px;padding-top:26px;border-top:2px solid;font-size:36px;line-height:44px}
.f{display:flex;gap:44px;align-items:flex-start}.f>div>b{display:block;font-size:24px;line-height:31px}.f p{margin:4px 0 16px;min-height:60px;font-size:22px;line-height:30px;opacity:.86}
img{display:block;border-radius:32px;box-shadow:0 10px 30px rgba(0,0,0,.28)}li{margin:0 0 18px;font-size:26px;line-height:36px}li b{display:block}ol{margin:0;padding-left:36px;max-width:1500px}</style>
<h1>Decir tu nombre, ${tema === 'dia' ? 'de día' : 'de noche'}</h1>
${FILAS.map(([t, cs]) => `<h2>${t}</h2><div class="f">${cs.map(([id, n, d, , o = {}]) => `<div style="width:${o.w ?? 393}px"><b>${n}</b><p>${d}</p><img src="file://${salida}/${id}-${tema}.png" width="${o.w ?? 393}" height="${o.h ?? 873}"></div>`).join('')}</div>`).join('')}
<h2>Qué encontré, para que decidas</h2><ol>${ENCONTRE.map(([t, d]) => `<li><b>${t}</b>${d}</li>`).join('')}</ol>`;
const c = await navegador.newContext({ viewport: { width: 1816, height: 1000 }, deviceScaleFactor: 1.25 });
const { writeFile } = await import('node:fs/promises');
for (const tema of ['dia', 'noche']) {
  const p = await c.newPage();
  await writeFile(`${salida}/hoja-${tema}.html`, hoja(tema));
  await p.goto(`file://${salida}/hoja-${tema}.html`);
  await p.evaluate(() => document.fonts.ready);
  console.log(tema, 'alto', await p.evaluate(() => document.documentElement.scrollHeight));
  await p.screenshot({ path: `${salida}/nombre-${tema}.jpg`, fullPage: true, quality: 82 });
}
await navegador.close();
