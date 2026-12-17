/**
 * categorias.js - acciones de "Tus categorías" en Ajustes (MEJ.3b y 3c,
 * ADR 229 D3 a D5).
 *
 * Contrato:
 * - Crear, cambiar nombre e ícono con el validador de siempre
 *   (`infra/categorias-propias.js`, ADR 058 D4): el nombre es único en toda
 *   la app.
 * - Cambiar el nombre reescribe cada gasto, gasto fijo y límite que usaba el
 *   viejo, y se guarda una sola vez (D3).
 * - Archivar saca la categoría de los formularios y deja lo guardado (D4).
 * - Borrar nunca borra un registro: sin registros, se borra con Deshacer;
 *   con registros, se pasan a otra o se archiva (D5).
 * - Vive en config porque Ajustes es su dueño; toca `S` directo como el
 *   resto del dominio y no importa Gastos ni Compromisos (ADN 10).
 */

import { S } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { confirmar } from '../../ui/confirm.js';
import { mostrarToast } from '../../ui/toast.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { renderAll } from '../../infra/render.js';
import { f } from '../../infra/utils.js';
import { genId } from '../../infra/crud.js';
import { wireIconoPicker } from '../../infra/icon-picker.js';
import { validarCategoriaPersonalizada, usosDeCategoria, textoUsos, pasarRegistros } from '../../infra/categorias-propias.js';
import { htmlNuevaCategoria, htmlFichaCategoria, htmlBorrarCategoria } from './categorias-view.js';

/** Repinta el panel de Ajustes (lo pasa config/index.js). */
let _repintar = () => {};

const _hoja = () => document.getElementById('modal-detalle-fila');
const _cuerpo = () => document.getElementById('detalle-fila-body');
const _propia = (id) => (S.categoriasPersonalizadas ?? []).find(c => c.id === id) ?? null;

/** Pinta una hoja de categorías y la abre si estaba cerrada. */
function _mostrar(html) {
  const hoja = _hoja();
  const cuerpo = _cuerpo();
  if (!hoja || !cuerpo) return null;
  cuerpo.innerHTML = html;
  if (!hoja.hasAttribute('data-open')) abrirModal(hoja);
  return cuerpo;
}

function _cerrar() {
  const hoja = _hoja();
  if (hoja?.hasAttribute('data-open')) cerrarModal(hoja);
}

/** Guarda, repinta la app y el panel. */
function _listo() {
  save();
  renderAll();
  _repintar();
}

const _datos = (form) => {
  const d = Object.fromEntries(new FormData(form));
  return { nombre: String(d.nombre ?? '').trim(), icono: String(d.icono ?? ''), seccion: d.seccion === 'fijo' ? 'fijo' : 'gasto' };
};

// ── NUEVA (D3) ────────────────────────────────────────────────────

function _abrirNueva() {
  const cuerpo = _mostrar(htmlNuevaCategoria());
  const form = cuerpo?.querySelector('#form-cat-propia');
  if (!form) return;
  wireIconoPicker(form.querySelector('[data-icono-picker="cat-propia-icono"]'));
  form.addEventListener('submit', (e) => { e.preventDefault(); _crear(form); });
  form.querySelector('#cat-propia-nombre')?.focus();
}

function _crear(form) {
  const datos = _datos(form);
  const validar = (d) => validarCategoriaPersonalizada(d, S.categoriasPersonalizadas ?? []);
  const errores = validar(datos);
  if (errores.length) { mostrarErroresForm(form, errores, undefined, () => validar(_datos(form))); return; }
  S.categoriasPersonalizadas.push({ id: genId(), fechaCreacion: new Date().toISOString(), nombre: datos.nombre, icono: datos.icono, seccion: datos.seccion });
  _listo();
  _cerrar();
  mostrarToast({ titulo: `Creaste ${datos.nombre}`, detalle: datos.seccion === 'fijo' ? 'Ya la puedes elegir en tus gastos fijos' : 'Ya la puedes elegir al anotar un gasto' });
}

// ── FICHA: NOMBRE E ÍCONO (D3) ────────────────────────────────────

function _abrirFicha(el) {
  const c = _propia(el?.dataset?.id);
  if (!c) return;
  const cuerpo = _mostrar(htmlFichaCategoria(c));
  const form = cuerpo?.querySelector('#form-cat-propia');
  if (!form) return;
  wireIconoPicker(form.querySelector('[data-icono-picker="cat-propia-icono"]'));
  form.addEventListener('submit', (e) => { e.preventDefault(); _guardarCambios(form); });
}

function _guardarCambios(form) {
  const c = _propia(form.dataset.id);
  if (!c) return;
  const datos = _datos(form);
  const validar = (d) => validarCategoriaPersonalizada(d, S.categoriasPersonalizadas ?? [], { exceptoId: c.id });
  const errores = validar(datos);
  if (errores.length) { mostrarErroresForm(form, errores, undefined, () => validar(_datos(form))); return; }
  const viejo = c.nombre;
  const { registros } = datos.nombre !== viejo ? pasarRegistros(S, viejo, datos.nombre) : { registros: 0 };
  c.nombre = datos.nombre;
  c.icono = datos.icono;
  _listo();
  _cerrar();
  const usos = usosDeCategoria(c.nombre, S);
  mostrarToast({
    titulo: `Guardaste ${c.nombre}`,
    detalle: registros ? `${textoUsos(usos)} ${registros === 1 ? 'pasó' : 'pasaron'} al nombre nuevo` : 'Ya se ve así en toda la app',
  });
}

