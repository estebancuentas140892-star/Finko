/**
 * capturas.mjs - cómo se ve Finko hoy en el teléfono, en imágenes.
 *
 * Una referencia vieja hace que el diseño parta de una app que ya no existe,
 * así que las capturas salen siempre de lo que hay en disco y cada corrida
 * borra las anteriores antes de escribir. Datos inventados, siempre los mismos.
 *
 * Uso:
 *   pnpm capturas                 lo aprobado, en docs/capturas/ (se sube al repositorio)
 *   pnpm capturas <carpeta>       todas las secciones, en claro y en oscuro y con
 *                                 más detalle, para adjuntarlas a un pedido a Claude Design
 *   pnpm capturas <carpeta> a,b   solo las pantallas "a" y "b"
 *
 * El lienzo "Finko · Rediseño" se arma con `pnpm run lienzo` (scripts/lienzo.mjs).
 *
 * Variables:
 *   CHROMIUM=<ruta>       otro navegador ya instalado
 *   FK_VIEWPORT=320x568   otro tamaño de teléfono
 *
 * Si una pantalla falla, sigue con las demás y al final dice cuáles. Sale con
 * código 1 si falla alguna de las aprobadas: es la referencia de todas las cuentas.
 */

import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import configE2E from '../playwright.config.js';
import { sembrar, estadoBase } from '../tests/e2e/helpers/estado.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APROBADO = path.join(RAIZ, 'docs', 'capturas');

/** Redmi Note 11: el teléfono de referencia del proyecto. */
export const TELEFONO = {
  viewport: { width: 393, height: 873 },
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 13; 2201117TG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Mobile Safari/537.36',
  locale: 'es-CO',
};
if (/^\d+x\d+$/.test(process.env.FK_VIEWPORT ?? '')) {
  const [width, height] = process.env.FK_VIEWPORT.split('x').map(Number);
  TELEFONO.viewport = { width, height };
}

// ── PANTALLAS ────────────────────────────────────────────────────
//
// Agregar una pantalla es agregar una entrada. Campos:
// - nombre : archivo sin extensión; estable, porque los documentos lo citan.
// - titulo : lo que dice el índice.
// - ruta   : el hash al que se navega.
// - listo  : selector que dice que la pantalla terminó de pintarse.
// - antes  : (opcional) lo que se toca para llegar (un botón, un formulario).
// - estado : (opcional) cambia el escenario; `null` es un teléfono vacío.
// - entera : (opcional) saca toda la pantalla, no solo lo que cabe.
// - oscuro : (opcional) lo aprobado también sale en oscuro.

const conNivel = (nivel) => (e) => ({ ...e, config: { ...e.config, nivel } });
/** Gasté, pregunta por pregunta; la 4 es la factura. */
const llenarGasto = async (page, hasta) => {
  await abrirMas(page);
  await page.locator('.ent [data-action="apunte-escribir"]').click();
  for (const t of ['2', '2', '000']) await page.click(`#mano-teclas [data-tecla="${t}"]`);
  if (hasta > 1) await page.click('#mano-pie button');
  if (hasta > 2) await page.click('.preg-rejilla [data-valor="Restaurantes"]');
  if (hasta < 4) return;
  await page.waitForTimeout(300);
  await page.click('#mano-pie button');
};
const abrirMas = (page) => page.locator('.nav-item--registrar').click();

/**
 * Las que ya tienen el aspecto aprobado (docs/contexto/aspecto-telefono.md).
 * Una sección pasa acá el día en que su diseño aprobado llega a la app.
 */
