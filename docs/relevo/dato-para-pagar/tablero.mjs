/* Arma el cuadro "El dato para pagar" del lienzo, sobre la app.
   CHROMIUM=<ruta> node docs/relevo/dato-para-pagar/tablero.mjs ~/lienzo/project
   Deja Q-pagar.dc.html y pagar/<fila>-<tema>.jpg. FK_SOLO=<fila>,<fila> rehace solo esas fotos.
   Se sube como dice docs/relevo/lienzo-al-dia.md. Sale de docs/relevo/cobros-diseno/tablero.mjs (PR 322). */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { levantarServidor } from '../../../scripts/capturas.mjs';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';

const sale = path.resolve(process.argv[2]);
const LETRA = '/_blob/0e66619a8cdf59660c3deef7cc9a995a';
const TEMAS = { claro: ['light', '#E9ECE6', '#17201D', '#4A554F'], oscuro: ['dark', '#16211D', '#EEF3F0', '#B4C0BA'] };
const ANCHO = 393, HUECO = 56, LADO = 6 * ANCHO + 5 * HUECO + 96;

/* [quién, paso, título, qué hace la persona y qué responde Finko, extras] */
const FILAS = [
  ['guardar', 'Guardar el dato, una sola vez', [
    ['claro', 'sin', 'Abre el pago de Claro', 'Debajo del valor, Finko le ofrece guardar el dato. Si no quiere, no pasa nada.'],
    ['claro', 'vacio', 'Toca "Guarda el dato para pagar"', 'Con una empresa empieza en la referencia. "Guardar" espera a que escriba.'],
    ['claro', 'pone', 'Lo copia de su factura', 'Lo escribe o lo pega.'],
    ['claro', 'con', 'Toca Guardar', 'Queda pegado al valor y tapado en parte.'],
    ['andres', 'pone', 'Le paga a una persona', 'Empieza en la llave de Bre-B, que puede ser un celular, un documento, un correo o una con @.'],
    ['andres', 'cuenta', 'Esa persona no tiene llave', 'Toca "Número de cuenta" y escoge el banco.']]],
  ['copiar', 'Copiarlo cuando va a pagar', [
    ['andres', 'con', 'Abre lo que le debe a Andrés', 'Ve la llave sin deslizar ni buscar.'],
    ['andres', 'copio', 'Toca "Copiar"', 'Ya puede pegarla en la app de su banco. Al volver, el pago sigue abierto.'],
    ['andres', 'ver', 'Toca la llave', 'La ve completa, para compararla. Ahí también la cambia.'],
    ['claro', 'falla', 'El celular no deja copiar', 'Finko se la muestra completa, para escribirla.'],
    ['dos', 'con', 'Tiene la llave y la cuenta', 'Cada una con su "Copiar".'],
    ['andres', 'que', 'En Principiante, toca "Su llave de Bre-B"', 'Finko le explica qué es. "Entendido" la cierra.', { nivel: 'principiante' }]]],
  ['quien', 'Con cada quien', [
    ['jfk', 'con', 'Un crédito', 'Hoy no se puede. Guarda la referencia o el número de cuenta para pagar.'],
    ['epm', 'con', 'Un servicio público', 'El contrato, aunque el valor cambie cada mes.'],
    ['claro', 'con', 'Un pago vencido', 'El dato sigue ahí.', { vencido: true }],
    ['claro', 'con', 'Ya lo pagó', 'También sigue ahí, para el próximo mes.', { pagado: true }],
    ['andres', 'signo', 'En Principiante', 'La palabra "llave" lleva un signo de pregunta.', { nivel: 'principiante' }],
    ['jfk', 'con', 'En Avanzado', 'Igual, sin signos de pregunta. En Intermedio tampoco.', { nivel: 'avanzado' }]]],
  ['cambiar', 'Corregirlo o quitarlo', [
    ['claro', 'ver', 'Toca el número', 'Lo ve completo, con "Cambiar" debajo.'],
    ['claro', 'cambia', 'Toca "Cambiar"', 'La misma ventana, con lo que ya había escrito.'],
    ['claro', 'mal', 'Escribe el número de una tarjeta', 'Finko no lo recibe y le dice por qué.'],
    ['claro', 'quito', 'Toca "Quitar este dato"', 'Se borra, y se puede deshacer.']]],
  ['otros', 'En otros celulares', [
    ['andres', 'con', 'Celular mediano', 'Cabe en un solo renglón.', { w: 360, h: 740 }],
    ['andres', 'con', 'Celular muy pequeño', '"Copiar" baja y nada se corta.', { w: 320, h: 640, baja: true }],
    ['andres', 'con', 'Letra grande', 'La llave y "Copiar" crecen.', { w: 320, h: 640, letra: 130, baja: true }],
    ['claro', 'pone', 'Letra grande, al escribirlo', 'Todo cabe sin deslizar.', { w: 320, h: 640, letra: 130 }],
    ['largo', 'ver', 'Una llave muy larga', 'Un correo largo se ve completo, en varios renglones.', { baja: true }]]],
];
const ENCONTRE = [
  ['Queda en la nube si hay cuenta.', 'También en la copia de seguridad, que solo se protege si se le pone contraseña. Falta decirlo en Privacidad.'],
  ['En una tarjeta de crédito no va.', 'Su número no se guarda. Ese pago se hace en la app del banco.'],
  ['La referencia también va tapada.', 'Puede servir para consultar una factura. Falta comprobarlo con cada empresa, por eso la app no lo dirá.'],
  ['Mira solo la fila del dato y sus ventanas.', 'Lo demás es la app de hoy: DISEÑO ANTERIOR. En Fijos nuevo, este dato será un renglón de la factura.'],
];

