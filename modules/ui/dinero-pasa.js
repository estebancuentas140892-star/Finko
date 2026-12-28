/**
 * dinero-pasa.js - lo que se ve al pasar dinero entre dos cuentas propias o al
 * retirar (ADR 368): los billetes cruzan de un banco al otro, o salen de un
 * cajero, y debajo queda cuánto hay en cada lugar. Se mueve una sola vez
 * (`styles/dinero-pasa.css`). Lo usan el + y "Transferir o retirar".
 */

import { S } from '../core/state.js';
import { bancoAvatar, bancoClase } from '../infra/bancos.js';
import { eliminar } from '../infra/crud.js';
import { aplicarDeshacer, planDeshacer } from '../infra/deshacer.js';
import { icon } from '../infra/icons.js';
import { montosOcultos } from '../infra/privacidad.js';
import { esc, f } from '../infra/utils.js';

/** @typedef {import('../core/state.js').Cuenta} Cuenta */

const _BILLETE = '<svg class="billete" viewBox="0 0 54 30"><rect class="billete__papel" x="0.75" y="0.75" width="52.5" height="28.5" rx="5"/><rect class="billete__marco" x="4.5" y="4.5" width="45" height="21" rx="2.5"/><circle class="billete__punto" cx="10" cy="15" r="2"/><circle class="billete__punto" cx="44" cy="15" r="2"/><circle class="billete__centro" cx="27" cy="15" r="8.2"/><path class="billete__signo" d="M29.6 12.2c-.5-.9-1.4-1.3-2.6-1.3-1.5 0-2.5.7-2.5 1.9 0 2.9 5.3 1.3 5.3 4.2 0 1.3-1.1 2.1-2.8 2.1-1.3 0-2.3-.5-2.8-1.4M27 9.4v11.2"/></svg>';
/** El verde del billete: un solo degradado para todos los de la escena. */
const _VERDE = '<svg class="escena__verde"><linearGradient id="billete-verde" x1="0" y1="0" x2="1" y2="1"><stop class="billete__a"/><stop class="billete__b" offset="0.55"/><stop class="billete__c" offset="1"/></linearGradient></svg>';
const _TRES = _BILLETE.repeat(3);
const _FLECHA = '<svg viewBox="0 0 19 24"><path d="M5 4l8 8-8 8"/></svg>';

const _logo = c => bancoAvatar(c.banco, c.icono);
const _esEfectivo = c => bancoClase(c.banco) === 'efectivo';

/** El dinero cruza de un banco al otro. */
const _htmlCruza = (sale, llega) => `<div class="escena escena--cruza" aria-hidden="true">${_VERDE}
  <div class="escena__flechas">${_FLECHA.repeat(3)}</div>
  ${`<div class="escena__viaje">${_BILLETE}</div>`.repeat(3)}
  <div class="escena__banco">${_logo(sale)}</div>
  <div class="escena__banco escena__banco--llega">${_logo(llega)}<span class="escena__listo">${icon('check')}</span></div>
  <div class="escena__fajo">${_TRES}</div><div class="escena__fajo escena__fajo--llega">${_TRES}</div>
  <p class="escena__nombres"><span>${esc(sale.nombre)}</span><span>${esc(llega.nombre)}</span></p>
</div>`;

/** Los billetes salen del cajero del banco. */
const _htmlCajero = sale => `<div class="escena escena--cajero" aria-hidden="true">${_VERDE}
  <div class="cajero"><div class="cajero__pantalla">${_logo(sale)}<span>${esc(sale.nombre)}</span></div><div class="cajero__ranura"></div><i class="cajero__luz"></i></div>
  <div class="cajero__sale">${_TRES}</div>
  <p class="escena__pie">Ahora está en tu efectivo</p>
</div>`;

const _tienesEn = c => (c.nombre === 'Efectivo' ? 'Tienes en efectivo' : `Tienes en ${c.nombre}`);

/**
 * Lo que dice el aviso de una transferencia ya guardada (`mostrarToast()`).
 * Con los valores ocultos no dice cuánto queda en cada cuenta.
 * @param {import('../core/state.js').Transferencia} t
 * @param {Cuenta[]} cuentas Como quedaron.
 * @returns {{ titulo: string, detalle: string[], cifras: object[], escena: string }|null}
 */
export function loQuePaso(t, cuentas) {
  const sale = cuentas.find(c => c.id === t.cuentaOrigenId);
  const llega = cuentas.find(c => c.id === t.cuentaDestinoId);
  if (!sale || !llega) return null;
  const retiro = _esEfectivo(llega) && !_esEfectivo(sale);
  return {
    titulo: retiro ? `Retiraste ${f(t.monto)}` : `Pasaste ${f(t.monto)} a ${llega.nombre}`,
    detalle: [
      t.comision > 0 && `${retiro ? 'El cajero' : 'El banco'} te cobró ${f(t.comision)}`,
      t.costoGMF > 0 && `Pagaste ${f(t.costoGMF)} de 4x1000`,
    ].filter(Boolean),
    cifras: montosOcultos() ? [] : [
      { logo: _logo(sale), texto: `Te queda en ${sale.nombre}`, valor: f(sale.saldo) },
      { logo: _logo(llega), texto: _tienesEn(llega), valor: f(llega.saldo) },
    ],
    escena: retiro ? _htmlCajero(sale) : _htmlCruza(sale, llega),
  };
}

/**
 * Devuelve el dinero a su cuenta. La cuenta que se creó al guardar se va con
 * la transferencia, si quedó en cero.
 * @param {string} id
 * @param {string|null} [cuentaNueva]
 */
export function deshacerTransferencia(id, cuentaNueva = null) {
  const plan = planDeshacer(S, id);
  if (!plan.ok) return;
  aplicarDeshacer(plan);
  if (cuentaNueva && !Number(S.cuentas.find(c => c.id === cuentaNueva)?.saldo)) eliminar('cuentas', cuentaNueva);
}
