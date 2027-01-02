/**
 * Las portadas del teléfono (ADR 285): el degradado lo pinta un
 * pseudo-elemento, que axe no ve. Aquí se mide el contraste de verdad, contra
 * los dos extremos del degradado.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { PARTES as PARTES_DE_FINKO } from '../../modules/infra/partes.js';

const css = (archivo) => readFileSync(resolve(process.cwd(), 'styles', archivo), 'utf8');
/** Un color que apunta a otro (`var(--fk-…)`), con el valor del otro. */
const resuelto = (t, id) => { const otro = /^var\(--fk-([a-z0-9-]+)\)$/.exec(t[id]); return otro ? resuelto(t, otro[1]) : t[id]; };
const tokens = (archivo) => Object.fromEntries([...css(archivo).matchAll(/--fk-((?:portada|barra|ini|pz|text|gru|sello|tono|metal|ventana|globo)-[a-z0-9-]+):\s*([^;]+);/g)].map(([, id, valor]) => [id, valor]));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `arriba` con esa opacidad, puesto sobre `abajo`. */
const sobre = (arriba, opacidad, abajo) => arriba.map((c, i) => c * opacidad + abajo[i] * (1 - opacidad));
const luz = (color) => {
  const [r, g, b] = color.map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
};

const oscuro = tokens('tokens.css');
const claro = { ...oscuro, ...tokens('themes.css') };
const PARTES = ['inicio', 'gast', 'fijos', 'deudas', 'presupuesto', 'mas', 'tesoreria', 'fondo', 'apartados', 'metas', 'inversion', 'personales', 'movimientos', 'agenda', 'analisis', 'config'];

const PARTES_CON_SELLO = PARTES_DE_FINKO.map(p => p.id).filter(id => id !== 'copia');

describe.each([['oscuro', oscuro], ['claro', claro]])('portadas, tema %s', (_, t) => {
  it.each(PARTES)('%s: el texto se lee en todo el degradado', (parte) => {
    for (const n of [1, 2]) {
      const fondo = rgb(t[`portada-${parte}-${n}`]);
      for (const tinta of ['portada-tinta', 'portada-rotulo', 'portada-apoyo', 'portada-cifra-2']) expect(contraste(rgb(t[tinta]), fondo)).toBeGreaterThanOrEqual(n === 1 && tinta === 'portada-cifra-2' ? 3 : 4.5);
    }
  });

  // ADR 331: la luz de la izquierda cae sobre el nombre (letra grande y gruesa,
  // a 44 px). En Inicio es más corta: su rótulo, a 76 px, va en dorado y letra menuda.
  it.each(PARTES)('%s: el nombre se lee con la luz encima', (parte) => {
    const [, , , a] = t['portada-luz'].match(/[\d.]+/g).map(Number);
    const blanco = [255, 255, 255];
    expect(contraste(blanco, sobre(blanco, a * (1 - (33 + 11) / 171), rgb(t[`portada-${parte}-1`])))).toBeGreaterThanOrEqual(3);
  });
  it('Inicio: "En total tienes" se lee con la luz encima', () => {
    const [, , , a] = t['portada-luz'].match(/[\d.]+/g).map(Number);
    const con = (c) => sobre([255, 255, 255], a * (1 - (76 + 8) / 117), c);
    expect(contraste(con(rgb(t['barra-aqui'])), con(rgb(t['barra-1'])))).toBeGreaterThanOrEqual(4.5);
  });

  it('Registrar: el título se lee en todo el degradado', () => {
    for (const n of [1, 2]) expect(contraste(rgb(t['portada-registrar-tinta']), rgb(resuelto(t, `portada-registrar-${n}`)))).toBeGreaterThanOrEqual(4.5);
  });
});

