/**
 * partes.js - las partes de Finko: su nombre, para qué sirven, dónde están y
 * con qué palabras las busca la gente (Ubicarse, ADR 272 y 273).
 *
 * Lo leen Más, el buscador y todo lo que lleve el color de una parte. El
 * color no está aquí: cada parte es `data-parte="<id>"` y `styles/ubicarse.css`
 * le pone `--parte` y `--parte-fuerte`. El `id` es el hash del lugar, menos en
 * `copia`, que es una hoja y no un lugar.
 *
 * Puro: sin DOM y sin estado.
 */

/**
 * @typedef {object} Parte
 * @property {string} id
 * @property {string} nombre
 * @property {string} para      Para qué sirve, en una línea.
 * @property {'Gastos'|'Ahorro'|'Más'|'Inicio'} grupo  Dónde está, como dice la barra.
 * @property {string} icono     Símbolo del sprite, sin el prefijo.
 * @property {string[]} palabras Con qué otras palabras la busca la gente.
 */

/** @type {ReadonlyArray<Readonly<Parte>>} */
export const PARTES = Object.freeze([
  { id: 'gast',        nombre: 'Día a día',   grupo: 'Gastos', icono: 'gastos',      para: 'Lo que gastas cada día',
    palabras: ['gasto', 'gastos', 'compra', 'comida', 'transporte', 'factura'] },
  { id: 'fijos',       nombre: 'Fijos',       grupo: 'Gastos', icono: 'recurring',   para: 'Lo que pagas cada mes',
    palabras: ['recibo', 'suscripción', 'arriendo', 'servicios', 'luz', 'agua', 'internet', 'mensualidad'] },
  { id: 'deudas',      nombre: 'Deudas',      grupo: 'Gastos', icono: 'deudas',      para: 'Lo que debes y sus cuotas',
    palabras: ['le debo', 'debo', 'crédito', 'cuota', 'tarjeta', 'préstamo del banco'] },
  { id: 'presupuesto', nombre: 'Límites',     grupo: 'Gastos', icono: 'presupuesto', para: 'Hasta dónde quieres gastar',
    palabras: ['tope', 'máximo', 'presupuesto'] },
  { id: 'fondo',       nombre: 'Fondo',       grupo: 'Ahorro', icono: 'ahorro',      para: 'Para lo que no esperas',
    palabras: ['emergencia', 'imprevisto', 'ahorro', 'ahorrar'] },
  { id: 'apartados',   nombre: 'Reservas',    grupo: 'Ahorro', icono: 'apartados',   para: 'Para lo que pagas de vez en cuando',
    palabras: ['soat', 'matrícula', 'regalos', 'apartar', 'impuestos'] },
  { id: 'metas',       nombre: 'Metas',       grupo: 'Ahorro', icono: 'metas',       para: 'Para algo que quieres lograr',
    palabras: ['viaje', 'moto', 'computador', 'sueño'] },
  { id: 'inversion',   nombre: 'Inversión',   grupo: 'Ahorro', icono: 'inversion',   para: 'Para que tu dinero crezca',
    palabras: ['cdt', 'invertir', 'acciones', 'rendimiento'] },
  { id: 'tesoreria',   nombre: 'Mis cuentas', grupo: 'Más',    icono: 'cuentas',     para: 'Cuánto tienes y dónde está',
    palabras: ['saldo', 'banco', 'efectivo', 'cuenta', 'cuánto tengo', 'sueldo', 'ingreso'] },
  { id: 'movimientos', nombre: 'Movimientos', grupo: 'Más',    icono: 'saldo',       para: 'Todo lo que entró y salió',
    palabras: ['historial', 'todo', 'extracto'] },
  { id: 'personales',  nombre: 'Me deben',    grupo: 'Más',    icono: 'personales',  para: 'Lo que prestaste y quién falta',
    palabras: ['presté', 'me tienen que pagar', 'me debe', 'cobrar'] },
  { id: 'agenda',      nombre: 'Calendario',  grupo: 'Más',    icono: 'agenda',      para: 'Qué toca pagar y cuándo',
    palabras: ['cuándo pago', 'vence', 'vencido', 'fecha', 'próximo pago'] },
  { id: 'analisis',    nombre: 'Análisis',    grupo: 'Más',    icono: 'analisis',    para: 'En qué se va tu dinero',
    palabras: ['en qué gasto', 'resumen', 'gráfica', 'patrimonio'] },
  { id: 'copia',       nombre: 'Guardar una copia', grupo: 'Más', icono: 'download', para: 'Para no perder lo que has anotado',
    palabras: ['respaldo', 'cambié de celular', 'copia de seguridad', 'exportar', 'nube'] },
  { id: 'config',      nombre: 'Ajustes',     grupo: 'Más',    icono: 'ajustes',     para: 'Tus avisos, familia y datos',
    palabras: ['configuración', 'perfil', 'clave', 'avisos', 'familia', 'mi nombre'] },
]);

/** Lo que solo sale al buscar: no es una parte, pero se pregunta por ella (ADR 370). */
export const SOLO_AL_BUSCAR = Object.freeze([
  { id: 'nivel',       nombre: 'Tu nivel',    grupo: 'Inicio', icono: 'analisis',    para: 'Cuánto te muestra Finko, al tocar tu inicial',
    palabras: ['nivel', 'cambiar mi nivel', 'cambiar nivel', 'principiante', 'intermedio', 'avanzado', 'ver más detalle'] },
  { id: 'tema',        nombre: 'Tema claro u oscuro', grupo: 'Inicio', icono: 'moon', para: 'Cómo se ve Finko, al tocar tu inicial',
    palabras: ['tema oscuro', 'modo oscuro', 'modo claro', 'fondo negro', 'fondo blanco', 'apariencia', 'colores'] },
]);

const _POR_ID = new Map(PARTES.map(p => [p.id, p]));

/** @param {string} id @returns {Readonly<Parte>|null} */
export const parte = (id) => _POR_ID.get(id) ?? null;
