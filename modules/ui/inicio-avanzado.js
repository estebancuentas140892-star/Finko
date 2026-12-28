/**
 * ui/inicio-avanzado.js - patrimonio, indicadores y cuentas de Avanzado, en el teléfono (INI.9c, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D10).
 *
 * Las cifras son las de Análisis (`calcularActivos()` y `calcularPasivos()`):
 * el patrimonio dice lo mismo en los dos lugares. Un dato que falta se dice
 * en su sitio; nunca se calcula a medias.
 */

import { S, EventBus } from '../core/state.js';
import { f, esc, hoy } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { bancoAvatar } from '../infra/bancos.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nivelActual } from '../infra/nivel.js';
import { dineroDeInicio } from '../infra/inicio.js';
import { avisosDeHoy } from '../infra/avisos.js';
import { registrarRender, programarRender, programarRenderDeInicio } from '../infra/render.js';
import { calcularActivos, calcularPasivos } from '../dominio/analisis/logic.js';
import { esDeuda } from '../dominio/compromisos/logic.js';
import { calcularTotalCuentas, cuentasActivas, nombreCortoCuenta } from '../dominio/tesoreria/logic/cuentas.js';
import { esDelDiaADia, gastosMes, totalGastos } from '../dominio/gastos/logic.js';
import { MASCARA } from './inicio-mes.js';

/** Indicadores a la vista: los primeros que se puedan decir. */
export const MAX_INDICADORES = 6;
/** Cuentas a la vista; las demás, en Mis cuentas. */
export const MAX_CUENTAS = 6;

const _suma = (lista, campo) => lista.reduce((s, x) => s + (Number(x[campo]) || 0), 0);
const _pct = (parte, todo) => (todo > 0 ? Math.round((parte / todo) * 100) : 0);

// ── EL BALANCE (puro) ────────────────────────────────────────────

/** El nombre del único, o el del grupo. */
const _nombre = (lista, campo, grupo) => (lista.length === 1 ? String(lista[0][campo] || grupo) : grupo);

/**
 * Lo que tienes y lo que debes, en grupos.
 *
 * @param {{ cuentas?: object[], metas?: object[], apartados?: object[], inversiones?: object[],
 *   personales?: object[], compromisos?: object[] }} state
 * @returns {{ tienes: number, debes: number, patrimonio: number,
 *   activos: { id: string, nombre: string, monto: number }[],
 *   deudas: { id: string, nombre: string, monto: number }[],
 *   falta: { id: string|null, descripcion: string, cuantas: number }|null }}
 *   `falta`: deudas que no dicen cuánto se debe en total.
 */