export const APROBADAS = [
  { nombre: 'inicio-sin-cuentas', titulo: 'Inicio, sin cuentas', ruta: '#dash', listo: '#hero-lugares .pu-sitio', estado: () => estadoBase({ perfil: { nombre: 'Laura' }, cuentas: [] }), oscuro: true },
  { nombre: 'inicio-principiante', titulo: 'Inicio, Principiante', ruta: '#dash', listo: '#sec-dash.active', estado: conNivel('principiante'), entera: true },
  { nombre: 'inicio-intermedio', titulo: 'Inicio, Intermedio', ruta: '#dash', listo: '#sec-dash.active', entera: true, oscuro: true },
  { nombre: 'inicio-avanzado', titulo: 'Inicio, Avanzado', ruta: '#dash', listo: '#sec-dash.active', estado: conNivel('avanzado'), entera: true },
  { nombre: 'dia-a-dia', titulo: 'Gastos: Día a día', ruta: '#gast', listo: '#sec-gast.active', entera: true, oscuro: true },
  { nombre: 'fijos', titulo: 'Gastos: Fijos', ruta: '#fijos', listo: '#sec-compromisos.active #lista-compromisos', entera: true },
  { nombre: 'deudas', titulo: 'Gastos: Deudas', ruta: '#deudas', listo: '#sec-compromisos.active #lista-compromisos', entera: true },
  { nombre: 'limites', titulo: 'Gastos: Límites', ruta: '#presupuesto', listo: '#sec-presupuesto.active .dia-cabeza', entera: true },
  {
    nombre: 'fijos-vacio', titulo: 'Una sección vacía', ruta: '#fijos', listo: '#sec-compromisos.active',
    estado: (e) => ({ ...e, compromisos: [], gastos: e.gastos.filter((g) => !g.compromisoId) }),
  },
  { nombre: 'mas-en-inicio', titulo: 'El + en Inicio', ruta: '#dash', antes: abrirMas, listo: '#modal-mano[data-open] .ent' },
  { nombre: 'mas-en-dia-a-dia', titulo: 'El + en Día a día', ruta: '#gast', antes: abrirMas, listo: ':is(#modal-anotar, #modal-mano)[data-open]' },
  { nombre: 'gaste-cuanto', titulo: 'Gasté: cuánto fue', ruta: '#gast', antes: (page) => llenarGasto(page, 1), listo: '#modal-mano[data-pantalla="preguntas"] #mano-monto' },
  { nombre: 'gaste-en-que', titulo: 'Gasté: en qué fue', ruta: '#gast', antes: (page) => llenarGasto(page, 2), listo: '#modal-mano .preg-rejilla' },
  { nombre: 'gaste-con-que', titulo: 'Gasté: con qué pagaste', ruta: '#gast', antes: (page) => llenarGasto(page, 3), listo: '#modal-mano[data-pantalla="preguntas"]' },
  { nombre: 'gaste-factura', titulo: 'Gasté: la factura', ruta: '#gast', antes: (page) => llenarGasto(page, 4), listo: '#modal-factura[data-open]:not([data-sale])' },
  { nombre: 'mas', titulo: 'Más', ruta: '#mas', listo: '#sec-mas.active' },
  {
    nombre: 'buscar', titulo: 'Buscar', ruta: '#mas',
    antes: (page) => page.locator('#sec-mas [data-action="buscar-abrir"]:visible').click(),
    listo: '#modal-buscar[data-open]',
  },
  { nombre: 'primer-uso-1', titulo: 'Primer uso: el nombre', ruta: '', estado: null, listo: '#onboarding-nombre' },
  {
    nombre: 'primer-uso-2', titulo: 'Primer uso: dónde está el dinero', ruta: '', estado: null,
    antes: async (page) => {
      await page.locator('#onboarding-nombre').fill('Laura');
      await page.locator('#onboarding .pu-casilla__marca').click();
      await page.locator('#form-onboarding [type="submit"]').click();
    },
    listo: '.pu--tarjetas',
  },
  {
    nombre: 'primer-uso-3', titulo: 'Primer uso: cuánto hay', ruta: '', estado: null,
    antes: async (page) => {
      await page.locator('#onboarding-nombre').fill('Laura');
      await page.locator('#onboarding .pu-casilla__marca').click();
      await page.locator('#form-onboarding [type="submit"]').click();
      await page.waitForTimeout(420); // dos toques seguidos cuentan como uno
      await page.locator('.tl-tarjeta[data-tarjeta="nequi"] .tl-cara').click();
      await page.locator('#lugar-monto').fill('420000');
    },
    listo: '#lugares-titulo',
  },
];