// ── ARCHIVAR Y REACTIVAR (D4) ─────────────────────────────────────

function _archivar(el, archivada = true) {
  const c = _propia(el?.dataset?.id);
  if (!c) return;
  if (archivada) c.archivada = true; else delete c.archivada;
  _listo();
  _cerrar();
  mostrarToast(archivada
    ? { titulo: `Archivaste ${c.nombre}`, detalle: 'Ya no sale en los formularios; lo guardado sigue igual', accion: { texto: 'Deshacer', alTocar: () => _archivar(el, false) } }
    : { titulo: `Reactivaste ${c.nombre}`, detalle: 'Vuelve a salir en los formularios' });
}

// ── BORRAR (D5) ───────────────────────────────────────────────────

async function _borrar(el) {
  const c = _propia(el?.dataset?.id);
  if (!c) return;
  const usos = usosDeCategoria(c.nombre, S);
  if (usos.total > 0) { _abrirPasar(c); return; }
  const limite = (S.presupuestos ?? []).find(p => p.categoria === c.nombre) ?? null;
  const ok = await confirmar({
    titulo: `¿Borrar ${c.nombre}?`,
    mensaje: limite
      ? `No tiene registros. Su límite de ${f(limite.montoMensual)} también se quita.`
      : 'No tiene registros, así que no se pierde nada.',
    confirmarTexto: 'Borrar',
    peligroso: true,
    icono: 'trash',
    apilado: true,
  });
  if (!ok) return;
  const quitados = _quitar(c, limite ? [limite] : []);
  _listo();
  _cerrar();
  mostrarToast({ titulo: `Borraste ${c.nombre}`, accion: { texto: 'Deshacer', alTocar: () => { _devolver(quitados); _listo(); } } });
}

function _abrirPasar(c) {
  const cuerpo = _mostrar(htmlBorrarCategoria(c));
  const form = cuerpo?.querySelector('#form-cat-borrar');
  if (!form) return;
  form.addEventListener('submit', (e) => { e.preventDefault(); _pasarYBorrar(form); });
}

function _pasarYBorrar(form) {
  const c = _propia(form.dataset.id);
  const destino = String(new FormData(form).get('destino') ?? '');
  if (!c || !destino || destino === c.nombre) return;
  // Lo que cambia, para poder deshacerlo: los ids y el límite tal cual.
  const antes = {
    gastos: (S.gastos ?? []).filter(g => g.categoria === c.nombre).map(g => g.id),
    fijos: (S.compromisos ?? []).filter(x => x.tipo === 'fijo' && x.categoria === c.nombre).map(x => x.id),
    limites: (S.presupuestos ?? []).filter(p => p.categoria === c.nombre).map(p => ({ ...p })),
    nombre: c.nombre,
  };
  const { registros, limiteQuitado } = pasarRegistros(S, c.nombre, destino);
  const quitados = _quitar(c, []);
  _listo();
  _cerrar();
  mostrarToast({
    titulo: `Pasaste ${registros} ${registros === 1 ? 'registro' : 'registros'} a ${destino}`,
    detalle: limiteQuitado ? `Borraste ${c.nombre}; ${destino} conserva su límite` : `Borraste ${c.nombre}`,
    accion: { texto: 'Deshacer', alTocar: () => { _deshacerPaso(antes, destino); _devolver(quitados); _listo(); } },
  });
}

/** Quita la categoría (y los límites dados) y devuelve lo necesario para devolverlos. */
function _quitar(c, limites) {
  const lista = S.categoriasPersonalizadas;
  const indice = lista.indexOf(c);
  lista.splice(indice, 1);
  const limitesQuitados = limites.map(l => {
    const i = S.presupuestos.indexOf(l);
    if (i >= 0) S.presupuestos.splice(i, 1);
    return l;
  });
  return { c, indice, limites: limitesQuitados };
}

function _devolver({ c, indice, limites }) {
  if (!(S.categoriasPersonalizadas ?? []).some(x => x.id === c.id)) S.categoriasPersonalizadas.splice(indice, 0, c);
  for (const l of limites) if (!S.presupuestos.some(p => p.id === l.id)) S.presupuestos.push(l);
}

function _deshacerPaso(antes, destino) {
  const gastos = new Set(antes.gastos);
  const fijos = new Set(antes.fijos);
  for (const g of S.gastos ?? []) if (gastos.has(g.id) && g.categoria === destino) g.categoria = antes.nombre;
  for (const x of S.compromisos ?? []) if (fijos.has(x.id) && x.categoria === destino) x.categoria = antes.nombre;
  for (const l of antes.limites) {
    const i = S.presupuestos.findIndex(p => p.id === l.id);
    if (i >= 0) S.presupuestos[i] = l; else S.presupuestos.push(l);
  }
}

/**
 * @param {{ repintar: () => void }} opciones
 */
export function initCategorias({ repintar }) {
  _repintar = repintar;
  registrarAccion('categoria-propia-nueva', _abrirNueva);
  registrarAccion('categoria-propia-abrir', _abrirFicha);
  registrarAccion('categoria-propia-archivar', (el) => _archivar(el, true));
  registrarAccion('categoria-propia-reactivar', (el) => _archivar(el, false));
  registrarAccion('categoria-propia-borrar', _borrar);
}
