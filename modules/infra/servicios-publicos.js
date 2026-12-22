/**
 * infra/servicios-publicos.js - los servicios que pueden llegar juntos en una
 * factura (ADR 278): cómo se llaman, su dibujo y cómo los nombra la persona o
 * la empresa. Puro.
 */

/** En el orden en que se muestran. `conceptos`: sus renglones en la factura, cada uno con su valor. */
export const SERVICIOS = Object.freeze([
  { clave: 'luz', nombre: 'Luz', icono: 'lightbulb', es: /\b(?:luz|energia|electricidad)\b/, conceptos: [/ENERGIA/] },
  { clave: 'agua', nombre: 'Agua', icono: 'gota', es: /\b(?:agua|acueducto|alcantarillado)\b/, conceptos: [/ACUEDUCTO|AGUA(?: POTABLE)?/, /ALCANTARILLADO/] },
  { clave: 'gas', nombre: 'Gas', icono: 'llama', es: /\bgas\b/, conceptos: [/GAS(?: NATURAL)?/] },
  { clave: 'aseo', nombre: 'Aseo', icono: 'trash', es: /\b(?:aseo|basuras?)\b/, conceptos: [/ASEO/] },
]);

/** De qué servicios habla un nombre: "Energía" es luz; "Agua y luz" son dos. */
export function serviciosEn(nombre) {
  const n = String(nombre ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return SERVICIOS.filter(s => s.es.test(n)).map(s => s.clave);
}

export const iconoDelServicio = nombre => SERVICIOS.find(s => s.clave === serviciosEn(nombre)[0])?.icono ?? 'recurring';