/** Las que esperan su diseño: sirven para mostrar qué tienen, no para copiarlas. */
export const SIN_DISENO = [
  { nombre: 'fondo', titulo: 'Ahorro: Fondo', ruta: '#fondo', listo: '#sec-fondo.active', entera: true },
  { nombre: 'reservas', titulo: 'Ahorro: Reservas', ruta: '#apartados', listo: '#sec-apartados.active', entera: true },
  { nombre: 'metas', titulo: 'Ahorro: Metas', ruta: '#metas', listo: '#sec-metas.active', entera: true },
  { nombre: 'inversion', titulo: 'Ahorro: Inversión', ruta: '#inversion', listo: '#sec-inversion.active', entera: true },
  { nombre: 'mis-cuentas', titulo: 'Mis cuentas', ruta: '#tesoreria', listo: '#sec-tesoreria.active', entera: true },
  { nombre: 'movimientos', titulo: 'Movimientos', ruta: '#movimientos', listo: '#sec-movimientos.active', entera: true },
  { nombre: 'me-deben', titulo: 'Me deben', ruta: '#personales', listo: '#sec-personales.active', entera: true },
  { nombre: 'calendario', titulo: 'Calendario', ruta: '#agenda', listo: '#sec-agenda.active', entera: true },
  { nombre: 'analisis', titulo: 'Análisis', ruta: '#analisis', listo: '#sec-analisis.active', entera: true },
  { nombre: 'ajustes', titulo: 'Ajustes', ruta: '#config', listo: '#sec-config.active', entera: true },
];

// ── ESCENARIO ────────────────────────────────────────────────────
//
// Una persona con un mes normal: tres cuentas, el salario, gastos del mes,
// fijos al día, deudas con entidades y con personas (una cuota vencida),
// una meta, el fondo de emergencia y límites (uno pasado).

// El mismo "hoy" de las pantallas del lienzo: así una captura solo cambia
// cuando cambia la app, no porque pasó un día.
export const HOY = new Date('2026-12-22T12:00:00');

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function masDias(n, desde = HOY) {
  const d = new Date(desde);
  d.setDate(d.getDate() + n);
  return d;
}

/** Mismo día, `n` meses después (el día ya viene en 28 o menos). */
function masMeses(d, n) {
  return new Date(d.getFullYear(), d.getMonth() + n, d.getDate(), 12);
}

/** Sin días 29 a 31: así el día de pago existe en todos los meses. */
function sinFinDeMes(d, paso) {
  let r = new Date(d);
  while (r.getDate() > 28) r = masDias(paso, r);
  return r;
}

/** Un día del mes en curso que ya pasó (hoy, si `dia` aún no llega). */
const delMes = (dia) => iso(new Date(HOY.getFullYear(), HOY.getMonth(), Math.min(dia, HOY.getDate()), 12));

const pagos = [];

/**
 * Un fijo o una deuda con su pago anterior hecho y el próximo en `enDias`
 * (negativo: ya pasó sin pagar, la cuota vencida). Nace poco antes del pago
 * anterior: un fijo cubre un vencimiento por pago (ADR 187 D2) y así no
 * arrastra meses sin pagar.
 */
function compromiso(c, enDias) {
  const proximo = sinFinDeMes(masDias(enDias), enDias < 0 ? -1 : 1);
  const anterior = masMeses(proximo, -1);
  const monto = c.tipo === 'fijo' ? c.monto : c.cuotaMensual;
  pagos.push({
    id: `pago-${c.id}`, compromisoId: c.id, categoria: c.tipo === 'fijo' ? 'Gastos fijos' : 'Deudas',
    descripcion: c.descripcion, monto, fecha: iso(anterior), cuentaId: 'c1',
  });
  return { frecuencia: 'Mensual', activo: true, ...c, diaPago: proximo.getDate(), fechaCreacion: iso(masDias(-10, anterior)) };
}

