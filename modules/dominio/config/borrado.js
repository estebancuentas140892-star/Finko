/**
 * config/borrado.js - lo que se va al borrar todo (Etapa 1 de la nueva etapa
 * de mejoras, [ADR 226](../../../docs/DECISIONS/226-proteger-y-arrancar-bien.md) D1).
 *
 * "Borrar todos mis datos" dice cuántos registros se van, con números y no
 * con una lista genérica: "312 gastos" detiene un toque por error mejor que
 * "tus gastos". Puro: recibe el estado y devuelve datos; la hoja la arma
 * `config/index.js`.
 */

/** La palabra que hay que escribir para borrar todo. */
export const PALABRA_BORRAR_TODO = 'ELIMINAR';

/**
 * Cada colección que cuenta, con su ícono del sprite y su nombre en
 * singular y plural. El orden es el de la hoja: lo que más se usa primero.
 */
const _COLECCIONES = Object.freeze([
  { id: 'gastos',      icono: 'gastos',     uno: 'gasto',              varios: 'gastos',              de: (s) => s.gastos },
  { id: 'cuentas',     icono: 'cuentas',    uno: 'cuenta',             varios: 'cuentas',             de: (s) => s.cuentas },
  { id: 'ingresos',    icono: 'entra',      uno: 'ingreso',            varios: 'ingresos',            de: (s) => [...(s.ingresos ?? []), ...(s.ingresosPuntuales ?? [])] },
  { id: 'compromisos', icono: 'agenda',     uno: 'pago fijo o deuda',  varios: 'pagos fijos y deudas', de: (s) => s.compromisos },
  { id: 'metas',       icono: 'metas',      uno: 'meta',               varios: 'metas',               de: (s) => s.metas },
  { id: 'apartados',   icono: 'apartados',  uno: 'reserva',            varios: 'reservas',            de: (s) => s.apartados },
  { id: 'personales',  icono: 'personales', uno: 'préstamo que te deben', varios: 'préstamos que te deben', de: (s) => s.personales },
  { id: 'inversiones', icono: 'inversion',  uno: 'inversión',          varios: 'inversiones',         de: (s) => s.inversiones },
  { id: 'perfiles',    icono: 'users',      uno: 'perfil de niño',     varios: 'perfiles de niños',   de: (s) => s.perfiles },
  // MEJ.6c (ADR 292): los recordatorios del Calendario.
  { id: 'recordatorios', icono: 'bell',     uno: 'recordatorio',       varios: 'recordatorios',       de: (s) => s.recordatorios },
]);

/**
 * Lo que hay para borrar, solo lo que tiene al menos un registro.
 *
 * @param {Record<string, unknown>} state
 * @returns {Array<{ id: string, icono: string, n: number, texto: string }>}
 */
export function resumenParaBorrar(state) {
  return _COLECCIONES
    .map(c => {
      const lista = c.de(state ?? {});
      const n = Array.isArray(lista) ? lista.length : 0;
      return { id: c.id, icono: c.icono, n, texto: `${n.toLocaleString('es-CO')} ${n === 1 ? c.uno : c.varios}` };
    })
    .filter(c => c.n > 0);
}