export function balanceDeInicio(state) {
  const a = calcularActivos(state.cuentas ?? [], state.metas ?? [], state.apartados ?? [], state.inversiones ?? [], state.personales ?? []);
  const p = calcularPasivos(state.compromisos ?? []);
  const deudas = (state.compromisos ?? []).filter(c => c.activo !== false && esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const tarjetas = deudas.filter(c => c.categoria === 'Tarjeta de crédito');
  const personas = deudas.filter(c => c.tipo === 'deuda-personal');
  const creditos = deudas.filter(c => !tarjetas.includes(c) && !personas.includes(c));
  const con = (grupos) => grupos.filter(g => g.monto > 0);
  const sinSaldo = p.deudasSinSaldo ? (state.compromisos ?? []).find(c => c.id === p.deudaSinSaldoId) : null;
  return {
    tienes: a.total,
    debes: p.total,
    patrimonio: a.total - p.total,
    activos: con([
      { id: 'cuentas', nombre: 'Disponible en cuentas', monto: a.totalCuentas },
      { id: 'inversiones', nombre: _nombre(state.inversiones ?? [], 'tipo', 'Inversiones'), monto: a.totalInversiones },
      { id: 'metas', nombre: 'Metas', monto: a.totalMetas },
      { id: 'reservas', nombre: 'Reservas', monto: a.totalApartados },
      { id: 'deben', nombre: 'Te deben', monto: a.totalPorCobrar },
    ]),
    deudas: con([
      { id: 'creditos', nombre: creditos.length === 1 ? 'Crédito' : 'Créditos', monto: _suma(creditos, 'saldoTotal') },
      { id: 'tarjetas', nombre: tarjetas.length === 1 ? 'Tarjeta' : 'Tarjetas', monto: _suma(tarjetas, 'saldoTotal') },
      { id: 'personas', nombre: 'A personas', monto: _suma(personas, 'saldoTotal') },
    ]),
    falta: p.deudasSinSaldo ? { id: p.deudaSinSaldoId, descripcion: sinSaldo?.descripcion ?? '', cuantas: p.deudasSinSaldo } : null,
  };
}

/** Un bloque del balance: su alto es su parte del total. */
const _bloque = ({ id, nombre, monto }, todo) =>
  `<span class="ini-bloque ini-bloque--${id}" style="flex-grow:${Math.max(1, Math.round((monto / todo) * 1000))}"><span>${esc(nombre)}</span><b>${f(monto)}</b></span>`;

/** Dos columnas del mismo alto: lo que tienes, y lo que debes más lo tuyo. */
function _htmlColumnas({ tienes, debes, patrimonio, activos, deudas }) {
  const todo = Math.max(tienes, debes);
  const resto = Math.abs(patrimonio) > 0
    ? `<span class="ini-bloque ini-bloque--${patrimonio > 0 ? 'tuyo' : 'falta'}" style="flex-grow:${Math.max(1, Math.round((Math.abs(patrimonio) / todo) * 1000))}"><span>${patrimonio > 0 ? 'Patrimonio' : 'Te falta'}</span><b>${patrimonio > 0 ? 'Lo que es tuyo' : f(-patrimonio)}</b></span>` : '';
  const columna = (titulo, total, bloques) => `
      <div class="ini-columna"><p class="ini-columna__total"><span>${titulo}</span><b>${f(total)}</b></p><div class="ini-columna__bloques">${bloques}</div></div>`;
  return `
    <div class="ini-balance">${columna('Tienes', tienes, activos.map(b => _bloque(b, todo)).join('') + (patrimonio < 0 ? resto : ''))}${columna('Debes', debes, deudas.map(b => _bloque(b, todo)).join('') + (patrimonio > 0 ? resto : ''))}
    </div>`;
}

/** "Tu patrimonio": la cifra y su balance, o el dato que falta para decirla. */
export function htmlPatrimonio(balance, { oculto }) {
  const { patrimonio, debes, activos, falta } = balance;
  const titulo = '<h2 class="ini-titulo">Tu patrimonio</h2>';
  if (falta) {
    const que = falta.cuantas === 1 ? `Cuánto debes en total en ${esc(falta.descripcion || 'una deuda')}` : `Cuánto debes en total en ${falta.cuantas} deudas`;
    return `<div class="ini-cabeza">${titulo}</div>
    <button type="button" class="ini-pieza ini-fila" data-action="compromiso-detalle" data-id="${esc(falta.id)}" aria-haspopup="dialog">
      ${icon('info')}<span class="ini-fila__textos"><span class="ini-nombre">Falta un dato</span><span class="ini-fila__dato">${que}</span></span>
      <span class="ini-fila__fin">${icon('chevron-right', 'icon ini-chev')}</span>
    </button>`;
  }
  // Sin deudas y con todo en cuentas, el balance repetiría el disponible.
  const simple = debes === 0 && activos.length < 2;
  const nota = simple ? 'Es el dinero de tus cuentas. No tienes deudas anotadas.' : 'Es lo que tienes menos lo que debes.';
  return `<div class="ini-patrimonio">${titulo}
      <p class="ini-patrimonio__cifra" data-cabe="tarjeta">${oculto ? MASCARA : `${patrimonio < 0 ? '-' : ''}${f(Math.abs(patrimonio))}`}</p>
      <p class="ini-fila__dato">${nota}</p></div>${simple || oculto ? '' : _htmlColumnas(balance)}`;
}

// ── LOS INDICADORES (puros) ──────────────────────────────────────

/**
 * Los que se pueden decir con lo anotado, en orden.
 *
 * @param {{ balance: ReturnType<typeof balanceDeInicio>, dinero: { total: number, guardado: number },
 *   gastoMes: number, dia: number, limite?: import('../infra/avisos.js').Aviso|null }} datos
 * @returns {{ nombre: string, valor: string, nota: string, href: string }[]}
 */
export function indicadoresDeInicio({ balance, dinero, gastoMes, dia, limite = null }) {
  const { tienes, debes, activos, deudas, falta } = balance;
  const lista = [];
  if (gastoMes > 0) lista.push({ nombre: 'Gasto del mes', valor: f(gastoMes), nota: `Promedio diario: ${f(Math.round(gastoMes / dia))}`, href: '#gast' });
  if (limite) {
    const gastado = Number(limite.monto) || 0;
    const tope = Number(limite.extra?.asignado) || 0;
    if (tope > 0) {
      lista.push({
        nombre: limite.nombre, valor: `${_pct(gastado, tope)} %`, href: '#presupuesto',
        nota: gastado > tope ? `De su límite: ${f(gastado - tope)} de más` : `De su límite: quedan ${f(tope - gastado)}`,
      });
    }
  }
  if (debes > 0 && !falta) {
    if (tienes > 0) lista.push({ nombre: 'Nivel de deuda', valor: debes < tienes * 10 ? `${_pct(debes, tienes)} %` : `${Math.round(debes / tienes)} veces`, nota: 'Lo que debes, frente a lo que tienes', href: '#deudas' });
    const cubre = _pct(dinero.total, debes);
    lista.push({ nombre: 'Cobertura', valor: `${Math.min(cubre, 100)} %`, nota: cubre >= 100 ? 'Tus cuentas alcanzan para pagar toda tu deuda' : 'Parte de tu deuda que pagarías hoy con tus cuentas', href: '#deudas' });
  }
  if (dinero.guardado > 0) lista.push({ nombre: 'Parte guardada', valor: `${_pct(dinero.guardado, dinero.total)} %`, nota: 'De tus cuentas está en tu fondo', href: '#fondo' });
  const invertido = activos.find(a => a.id === 'inversiones');
  if (invertido) lista.push({ nombre: 'En inversión', valor: `${_pct(invertido.monto, tienes)} %`, nota: 'Parte de lo que tienes', href: '#inversion' });
  if (deudas.length > 1 && !falta) {
    const mayor = [...deudas].sort((a, b) => b.monto - a.monto)[0];
    lista.push({ nombre: `Peso de ${{ creditos: 'los créditos', tarjetas: 'las tarjetas', personas: 'las personas' }[mayor.id]}`, valor: `${_pct(mayor.monto, debes)} %`, nota: 'Parte de todo lo que debes', href: '#deudas' });
  }
  return lista.slice(0, MAX_INDICADORES);
}

export function htmlIndicadores(lista) {
  if (!lista.length) return '';
  return `<div class="ini-cabeza"><h2 class="ini-titulo">Indicadores</h2></div>
    <div class="ini-indicadores">${lista.map(i => `<a class="ini-pieza ini-indicador" href="${i.href}"><span>${esc(i.nombre)}</span><b>${i.valor}</b><small>${i.nota}</small></a>`).join('')}</div>`;
}

// ── LAS CUENTAS (puras) ──────────────────────────────────────────

/** Cada cuenta con su parte del total. `conFondo`: la que guarda el fondo. */
export function htmlCuentasAvanzado(cuentas, { oculto, conFondo = '' }) {
  const lista = [...cuentas].sort((a, b) => (Number(b.saldo) || 0) - (Number(a.saldo) || 0));
  const total = _suma(lista.filter(c => Number(c.saldo) > 0), 'saldo');
  if (!lista.length) return '';
  const barra = !oculto && total > 0 && lista.length > 1
    ? `<span class="ini-cuentas__barra" aria-hidden="true">${lista.filter(c => Number(c.saldo) > 0).map(c => `<i style="flex-grow:${Math.max(1, Math.round((c.saldo / total) * 1000))}"></i>`).join('')}</span>` : '';
  const filas = lista.slice(0, MAX_CUENTAS).map(c => `
      <li class="ini-cuenta">${bancoAvatar(c.banco || 'Efectivo', c.icono)}
        <span class="ini-fila__textos"><span class="ini-nombre">${esc(nombreCortoCuenta(c))}</span>${c.id === conFondo ? '<span class="ini-cuenta__nota">Con tu fondo</span>' : ''}</span>
        <span class="ini-fila__fin">${oculto || lista.length < 2 ? '' : `<span class="ini-cuenta__parte">${_pct(Math.max(0, Number(c.saldo) || 0), total)} %</span>`}
        <span class="ini-cifra">${oculto ? MASCARA : f(Number(c.saldo) || 0)}</span></span></li>`).join('');
  const mas = lista.length - MAX_CUENTAS;
  return `<div class="ini-pieza ini-cuentas">${barra}<ul class="alternan" role="list">${filas}</ul>${mas > 0 ? `<a class="ini-enlace" href="#tesoreria">Ver ${mas} más${icon('chevron-right')}</a>` : ''}</div>`;
}

// ── DOM ──────────────────────────────────────────────────────────

/** ¿Se ve este Inicio? Es el del teléfono, en Avanzado y con alguna cuenta. */
export function inicioAvanzado() {
  return nivelActual() === 'avanzado' && window.matchMedia?.('(min-width: 1024px)').matches !== true
    && cuentasActivas(S.cuentas).length > 0;
}

function _render() {
  const panel = document.getElementById('panel-avanzado');
  const cuentas = document.getElementById('donde-avanzado');
  if (!panel || !cuentas) return;
  const visible = inicioAvanzado();
  panel.hidden = !visible;
  cuentas.hidden = !visible;
  document.getElementById('sec-dash')?.classList.toggle('es-avanzado', visible);
  if (!visible) { panel.innerHTML = ''; cuentas.innerHTML = ''; return; }

  const oculto = montosOcultos('dash');
  const hoyISO = hoy();
  const [anio, mes, dia] = hoyISO.split('-').map(Number);
  const balance = balanceDeInicio(S);
  const dinero = dineroDeInicio({ disponible: calcularTotalCuentas(S.cuentas), ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos, hoyISO });
  const gastoMes = totalGastos(gastosMes(S.gastos ?? [], anio, mes).filter(esDelDiaADia));
  const limite = avisosDeHoy(S, hoyISO).find(a => a.tipo === 'limite-excedido' || a.tipo === 'limite-alerta') ?? null;
  // Con el ojo puesto, un porcentaje también diría cuánto hay.
  panel.innerHTML = htmlPatrimonio(balance, { oculto }) + (oculto ? '' : htmlIndicadores(indicadoresDeInicio({ balance, dinero, gastoMes, dia, limite })));
  cuentas.innerHTML = htmlCuentasAvanzado(cuentasActivas(S.cuentas), {
    oculto, conFondo: dinero.guardado > 0 ? S.ahorro?.fondoEmergencia?.guardadoEn?.cuentaId ?? '' : '',
  });
}

/** Se llama una vez desde bootstrap.js. */
export function initInicioAvanzado() {
  registrarRender(_render);
  EventBus.on('state:change', () => programarRenderDeInicio(_render));
  EventBus.on('nivel:cambio', () => programarRender(_render));
  window.matchMedia?.('(min-width: 1024px)').addEventListener?.('change', () => programarRender(_render));
}