function escenario() {
  const compromisos = [
    compromiso({ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_350_000, categoria: 'Arriendo' }, 4),
    compromiso({ id: 'f2', tipo: 'fijo', descripcion: 'EPM', monto: 236_400, categoria: 'Servicios públicos' }, 9),
    compromiso({ id: 'f3', tipo: 'fijo', descripcion: 'Claro hogar', monto: 119_900, categoria: 'Internet y TV' }, 15),
    compromiso({ id: 'f4', tipo: 'fijo', descripcion: 'Netflix', monto: 44_900, categoria: 'Streaming' }, 20),
    compromiso({ id: 'f5', tipo: 'fijo', descripcion: 'Gimnasio', monto: 99_000, categoria: 'Gimnasio' }, 24),
    compromiso({
      id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito',
      saldoTotal: 1_450_000, cupoTotal: 3_000_000, cuotaMensual: 180_000, tasa: 0.28, tasaUnidad: 'EA',
    }, 6),
    compromiso({
      id: 'd2', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión',
      saldoTotal: 6_200_000, cuotaMensual: 410_000, tasa: 0.22, tasaUnidad: 'EA',
    }, -4),
    compromiso({
      id: 'd3', tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar',
      saldoTotal: 800_000, cuotaMensual: 200_000, tasa: 0,
    }, 12),
    compromiso({
      id: 'd4', tipo: 'deuda-personal', descripcion: 'Natillera de la oficina', categoria: 'Natillera',
      saldoTotal: 300_000, cuotaMensual: 50_000, tasa: 0,
    }, 17),
  ];
  const diaDeHoy = HOY.getDate();
  const gasto = (id, descripcion, monto, categoria, hace, cuentaId = 'c1') =>
    ({ id, descripcion, monto, categoria, fecha: delMes(diaDeHoy - hace), cuentaId });
  return estadoBase({
    perfil: { nombre: 'Laura', smmlv: 1_750_905 },
    cuentas: [
      {
        id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_870_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z',
        exenta4x1000: true, cuotaManejo: { monto: 18_000, diaCobro: 5 }, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] },
      },
      { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'c3', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 95_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
    ],
    ingresos: [
      { id: 'i1', descripcion: 'Salario', monto: 4_200_000, frecuencia: 'Mensual', diaPago: sinFinDeMes(masDias(8), 1).getDate(), activo: true, fechaCreacion: '2026-01-01' },
    ],
    gastos: [
      gasto('g1', 'Almuerzo de trabajo', 22_000, 'Restaurantes', 0, 'c2'),
      gasto('g2', 'Café con pan', 9_500, 'Café', 0, 'c3'),
      gasto('g3', 'Mercado de la semana', 186_300, 'Mercado', 1),
      gasto('g4', 'Taxi a la casa', 16_800, 'Bus, taxi y apps', 1, 'c2'),
      gasto('g5', 'Cena con amigos', 118_000, 'Restaurantes', 3),
      gasto('g6', 'Gasolina', 120_000, 'Moto', 5),
      gasto('g7', 'Droguería', 38_700, 'Salud', 6, 'c2'),
      gasto('g8', 'Domicilio', 46_000, 'Restaurantes', 8, 'c2'),
      gasto('g9', 'Chaqueta', 189_900, 'Ropa', 10),
      gasto('g10', 'Mercado del mes', 412_600, 'Mercado', 12),
      gasto('g11', 'Cine', 52_000, 'Entretenimiento', 14, 'c2'),
      gasto('g12', 'Comida del perro', 74_900, 'Mascotas', 16),
      ...pagos,
    ],
    compromisos,
    presupuestos: [
      { id: 'p1', categoria: 'Restaurantes', montoMensual: 150_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'p2', categoria: 'Mercado', montoMensual: 900_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'p3', categoria: 'Bus, taxi y apps', montoMensual: 150_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
    ],
    metas: [
      { id: 'm1', nombre: 'Viaje a San Andrés', montoObjetivo: 4_000_000, montoActual: 1_350_000, fechaCreacion: '2026-01-01' },
      { id: 'm2', nombre: 'Computador nuevo', montoObjetivo: 3_200_000, montoActual: 2_480_000, fechaCreacion: '2026-03-01' },
    ],
    personales: [
      { id: 'pe1', persona: 'Camila', monto: 250_000, pagado: 100_000, fecha: iso(masDias(-40)), fechaLimite: iso(masDias(20)), liquidado: false, fechaCreacion: `${iso(masDias(-40))}T00:00:00.000Z` },
      {
        id: 'pe2', persona: 'Andrés Gómez', monto: 500_000, pagado: 200_000, capitalPagado: 200_000, motivo: 'Para el arriendo', cuentaId: 'c1',
        fecha: iso(masDias(-29)), fechaLimite: iso(masDias(-3)), liquidado: false, fechaCreacion: `${iso(masDias(-29))}T00:00:00.000Z`,
        abonos: [
          { fecha: iso(masDias(-21)), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' },
          { fecha: iso(masDias(-7)), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' },
        ],
      },
      { id: 'pe3', persona: 'Tía Marta', monto: 250_000, pagado: 0, motivo: 'Para el mercado', fecha: iso(masDias(-60)), liquidado: false, fechaCreacion: `${iso(masDias(-60))}T00:00:00.000Z` },
      {
        id: 'pe4', persona: 'Laura', monto: 150_000, pagado: 150_000, capitalPagado: 150_000, motivo: 'Para el bus', cuentaId: 'c2',
        fecha: iso(masDias(-30)), fechaLimite: iso(masDias(-2)), liquidado: true, fechaCreacion: `${iso(masDias(-30))}T00:00:00.000Z`,
        abonos: [{ fecha: iso(masDias(-11)), monto: 150_000, aCapital: 150_000, aInteres: 0, cuentaId: 'c2' }],
      },
    ],
    ahorro: {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_100_000 },
      aportes: [{ id: 'ap1', monto: 300_000, fecha: delMes(1), nota: 'Aporte de la quincena' }],
    },
  });
}

/** Una sola vez: `compromiso()` va juntando los pagos y otra vuelta los repetiría. */
export const ESCENARIO = escenario();

// ── SERVIDOR ─────────────────────────────────────────────────────

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** El servidor de los E2E, con su comando y su espera, en un puerto propio. */
export async function levantarServidor(carpeta = RAIZ) {
  const puerto = await puertoLibre();
  const [programa, ...args] = configE2E.webServer.command.split(' ');
  args[args.length - 1] = String(puerto);
  const proceso = spawn(programa, args, { cwd: carpeta, stdio: 'ignore', windowsHide: true });
  const url = `http://localhost:${puerto}`;
  const limite = Date.now() + (configE2E.webServer.timeout ?? 15_000);
  while (Date.now() < limite) {
    if (proceso.exitCode !== null) break;
    try {
      if ((await fetch(`${url}/index.html`)).ok) return { url, cerrar: () => proceso.kill() };
    } catch { /* todavía no escucha */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  proceso.kill();
  throw new Error(`El servidor (${configE2E.webServer.command}) no respondió en ${url}`);
}

// ── CAPTURA ──────────────────────────────────────────────────────

/** Espera a que las letras carguen y a que pasen los fundidos de entrada. */
export async function asentar(page, conFoco = false) {
  await page.evaluate(async (foco) => {
    await document.fonts.ready;
    const el = document.activeElement;
    if (!foco && el && el.matches('input, textarea')) el.blur();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, conFoco);
  await page.waitForTimeout(400);
}

/** El teléfono tan alto como la pantalla: con `fullPage` la barra de abajo queda en la mitad. */
async function estirar(page) {
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: TELEFONO.viewport.width, height: Math.max(alto, TELEFONO.viewport.height) });
}

/** Un contexto por captura: así una no hereda lo que guardó la anterior. */
async function sacarPantalla(navegador, opciones, { pantalla, tema }, archivo) {
  const contexto = await navegador.newContext({ ...TELEFONO, ...opciones, colorScheme: tema, serviceWorkers: 'block' });
  await contexto.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
  const page = await contexto.newPage();
  page.setDefaultTimeout(10_000);
  try {
    await page.clock.setFixedTime(HOY);
    if (pantalla.estado !== null) await sembrar(page, pantalla.estado?.(ESCENARIO) ?? ESCENARIO);
    await page.goto(`/${pantalla.ruta}`);
    if (pantalla.antes) await pantalla.antes(page);
    await page.locator(pantalla.listo).first().waitFor();
    if (pantalla.entera) await estirar(page);
    await asentar(page);
    await page.screenshot({
      path: archivo, animations: 'disabled', caret: 'hide',
      ...(archivo.endsWith('.jpg') ? { quality: 72 } : {}),
    });
  } finally {
    await contexto.close();
  }
}

// ── ÍNDICE DE LO APROBADO ────────────────────────────────────────

export async function cacheName() {
  const sw = await readFile(path.join(RAIZ, 'service-worker.js'), 'utf8');
  return sw.match(/const CACHE_NAME\s*=\s*'([^']+)'/)?.[1] ?? 'desconocido';
}

/** Tres por fila: caben en la pantalla de GitHub, también en el celular. */
function galeria(hechos) {
  const filas = ['| | | |', '|---|---|---|'];
  for (let i = 0; i < hechos.length; i += 3) {
    const tres = [0, 1, 2].map((n) => hechos[i + n]);
    filas.push(`| ${tres.map((h) => (h ? `**${h.titulo}**<br><img src="${h.archivo}" width="220" alt="${h.titulo}">` : '')).join(' | ')} |`);
  }
  return filas;
}

async function escribirIndice(hechos) {
  await writeFile(path.join(APROBADO, 'README.md'), [
    '# Así se ve lo aprobado',
    '',
    '> Este archivo responde **una sola pregunta: cómo se ve hoy en la app lo que el usuario ya aprobó.** Lo miran todas las cuentas antes de tocar una pantalla.',
    `> Lo escribe \`pnpm capturas\` (\`scripts/capturas.mjs\`): no se edita a mano. Sacado de la versión \`${await cacheName()}\`.`,
    '',
    '- **Datos inventados,** los mismos en todas: Laura, martes 22 de diciembre de 2026.',
    '- **Sirven para arreglar una pantalla que ya está,** con sus mismas piezas: la portada de color con la cifra grande, la hoja curva, las filas y los botones redondos. Las reglas están en [DISENO](../DISENO.md).',
    '- **Todas tienen el estilo aprobado** ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md)). Inicio y Primer uso, completos; las demás conservan su orden hasta que tengan su dibujo.',
    '- **Lo que no está aquí no se copia:** Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes funcionan, pero esperan su diseño: [APROBADO](../APROBADO.md).',
    '',
    ...galeria(hechos),
    '',
  ].join('\n'), 'utf8');
}

// ── PRINCIPAL ────────────────────────────────────────────────────

/** Qué sacar: `[pantalla, tema, archivo]` de cada captura. */
function trabajos(carpeta, solo) {
  if (!carpeta) {
    return APROBADAS.flatMap((p) => [
      { pantalla: p, tema: 'light', archivo: `${p.nombre}.jpg`, titulo: p.titulo },
      ...(p.oscuro ? [{ pantalla: p, tema: 'dark', archivo: `${p.nombre}-oscuro.jpg`, titulo: `${p.titulo}, en oscuro` }] : []),
    ]);
  }
  return [...APROBADAS, ...SIN_DISENO]
    .filter((p) => !solo || solo.includes(p.nombre))
    .flatMap((p) => [['light', 'claro'], ['dark', 'oscuro']]
      .map(([tema, sub]) => ({ pantalla: p, tema, archivo: `${sub}/${p.nombre}.png`, titulo: p.titulo })));
}

async function main() {
  const carpeta = process.argv[2];
  const salida = carpeta ? path.resolve(carpeta) : APROBADO;
  const lista = trabajos(carpeta, process.argv[3]?.split(','));

  for (const sub of carpeta ? ['claro', 'oscuro'] : ['']) {
    await rm(path.join(salida, sub), { recursive: true, force: true });
    await mkdir(path.join(salida, sub), { recursive: true });
  }

  const servidor = await levantarServidor();
  let navegador;
  const hechos = [];
  const fallas = [];
  try {
    // Dentro del try: si el navegador no abre, el servidor se cierra igual.
    navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
    // En el repositorio, lo justo para leer cada texto sin que pese.
    const opciones = { baseURL: servidor.url, deviceScaleFactor: carpeta ? 2 : 1.5 };
    // De a tres a la vez, cada una en su contexto. El índice sale en el orden de la lista.
    const listas = new Set();
    const pendientes = [...lista];
    await Promise.all([1, 2, 3].map(async () => {
      for (let t = pendientes.shift(); t; t = pendientes.shift()) {
        try {
          await sacarPantalla(navegador, opciones, t, path.join(salida, t.archivo));
          listas.add(t);
        } catch (err) {
          fallas.push(`${t.archivo}: ${String(err.message).split('\n')[0]}`);
        }
      }
    }));
    hechos.push(...lista.filter((t) => listas.has(t)));
  } finally {
    await navegador?.close();
    servidor.cerrar();
  }

  if (!carpeta) await escribirIndice(hechos);
  console.log(`${hechos.length} capturas en ${salida}`);
  if (fallas.length) {
    console.log(`\nFallaron ${fallas.length}:`);
    for (const f of fallas) console.log(`- ${f}`);
  }
  if (hechos.length === 0 || (!carpeta && fallas.length)) process.exitCode = 1;
}

// `scripts/lienzo.mjs` usa sus piezas sin sacar las capturas.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