const TABLEROS = [{ archivo: 'Q-pagar.dc.html', titulo: 'El dato para pagar', filas: FILAS.map((f) => f[0]), encontre: ENCONTRE }];

const servidor = await levantarServidor();
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const COMUN = { frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' };
async function foto(tema, [quien, paso, , , { w = 393, h = 852, letra = 100, nivel = 'intermedio', vencido = false, pagado = false, baja = false } = {}]) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  await c.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel, tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1420000, activa: true }],
    gastos: pagado ? [{ id: 'g1', compromisoId: 'claro', categoria: 'Gastos fijos', descripcion: 'Claro', monto: 62900, fecha: '2026-12-21', cuentaId: 'c1' }] : [],
    compromisos: [
      { id: 'epm', tipo: 'fijo', descripcion: 'EPM', categoria: 'Servicios públicos', monto: 236400, diaPago: 28, ...COMUN },
      { id: 'claro', tipo: 'fijo', descripcion: 'Claro', categoria: 'Celular', monto: 62900, diaPago: vencido ? 18 : 29, ...COMUN },
      { id: 'andres', tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar', saldoTotal: 800000, cuotaMensual: 200000, tasa: 0, diaPago: 28, ...COMUN },
      { id: 'jfk', tipo: 'deuda-entidad', descripcion: 'JFK', categoria: 'Libre inversión', saldoTotal: 6200000, cuotaMensual: 410000, tasa: 0.22, tasaUnidad: 'EA', diaPago: 29, ...COMUN },
    ] }));
  const id = quien === 'largo' || quien === 'dos' ? 'andres' : quien;
  await p.goto(`${servidor.url}/${id === 'epm' || id === 'claro' ? '#fijos' : '#deudas'}`);
  if (letra > 100) await p.addStyleTag({ content: `html{font-size:${letra}%!important}` });
  const abre = ['compromiso-detalle', 'fijo-ver', 'deuda-ver'].map((a) => `[data-action="${a}"][data-id="${id}"]`).join(',');
  await p.waitForSelector(abre, { state: 'attached' });
  await p.waitForTimeout(500);
  await p.evaluate((s) => document.querySelector(s).click(), abre);
  await p.waitForTimeout(600);
  await p.evaluate(async (a) => (await import('/docs/relevo/dato-para-pagar/pantallas.js')).pintar(...a), [quien, paso]);
  if (baja) await p.evaluate(() => document.querySelector('.dp').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(600);
  const src = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`;
  await c.close();
  return { src, w, h };
}

/* Una tira por fila: así el lienzo gasta un archivo y no seis. */
async function tira(tema, [clave, , pasos]) {
  const [t, fondo] = TEMAS[tema];
  const fotos = await Promise.all(pasos.map((x) => foto(t, x)));
  const alto = Math.max(...fotos.map((f) => f.h)) + 32, ancho = pasos.length * ANCHO + (pasos.length - 1) * HUECO + 32;
  const p = await nav.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1.5 });
  await p.setContent(`<body style="margin:0;padding:12px 16px;background:${fondo};display:flex;align-items:flex-start;gap:${HUECO}px">${fotos.map((f) => `<div style="flex:none;width:${ANCHO}px"><img src="${f.src}" style="display:block;width:${f.w}px;height:${f.h}px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</body>`);
  await p.screenshot({ path: path.join(sale, 'pagar', `${clave}-${tema}.jpg`), type: 'jpeg', quality: 80 });
  await p.close();
}

await mkdir(path.join(sale, 'pagar'), { recursive: true });
const medidas = (pasos) => ({ ancho: pasos.length * ANCHO + (pasos.length - 1) * HUECO + 32, alto: Math.max(...pasos.map((x) => x[4]?.h ?? 852)) + 32 });
const SOLO = process.env.FK_SOLO?.split(',');
for (const f of FILAS) if (!SOLO || SOLO.includes(f[0])) await Promise.all(Object.keys(TEMAS).map((t) => tira(t, f)));

const lado = (tema, { titulo: rotulo, filas: claves, encontre }) => {
  const [, fondo, tinta, apoyo] = TEMAS[tema];
  const col = (l) => `<div style="display: flex; gap: ${HUECO}px">${l.join('')}</div>`;
  const filas = FILAS.filter((f) => claves.includes(f[0])).map(([clave, titulo, pasos]) => {
    const m = medidas(pasos);
    return `<div style="margin-top: 56px; padding-top: 32px; border-top: 3px solid ${apoyo}; font-size: 48px; line-height: 60px; font-weight: 800">${esc(titulo)}</div>
${col(pasos.map((x) => `<div style="width: ${ANCHO}px; min-height: 92px; margin-bottom: 8px; display: flex; align-items: flex-end; font-size: 28px; line-height: 36px; font-weight: 700">${esc(x[2])}</div>`))}
<img src="pagar/${clave}-${tema}.jpg" width="${m.ancho}" height="${m.alto}" alt="${esc(`${titulo}: ${pasos.map((x) => x[2]).join('; ')}`)}" style="display: block; width: ${m.ancho}px; height: ${m.alto}px; margin-left: -16px">
${col(pasos.map((x) => `<div style="width: ${ANCHO}px; margin-top: 4px; font-size: 24px; line-height: 33px; color: ${apoyo}">${esc(x[3])}</div>`))}`;
  }).join('\n');
  return `<div style="box-sizing: border-box; width: ${LADO}px; padding: 48px; background: ${fondo}; color: ${tinta}; font-family: Onest, 'Helvetica Neue', Arial, sans-serif">
<div style="font-size: 88px; line-height: 104px; font-weight: 800">${rotulo}</div>
${filas}
<div style="margin-top: 56px; padding-top: 32px; border-top: 3px solid ${apoyo}; font-size: 48px; line-height: 60px; font-weight: 800">Qué encontré, para que decidas</div>
<div style="display: flex; gap: ${HUECO}px; margin-top: 20px">${encontre.map(([a, b]) => `<div style="flex: 1; padding: 24px 28px; border-radius: 24px; background: #F9DE9C; color: #573500; font-size: 28px; line-height: 38px"><b>${esc(a)}</b><br>${esc(b)}</div>`).join('')}</div>
</div>`;
};
for (const tablero of TABLEROS) {
const html = `<div style="display: flex; align-items: stretch; width: ${LADO * 2}px">${lado('claro', tablero)}${lado('oscuro', tablero)}</div>`;
const regla = await nav.newPage();
await regla.goto(`${servidor.url}/index.html`);
await regla.setContent(`<base href="${servidor.url}/"><style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:400 800}body{margin:0}</style>${html}`);
await regla.evaluate(() => document.fonts.ready);
const h = await regla.evaluate(() => Math.ceil(document.body.querySelector('div').getBoundingClientRect().height));
await writeFile(path.join(sale, tablero.archivo), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>5 Fijos y 6 Deudas · ${tablero.titulo}</title>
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
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${LADO * 2},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
console.log(tablero.archivo, JSON.stringify({ w: LADO * 2, h }));
await regla.close();
}
await nav.close();
servidor.cerrar();
