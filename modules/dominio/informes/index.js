/**
 * informes/index.js - la hoja "Tu informe" y su descarga (ADR 233).
 *
 * La abren la fila "Descargar un informe" de Ajustes y la tarjeta "Tu
 * informe" de Análisis (`informe-abrir`). Al cambiar el periodo dice cuántos
 * movimientos trae; al enviar, arma el PDF o el Excel en el teléfono y lo
 * descarga. Los generadores se cargan con `import()` al abrir la hoja: no
 * pesan en el arranque. Lee `S`, no importa el `index.js` de ningún dominio
 * (ADN 10).
 */

import { S } from '../../core/state.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { mostrarToast } from '../../ui/toast.js';
import { announce } from '../../infra/a11y.js';
import { hoy } from '../../infra/utils.js';
import { descargarArchivo } from '../../infra/csv.js';
import { esPerfilNino } from '../../infra/perfiles.js';
import { movimientosCompletos } from '../movimientos/logic.js';
import { datosDelInforme, rangoDelInforme, etiquetaDePeriodo } from './logic.js';
import { htmlHojaInforme, textoDelPeriodo, textoDelBoton } from './view.js';

const _TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const _TIPO_PDF = 'application/pdf';

/** @type {Promise<typeof import('./excel.js')>|null} */
let _excel = null;
const _cargarExcel = () => (_excel ??= import('./excel.js'));
/** @type {Promise<typeof import('./pdf.js')>|null} */
let _pdf = null;
const _cargarPdf = () => (_pdf ??= import('./pdf.js'));

/** El isotipo de Finko, el mismo ícono de la app (lo guarda el SW). */
const _RUTA_LOGO = './assets/icons/icon-192.png';
/** @type {Promise<{ bytes: Uint8Array, ancho: number, alto: number } | null> | null} */
let _logo = null;

/**
 * El isotipo en JPEG para la cabecera del PDF: el ícono pintado sobre blanco
 * en un canvas. Si algo falla (sin canvas, sin la imagen), el PDF sale sin
 * logo: nunca frena la descarga.
 */
function _cargarLogo() {
  return (_logo ??= new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || typeof canvas.toBlob !== 'function') { resolve(null); return; }
    const espera = setTimeout(() => resolve(null), 3000);
    const listo = (logo) => { clearTimeout(espera); resolve(logo); };
    const img = new Image();
    img.onerror = () => listo(null);
    img.onload = () => {
      try {
        const lado = img.naturalWidth || 192;
        canvas.width = lado;
        canvas.height = lado;
        ctx.fillStyle = '#fbf6ec'; // la baldosa crema de la cabecera (ADR 240)
        ctx.fillRect(0, 0, lado, lado);
        ctx.drawImage(img, 0, 0, lado, lado);
        canvas.toBlob((blob) => {
          if (!blob) { listo(null); return; }
          blob.arrayBuffer().then(
            (buffer) => listo({ bytes: new Uint8Array(buffer), ancho: lado, alto: lado }),
            () => listo(null),
          );
        }, 'image/jpeg', 0.92);
      } catch {
        listo(null);
      }
    };
    img.src = _RUTA_LOGO;
  }).then((logo) => {
    // Un intento fallido no se guarda: la próxima descarga vuelve a probar.
    if (!logo) _logo = null;
    return logo;
  }));
}

const _overlay = () => document.getElementById('modal-informe');
const _cuerpo = () => document.getElementById('modal-informe-body');

/** Las colecciones de `S` que el informe lee. */
function _fuentes() {
  return {
    gastos:                   S.gastos,
    ingresosPuntuales:        S.ingresosPuntuales,
    aportes:                  S.ahorro?.aportes,
    transferencias:           S.transferencias,
    personales:               S.personales,
    categoriasPersonalizadas: S.categoriasPersonalizadas,
    compromisos:              S.compromisos,
    ajustesSaldo:             S.ajustesSaldo,
    metas:                    S.metas,
    apartados:                S.apartados,
    inversiones:              S.inversiones,
    cuentas:                  S.cuentas,
  };
}

/** Lo que el formulario pide ahora: la clave del periodo y las fechas. */
function _leerFormulario(form) {
  const datos = new FormData(form);
  return {
    periodo: String(datos.get('periodo') ?? 'mes'),
    formato: datos.get('formato') === 'xlsx' ? 'xlsx' : 'pdf',
    desde: String(datos.get('desde') ?? ''),
    hasta: String(datos.get('hasta') ?? ''),
  };
}

/** El rango y cuántos movimientos trae, o null si las fechas no sirven. */
function _resumen({ periodo, desde, hasta }, hoyISO) {
  const rango = rangoDelInforme(periodo, hoyISO, { desde, hasta });
  if (!rango) return null;
  const movimientos = movimientosCompletos(_fuentes())
    .filter(m => typeof m?.fecha === 'string' && m.fecha >= rango.desde && m.fecha <= rango.hasta)
    .length;
  return { ...rango, etiqueta: etiquetaDePeriodo(rango.desde, rango.hasta), movimientos };
}