/** Los colores de un degradado, o el único que hay. */
const puntas = (valor) => valor.match(/#[0-9a-f]{6}/gi).map(rgb);
/** Con su opacidad, si la trae: "rgba(0, 0, 0, 0.2)". */
const velo = (valor, abajo) => { const [r, g, b, a] = valor.match(/[\d.]+/g).map(Number); return sobre([r, g, b], a, abajo); };

describe.each([['oscuro', oscuro], ['claro', claro]])('los textos del estilo nuevo, tema %s (ADR 301)', (_, t) => {
  // ADR 314: la portada de Inicio es del verde de la barra, de la esquina más
  // clara a la más oscura.
  const portada = ['barra-1', 'barra-2', 'barra-3'].map((id) => rgb(t[id]));
  const ficha = portada.map((c) => velo(t['ini-capa'], c));

  it.each([
    ['"Puedes gastar" y "Anota tus pagos"', 'barra-aqui', portada, 4.5],
    ['la cifra, donde empieza', 'barra-tinta', portada, 4.5],
    ['la cifra, donde termina', 'ini-cifra-2', portada, 4.5],
    ['lo que hay que dejar', 'ini-apoyo-portada', portada, 4.5],
    ['cuánto, y el plan', 'portada-tinta', portada, 4.5],
    ['el ícono del plan', 'ini-plan-tinta', portada, 3],
    ['"Ver opciones"', 'barra-mas', [rgb(t['barra-aqui'])], 4.5],
    ['"Cambiar mi plan"', 'portada-tinta', portada.map((c) => velo(t['portada-boton'], c)), 4.5],
    ['el total y una ficha de banco', 'portada-tinta', ficha, 4.5],
    ['el apoyo del fondo', 'ini-apoyo-portada', ficha, 4.5],
  ])('%s se lee en la portada de Inicio', (_que, tinta, fondos, minimo) => {
    for (const fondo of fondos) expect(contraste(rgb(t[tinta]), fondo)).toBeGreaterThanOrEqual(minimo);
  });
  it('la inicial se lee en su moneda', () => {
    for (const oro of ['barra-moneda-1', 'barra-moneda-2', 'barra-moneda-3']) expect(contraste(rgb(t['barra-mas']), rgb(t[oro]))).toBeGreaterThanOrEqual(4.5);
  });

  // ADR 307: la barra de abajo es la misma en los dos temas.
  it.each(['barra-1', 'barra-2', 'barra-3'])('los nombres y los íconos de la barra se leen sobre --fk-%s', (fondo) => {
    for (const tinta of ['barra-tinta', 'barra-aqui']) expect(contraste(rgb(t[tinta]), rgb(t[fondo]))).toBeGreaterThanOrEqual(4.5);
    for (const metal of ['barra-plata-1', 'barra-plata-2', 'barra-oro-1', 'barra-oro-2']) expect(contraste(rgb(t[metal]), rgb(t[fondo]))).toBeGreaterThanOrEqual(3);
  });
  // ADR 318: la luz de la ventana abierta cae sobre su ícono sin apagarlo.
  // A la altura del ícono, la de la marca ya va por la mitad.
  it.each(['barra-1', 'barra-2', 'barra-3'])('el ícono dorado se distingue con la luz encima de --fk-%s', (fondo) => {
    const luz = (id, debajo, parte = 1) => { const [r, g, b, a] = t[id].match(/[\d.]+/g).map(Number); return sobre([r, g, b], a * parte, debajo); };
    const iluminado = luz('barra-luz', luz('barra-luz-icono', rgb(t[fondo])), 0.5);
    for (const metal of ['barra-oro-1', 'barra-oro-2']) expect(contraste(rgb(t[metal]), iluminado)).toBeGreaterThanOrEqual(3);
  });
  // ADR 330: el metal de la barra va de arriba a abajo. El ícono empieza a un
  // quinto de la barra; los nombres, por debajo de la mitad.
  it('los nombres y los íconos se leen sobre el metal de la barra', () => {
    const [m1, m2, m3] = [1, 2, 3].map(n => rgb(t[`barra-metal-${n}`]));
    for (const fondo of [m2, m3]) for (const tinta of ['barra-tinta', 'barra-aqui']) expect(contraste(rgb(t[tinta]), fondo)).toBeGreaterThanOrEqual(4.5);
    const arriba = sobre(m2, 0.2 / 0.45, m1);
    for (const metal of ['plata', 'oro']) for (const n of [1, 2, 3, 4, 5]) for (const fondo of [arriba, m2]) expect(contraste(rgb(t[`barra-viva-${metal}-${n}`]), fondo), `${metal} ${n}`).toBeGreaterThanOrEqual(3);
  });
  // ADR 309: el sello de un apartado es el mismo en los dos temas.
  it.each(PARTES_CON_SELLO)('el ícono del sello de %s se distingue', (parte) => {
    // Los dos degradados bajan hacia el mismo lado: se comparan en el mismo punto.
    const [f1, f2] = puntas(t[`sello-${parte}`]);
    const [m1, m2] = ['barra-plata-1', 'barra-plata-2'].map(id => rgb(t[id]));
    for (const n of [0, 0.5, 1]) expect(contraste(sobre(m2, n, m1), sobre(f2, n, f1))).toBeGreaterThanOrEqual(4.5);
  });
  // ADR 309 D8: los botones de un apartado. El lleno lleva el degradado del sello.
  it.each(PARTES_CON_SELLO)('los botones de %s se leen, y el suave se separa de su tarjeta', (parte) => {
    for (const c of puntas(t[`sello-${parte}`])) expect(contraste(rgb(t['gru-tinta']), c)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(rgb(t[`tono-${parte}-tinta`]), rgb(t[`tono-${parte}`]))).toBeGreaterThanOrEqual(7);
    const [tarjeta] = puntas(t['pz-neutra']);
    expect(contraste(rgb(t[`tono-${parte}-borde`]), tarjeta)).toBeGreaterThanOrEqual(3);
    // "Ver por qué" va con esa letra sobre la tarjeta.
    expect(contraste(rgb(t[`tono-${parte}-tinta`]), tarjeta)).toBeGreaterThanOrEqual(4.5);
  });
  // ADR 309 D1: el cuadro de un grupo, también el mismo en los dos temas.
  it.each(['gru-urgente', 'gru-pendientes', 'gru-consejos'])('la letra, el ícono y la marca se leen en --fk-%s, abierto y cerrado', (grupo) => {
    const [m1, m2] = ['barra-plata-1', 'barra-plata-2'].map(id => rgb(t[id]));
    for (const fondo of [grupo, `${grupo}-cerrado`]) {
      const [f1, f2] = puntas(t[fondo]);
      for (const c of [f1, f2]) expect(contraste(rgb(t['gru-tinta']), c)).toBeGreaterThanOrEqual(4.5);
      // El ícono va arriba al centro, del 25 al 55 % del degradado (ADR 333): plateado, y dorado el abierto. La marca, al 30 %.
      const [o1, o2] = ['barra-oro-1', 'barra-oro-2'].map(id => rgb(t[id]));
      const [a, b] = fondo === grupo ? [o1, o2] : [m1, m2];
      for (const n of [0, 0.5, 1]) expect(contraste(sobre(b, n, a), sobre(f2, 0.25 + n * 0.3, f1))).toBeGreaterThanOrEqual(3);
      expect(contraste(rgb(t['barra-aqui']), sobre(f2, 0.3, f1))).toBeGreaterThanOrEqual(3);
    }
  });
  // ADR 352: Registrar es una tecla de metal.
  it('el + se distingue en su tecla', () => {
    for (const oro of puntas(t['barra-tecla'])) expect(contraste(rgb(t['metal-oro-tinta']), oro)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['el botón principal', 'metal-tinta', 'metal-esmeralda'],
    ['el que deja como está', 'metal-plata-tinta', 'metal-plata'],
    ['el que corrige', 'metal-tinta', 'metal-cobre'],
    ['el que cambia por otra opción', 'metal-tinta', 'metal-acero'],
    ['el botón que elimina', 'pz-sobre', 'metal-rojo'],
    ['un botón de apoyo', 'pz-tinta', 'pz-suave'],
    ['"venció el viernes 18"', 'pz-aviso-rojo', 'ini-vencido'],
    ['lo vencido', 'text-primary', 'ini-vencido'],
    ['"pasó su límite"', 'pz-limite-paso', 'pz-neutra'],
    ['un dato en su tarjeta', 'ini-apoyo', 'pz-neutra'],
    ['un dato en la hoja', 'ini-apoyo', 'ini-papel'],
    ['un dato de lo vencido', 'ini-apoyo', 'ini-vencido'],
    ['"Finko te aconseja"', 'pz-bien-icono', 'pz-bien'],
    ['un consejo', 'text-primary', 'pz-bien'],
    ['Tu semana', 'text-primary', 'ini-semana'],
    ['su botón', 'ini-semana-tinta', 'ini-semana-boton'],
    ['el enlace a Mis cuentas', 'ini-cuentas', 'ini-papel'],
  ])('%s se lee', (_que, tinta, fondo) => {
    for (const c of puntas(t[fondo])) expect(contraste(rgb(t[tinta]), c)).toBeGreaterThanOrEqual(4.5);
  });
});

// ADR 360 y 406: el fondo del tema claro. Los textos llegan a 7:1, también donde un
// cuadro proyecta su sombra.
describe('el fondo del tema claro', () => {
  const hoja = css('claro.css');
  const color = (id) => rgb(hoja.match(new RegExp(`--fk-${id}: (#[0-9a-f]{6})`))[1]);
  const enSombra = velo('rgba(74, 46, 13, 0.16)', color('ini-papel'));
  it.each(['text-primary', 'text-secondary', 'text-muted', 'ini-apoyo'])('--fk-%s se lee', (tinta) => {
    expect(contraste(color(tinta), enSombra)).toBeGreaterThanOrEqual(7);
  });
  it.each(['text-accent', 'success-text', 'danger-text'])('--fk-%s se lee', (tinta) => {
    expect(contraste(color(tinta), color('ini-papel'))).toBeGreaterThanOrEqual(6.5);
  });
});

// ADR 405: "Azul y piedra", el oscuro del teléfono. Se mide sobre la tarjeta y
// sobre la parte más clara del fondo, donde cuesta más leer.
describe('el tema oscuro del teléfono', () => {
  const hoja = css('oscuro.css');
  const color = (id) => rgb(hoja.match(new RegExp(`--fk-${id}: (#[0-9a-f]{6})`))[1]);
  const luzDelFondo = rgb('#34506f');
  it.each(['text-primary', 'text-secondary', 'text-muted', 'ini-apoyo'])('--fk-%s se lee', (tinta) => {
    expect(contraste(color(tinta), color('pz-neutra'))).toBeGreaterThanOrEqual(7);
    expect(contraste(color(tinta), luzDelFondo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(color(tinta), color('pz-suave'))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['danger-text', 'danger', 'info-text', 'parte-metas-fuerte', 'parte-tesoreria-fuerte', 'parte-movimientos-fuerte'])('--fk-%s se lee en su tarjeta', (tinta) => {
    expect(contraste(color(tinta), color('pz-neutra'))).toBeGreaterThanOrEqual(4.5);
  });
  it('el botón de plata se lee', () => {
    for (const c of puntas(hoja.match(/--fk-metal-plata: ([^;]+);/)[1])) expect(contraste(color('metal-plata-tinta'), c)).toBeGreaterThanOrEqual(4.5);
  });
});
