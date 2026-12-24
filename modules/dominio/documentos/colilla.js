/**
 * documentos/colilla.js - lee la colilla de pago (el desprendible de
 * nómina) y la vuelve un ingreso (ADR 275 D7).
 *
 * Llega casi siempre como PDF; el lector también acepta una foto, así que
 * aquí solo entra texto. Función pura: lo que no se encuentra queda en null.
 */

import { buscarFechas, buscarMontos } from '../../infra/lector-pesos.js';

const _normal = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/** Lo que solo trae una colilla. Con dos de estas y un neto, lo es. */
const _SENALES = [/\bDEVENGAD[OA]S?\b|\bDEVENGOS?\b/, /\bDEDUCCI(?:ON|ONES)\b|\bDEDUCIDO\b/, /\bNOMINA\b/, /\bDESPRENDIBLE\b|\bCOLILLA\b/, /\bSUELDO\b|\bSALARIO\b/, /\bEPS\b|\bSALUD\b.*\bPENSION\b/];

const _NETO = [/\bNETO (?:A )?PAGA(?:R|DO)\b/, /\bTOTAL NETO\b/, /\bVALOR NETO\b/, /\bNETO A? ?RECIBI[RD]O?\b/, /\bNETO\b/, /\bTOTAL A PAGAR\b/];
const _GANASTE = [/\bTOTAL (?:DE )?DEVENG\w+\b/, /\bTOTAL INGRESOS\b/, /\bDEVENGADO\b/];
const _DESCUENTOS = [/\bTOTAL (?:DE )?(?:DEDUCCIONES|DEDUCIDO|DESCUENTOS)\b/, /\bDEDUCCIONES\b/];

/** El valor junto al rótulo: en su línea o, si no hay, en la siguiente. */
function _valorDe(lineas, rotulos) {
  for (const rx of rotulos) {
    for (let i = lineas.length - 1; i >= 0; i--) {
      const donde = rx.exec(_normal(lineas[i]));
      if (!donde) continue;
      const montos = buscarMontos(lineas[i].slice(donde.index + donde[0].length));
      const valor = (montos[0] ?? (lineas[i + 1] ? buscarMontos(lineas[i + 1]).at(-1) : null))?.valor;
      if (valor > 0) return valor;
    }
  }
  return null;
}

/** El nombre de la empresa: la línea con su tipo de sociedad o, si no, la primera con letras. */
function _empresa(lineas) {
  const primeras = lineas.slice(0, 8);
  const linea = primeras.find(l => /\b(?:S\.?\s?A\.?\s?S|S\.?\s?A|LTDA|E\.?\s?S\.?\s?P|E\.?\s?S\.?\s?E)\b\.?/.test(_normal(l)))
    ?? primeras.find(l => /\p{L}{3}/u.test(l) && !/\b(?:COLILLA|DESPRENDIBLE|NOMINA|COMPROBANTE|PAGO|PERIODO|NIT)\b/.test(_normal(l)));
  if (!linea) return '';
  const nombre = linea.replace(/\bNIT\b.*$/i, '').replace(/[\s.,:-]+$/, '').trim().slice(0, 60);
  if (/\p{Ll}/u.test(nombre)) return nombre;
  return nombre.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, e, l) => e + l.toUpperCase())
    .replace(/\b(S\.?a\.?s\.?|S\.?a\.?|Ltda|E\.?s\.?p\.?)$/i, m => m.toUpperCase());
}

/**
 * @param {{ texto: string, hoy: string }} d
 * @returns {{ nombre: string, empresa: string, monto: number, ganaste: number|null, descuentos: number|null,
 *   fecha: string, categoria: string }|null} null si no es una colilla.
 */
export function leerColilla({ texto, hoy }) {
  const lineas = String(texto ?? '').split(/\n+/).map(l => l.trim()).filter(Boolean);
  const todo = _normal(lineas.join('\n'));
  if (_SENALES.filter(rx => rx.test(todo)).length < 2) return null;
  const ganaste = _valorDe(lineas, _GANASTE);
  const descuentos = _valorDe(lineas, _DESCUENTOS);
  const monto = _valorDe(lineas, _NETO) ?? (ganaste && descuentos !== null ? ganaste - descuentos : null);
  if (!(monto > 0)) return null;
  // La fecha más reciente que no sea del futuro: casi siempre, la del pago.
  const fechas = buscarFechas(lineas.join('\n')).map(f => f.iso).filter(iso => iso <= hoy).sort();
  const prima = /\bPRIMA DE SERVICIOS\b|\bPAGO DE PRIMA\b/.test(todo) && !/\bSUELDO\b|\bSALARIO\b/.test(todo);
  return {
    nombre: prima ? 'Prima' : 'Sueldo',
    categoria: prima ? 'Prima de servicios' : 'Salario',
    empresa: _empresa(lineas),
    monto,
    ganaste: ganaste >= monto ? ganaste : null,
    descuentos,
    fecha: fechas.at(-1) ?? hoy,
  };
}