/** Repinta lo que depende de lo elegido: las fechas a mano, la línea de cuánto trae y el botón. */
function _alCambiar(form) {
  const hoyISO = hoy();
  const estado = _leerFormulario(form);
  const fechas = form.querySelector('[data-informe-fechas]');
  if (fechas) fechas.hidden = estado.periodo !== 'fechas';
  const linea = form.querySelector('[data-informe-cuenta]');
  if (linea) linea.textContent = textoDelPeriodo(_resumen(estado, hoyISO));
  const boton = form.querySelector('[data-informe-descargar]');
  if (boton) boton.textContent = textoDelBoton(estado.formato);
}

function _abrir() {
  if (esPerfilNino()) return;
  const overlay = _overlay();
  const cuerpo = _cuerpo();
  if (!overlay || !cuerpo) return;
  const hoyISO = hoy();
  // Las fechas a mano arrancan en el mes que va: lo más pedido.
  const estado = { periodo: 'mes', formato: 'pdf', desde: `${hoyISO.slice(0, 8)}01`, hasta: hoyISO };
  cuerpo.innerHTML = htmlHojaInforme({ ...estado, hoyISO, resumen: _resumen(estado, hoyISO) });
  abrirModal(overlay);
  _cargarPdf().catch(() => {});
  _cargarExcel().catch(() => {});
}

/** Arma el archivo del formato elegido. */
async function _archivo(formato, datos, ahora) {
  if (formato === 'xlsx') {
    const { excelDelInforme } = await _cargarExcel();
    return { bytes: excelDelInforme(datos, { fecha: ahora }), extension: 'xlsx', tipo: _TIPO_XLSX, nombre: 'Excel' };
  }
  const [{ pdfDelInforme }, logo] = await Promise.all([_cargarPdf(), _cargarLogo()]);
  const nombre = String(S.perfil?.nombre ?? '').trim();
  return { bytes: pdfDelInforme(datos, { fecha: ahora, logo, nombre }), extension: 'pdf', tipo: _TIPO_PDF, nombre: 'PDF' };
}

/** Arma el informe del periodo y lo descarga. */
async function _descargar(form) {
  const hoyISO = hoy();
  const estado = _leerFormulario(form);
  const rango = rangoDelInforme(estado.periodo, hoyISO, estado);
  if (!rango) {
    announce(textoDelPeriodo(null), 'assertive');
    form.querySelector('#informe-desde')?.focus();
    return;
  }
  const boton = form.querySelector('[data-informe-descargar]');
  if (boton) boton.disabled = true;
  try {
    const ahora = new Date();
    const datos = datosDelInforme(_fuentes(), { ...rango, ahora, hoyISO });
    const archivo = await _archivo(estado.formato, datos, ahora);
    descargarArchivo(`finko-informe-${rango.desde}-al-${rango.hasta}.${archivo.extension}`, archivo.bytes, archivo.tipo);
    const overlay = _overlay();
    if (overlay) cerrarModal(overlay);
    mostrarToast({ titulo: 'Descargaste tu informe', detalle: `${datos.periodo.etiqueta}, en ${archivo.nombre}.`, icono: 'download' });
  } catch (err) {
    console.error('[informes] no se pudo armar el informe:', err);
    announce('No se pudo armar el informe. Intenta de nuevo.', 'assertive');
  } finally {
    if (boton) boton.disabled = false;
  }
}

/**
 * El PDF de un mes, desde el botón del mes en Movimientos (ADR 240 D1): el
 * mismo informe, con el mes entero y todas tus cuentas, sin pasar por la hoja.
 */
async function _pdfDelMes(el) {
  const mes = el?.dataset?.mes;
  if (esPerfilNino() || !/^\d{4}-\d{2}$/.test(mes ?? '')) return;
  const [a, m] = mes.split('-').map(Number);
  const desde = `${mes}-01`;
  const hasta = `${mes}-${String(new Date(a, m, 0).getDate()).padStart(2, '0')}`;
  try {
    const ahora = new Date();
    const datos = datosDelInforme(_fuentes(), { desde, hasta, ahora, hoyISO: hoy() });
    const archivo = await _archivo('pdf', datos, ahora);
    descargarArchivo(`finko-informe-${desde}-al-${hasta}.pdf`, archivo.bytes, archivo.tipo);
    mostrarToast({ titulo: 'Descargaste tu informe', detalle: `${datos.periodo.etiqueta}, en PDF.`, icono: 'download' });
  } catch (err) {
    console.error('[informes] no se pudo armar el PDF del mes:', err);
    announce('No se pudo armar el informe. Intenta de nuevo.', 'assertive');
  }
}

export function initInformes() {
  registrarAccion('informe-abrir', _abrir);
  registrarAccion('informe-pdf-mes', _pdfDelMes);
  document.addEventListener('change', (e) => {
    const form = e.target?.closest?.('[data-informe-form]');
    if (form) _alCambiar(form);
  });
  document.addEventListener('submit', (e) => {
    const form = e.target?.closest?.('[data-informe-form]');
    if (!form) return;
    e.preventDefault();
    _descargar(form);
  });
}
