/**
 * preguntas.test.js - crear algo nuevo: una pregunta por pantalla y un
 * resumen (FORM.2e, ADR 142 D5).
 *
 * - `valorDeBloque`: lo que dice cada respuesta en el resumen.
 * - El armazón sobre un formulario de prueba con los atributos de siempre:
 *   progreso, elegir que avanza, "Siguiente" que no deja seguir sin
 *   responder, el teclado de Finko en el dinero, el selector de día, el
 *   resumen con sus filas, "Agrega si quieres" y editar desde el resumen.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { valorDeBloque, PAUSA_ELEGIR_MS, simboloDeFilaFactura, faltaEnPalabras } from '../../modules/ui/preguntas.js';
import { prepararHojaTelefono } from '../../modules/ui/captura-telefono.js';
import { htmlAyudaTino } from '../../modules/ui/mini-hoja.js';
import { S } from '../../modules/core/state.js';
import { htmlCampoGuardadoEn } from '../../modules/infra/guardado-en.js';

const div = (html) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d.firstElementChild;
};

describe('valorDeBloque()', () => {
  it('opción elegida, dinero con sufijo, día, texto, lista y sí o no', () => {
    expect(valorDeBloque(div(`<div><label class="chip-cat"><input type="radio" name="c" checked /><span class="chip-cat__label">Tarjeta</span></label></div>`))).toBe('Tarjeta');
    expect(valorDeBloque(div(`<div data-resumen-sufijo=" al mes"><input data-miles value="350.000" /></div>`))).toBe('$350.000 al mes');
    expect(valorDeBloque(div(`<div data-control="dia"><input type="hidden" value="28" /><button aria-pressed="true">28</button></div>`))).toBe('El 28 de cada mes');
    expect(valorDeBloque(div(`<div data-control="dia"><input type="hidden" value="31" /></div>`))).toBe('El último día de cada mes');
    expect(valorDeBloque(div(`<div><input type="text" value=" Visa " /></div>`))).toBe('Visa');
    expect(valorDeBloque(div(`<div><select><option value="Mensual" selected>Mensual</option></select></div>`))).toBe('Mensual');
    expect(valorDeBloque(div(`<div><input type="checkbox" /></div>`))).toBe('');
    expect(valorDeBloque(div(`<div><input type="checkbox" checked /><label><input type="radio" checked /><span class="cuenta-picker__nombre">Nequi</span></label></div>`))).toBe('Sí · Nequi');
  });

  it('sin respuesta: vacío', () => {
    expect(valorDeBloque(div('<div><input type="text" value="" /></div>'))).toBe('');
    expect(valorDeBloque(div('<div><input data-miles value="" /></div>'))).toBe('');
  });
});

describe('el armazón de preguntas', () => {
  const matchMediaReal = window.matchMedia;

  const FORM = (inicio = '') => `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Nueva deuda</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nueva deuda" data-resumen-titulo="Así queda tu deuda" data-preguntas-inicio="${inicio}">
          <input type="hidden" name="tipo" value="deuda-entidad" />
          <div data-pregunta="¿Qué tipo de deuda es?" data-resumen="Tipo" data-falta="Elige una opción para seguir.">
            <label class="chip-cat"><input type="radio" name="categoria" value="Tarjeta" required /><span class="chip-cat__label">Tarjeta</span></label>
            <label class="chip-cat" data-no-avanza><input type="radio" name="categoria" value="Otra" required /><span class="chip-cat__label">Otra</span></label>
          </div>
          <div class="form-group" data-pregunta="¿Cómo la reconoces?" data-resumen="Nombre" data-falta="Ponle un nombre para reconocerla.">
            <label for="d" class="label">¿Cuál es la deuda?</label>
            <input id="d" name="descripcion" type="text" required />
          </div>
          <div class="monto-hero" data-pregunta="¿Cuánto debes hoy?" data-resumen="Lo que debes hoy">
            <input id="s" name="saldoTotal" data-miles required />
          </div>
          <div class="form-group" data-opcional="Nota"><input id="n" name="nota" type="text" /></div>
          <div class="form-group" data-pregunta="¿Qué día pagas la cuota?" data-control="dia" data-resumen="Día de pago">
            <input id="dia" name="diaPago" type="number" value="${inicio ? '15' : ''}" required />
          </div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar deuda</button></div>
        </form>
      </div>
    </div></div>`;

  beforeEach(() => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  const abrir = (html = FORM()) => {
    document.body.innerHTML = html;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const titulo = (form) => form.querySelector('[data-preguntas-t]').textContent;
  const seguir = (form) => form.querySelector('[data-preguntas-seguir]').click();
  const tocar = (input) => input.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 1 }));

  it('una pregunta a la vez, con su progreso', () => {
    const form = abrir();
    expect(titulo(form)).toBe('¿Qué tipo de deuda es?');
    expect(form.querySelector('[data-preguntas-n]').textContent).toBe('Nueva deuda · 1 de 4');
    expect(form.querySelectorAll('.prog__s')).toHaveLength(4);
    expect(form.querySelectorAll('[data-pregunta-on]')).toHaveLength(2); // el bloque y su pie
    // El día del mes deja de ser un número del sistema.
    expect(form.querySelector('[name="diaPago"]').type).toBe('hidden');
    expect(form.querySelectorAll('.dia')).toHaveLength(32);
  });

  it('en Safari elegir con el dedo también avanza: el clic reenviado trae detail 0', async () => {
    const form = abrir();
    const tarjeta = form.querySelector('input[value="Tarjeta"]');
    tarjeta.checked = true;
    // Con las flechas del teclado no avanza.
    tarjeta.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 0 }));
    await new Promise(r => setTimeout(r, 0));
    expect(titulo(form)).toBe('¿Qué tipo de deuda es?');
    // El dedo toca el rótulo y Safari reenvía el clic al radio con detail 0.
    tocar(tarjeta.closest('label').querySelector('.chip-cat__label'));
    tarjeta.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 0 }));
    await new Promise(r => setTimeout(r, 0));
    expect(titulo(form)).toBe('¿Cómo la reconoces?');
  });

  it('elegir con el dedo avanza; "Otra" no', async () => {
    const form = abrir();
    const otra = form.querySelector('input[value="Otra"]');
    otra.checked = true;
    tocar(otra);
    await new Promise(r => setTimeout(r, 0));
    expect(titulo(form)).toBe('¿Qué tipo de deuda es?');
    const tarjeta = form.querySelector('input[value="Tarjeta"]');
    tarjeta.checked = true;
    tocar(tarjeta);
    await new Promise(r => setTimeout(r, 0));
    expect(titulo(form)).toBe('¿Cómo la reconoces?');
  });

  it('sin responder no se sigue, y el error dice qué hacer', () => {
    const form = abrir();
    form.querySelector('input[value="Tarjeta"]').checked = true;
    seguir(form);
    seguir(form);
    expect(titulo(form)).toBe('¿Cómo la reconoces?');
    expect(form.querySelector('.form-errors, .form-error').textContent).toContain('Ponle un nombre');
  });

  it('el dinero con el teclado de Finko, el día con su botón y el resumen con sus filas', () => {
    const form = abrir();
    form.querySelector('input[value="Tarjeta"]').checked = true;
    seguir(form);
    form.querySelector('#d').value = 'Visa';
    seguir(form);
    expect(titulo(form)).toBe('¿Cuánto debes hoy?');
    expect(form.querySelector('#s').inputMode).toBe('none');
    for (const t of ['3', '000', '000']) form.querySelector(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    seguir(form);
    expect(titulo(form)).toBe('¿Qué día pagas la cuota?');
    expect(form.querySelector('[data-preguntas-n]').textContent).toContain('la última');
    form.querySelector('[data-dia="28"]').click();
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(titulo(form)).toBe('Así queda tu deuda');
    const filas = [...form.querySelectorAll('[data-resumen-filas] .recibo__fila')]
      .map(f => [f.querySelector('.recibo__k').textContent, f.querySelector('.recibo__v').textContent]);
    expect(filas).toEqual([
      ['Tipo', 'Tarjeta'], ['Nombre', 'Visa'], ['Día de pago', 'El 28 de cada mes'],
    ]);
    // FAC.1 (ADR 180 D4): lo que debes es la cifra de la factura, una vez.
    expect(form.querySelector('[data-resumen-cifra]').hidden).toBe(false);
    expect(form.querySelector('[data-resumen-monto]').textContent).toBe('$3.000.000');
    expect(form.querySelector('[data-resumen-que]').textContent).toBe('Lo que debes hoy');
    expect([...form.querySelectorAll('[data-resumen-fichas] .add')].map(b => b.textContent.trim())).toEqual(['Nota']);
    // El botón de guardar del formulario va en el resumen.
    expect(form.querySelector('button[type="submit"]').closest('[data-pregunta-on]')).not.toBeNull();
    expect(new FormData(form).get('diaPago')).toBe('28');
  });

  it('GF.1 (ADR 167 D1): el dinero con data-cifra se viste como el monto de Registrar gasto', () => {
    const form = abrir(FORM().replace('class="monto-hero" data-pregunta="¿Cuánto debes hoy?"', 'class="monto-hero" data-cifra data-pregunta="¿Cuánto debes hoy?"'));
    form.querySelector('input[value="Tarjeta"]').checked = true;
    seguir(form);
    form.querySelector('#d').value = 'Visa';
    seguir(form);
    const bloque = form.querySelector('[data-pregunta-on][data-cifra]');
    // La pregunta va al centro, dentro de la cifra; el título grande no se repite.
    expect(form.querySelector('.preguntas__cab').classList.contains('preguntas__cab--cifra')).toBe(true);
    expect(bloque.querySelector('.pmonto__q').textContent).toBe('¿Cuánto debes hoy?');
    expect(bloque.querySelector('.pmonto__caja #s')).not.toBeNull();
    expect(bloque.querySelector('.pmonto__lee').textContent).toBe('Márcalo con el teclado de abajo');
    // Sin salida al teclado del teléfono, también para quien lo había elegido.
    expect(bloque.querySelector('[data-kp-sistema]')).toBeNull();
    // Sin monto no sigue, y lo dice en la lectura.
    seguir(form);
    expect(bloque.querySelector('.pmonto').classList.contains('pmonto--error')).toBe(true);
    expect(bloque.querySelector('.pmonto__lee').textContent).toBe('Escribe cuánto. Por ejemplo: 50.000');
    for (const t of ['3', '000', '000']) bloque.querySelector(`[data-tecla="${t}"]`).click();
    expect(bloque.querySelector('.pmonto').classList.contains('pmonto--error')).toBe(false);
    expect(bloque.querySelector('.pmonto__caja').dataset.valor).toBe('3.000.000');
    expect(bloque.querySelector('.pmonto__lee').textContent).toBe('Tres millones de pesos');
    seguir(form);
    expect(titulo(form)).toBe('¿Qué día pagas la cuota?');
    expect(form.querySelector('.preguntas__cab').classList.contains('preguntas__cab--cifra')).toBe(false);
    expect(new FormData(form).get('saldoTotal')).toBe('3.000.000');
  });

  it('GF.1: con data-cifra tampoco hay salida al teclado del teléfono si la persona lo había elegido', () => {
    S.config.tecladoTelefono = true;
    const form = abrir(FORM().replace('class="monto-hero" data-pregunta="¿Cuánto debes hoy?"', 'class="monto-hero" data-cifra data-pregunta="¿Cuánto debes hoy?"'));
    expect(form.querySelector('#s').inputMode).toBe('none');
  });

  it('una fila del resumen vuelve a su pregunta y "Listo" regresa', () => {
    const form = abrir(FORM('resumen'));
    form.querySelector('input[value="Tarjeta"]').checked = true;
    form.querySelector('#d').value = 'Visa';
    form.querySelector('#s').value = '1.000';
    prepararHojaTelefono(document.getElementById('hoja'));
    expect(form.dataset.preguntaActual).toBe('resumen');
    form.querySelector('[data-resumen-filas] .recibo__fila:nth-child(2)').click();
    expect(titulo(form)).toBe('¿Cómo la reconoces?');
    expect(form.querySelector('[data-preguntas-seguir]').textContent).toBe('Listo');
    form.querySelector('#d').value = 'Mastercard';
    seguir(form);
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.querySelector('[data-resumen-filas]').textContent).toContain('Mastercard');
  });

  it('"Agrega si quieres" abre lo opcional y vuelve con su fila', () => {
    const form = abrir(FORM('resumen'));
    form.querySelector('[data-resumen-fichas] .add').click();
    expect(titulo(form)).toBe('Nota');
    form.querySelector('#n').value = 'Referencia 123';
    seguir(form);
    expect(form.dataset.preguntaActual).toBe('resumen');
    // FAC.1: la nota va aparte, tras otro corte.
    expect(form.querySelector('[data-resumen-notas]').hidden).toBe(false);
    expect(form.querySelector('[data-resumen-notas]').textContent).toContain('Referencia 123');
    expect(form.querySelector('[data-resumen-filas]').textContent).not.toContain('Referencia 123');
    expect(form.querySelector('[data-resumen-fichas]').textContent).not.toContain('Nota');
  });

  it('en escritorio no toca nada', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    const form = abrir();
    expect(form.querySelector('.preguntas__cab')).toBeNull();
    expect(form.querySelector('[name="diaPago"]').type).toBe('number');
  });
});

describe('el armazón con pasos con nombre (GF.2, ADR 177)', () => {
  const matchMediaReal = window.matchMedia;

  const FORM = (inicio = '') => `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Nuevo gasto fijo</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nuevo gasto fijo" data-pasos="Monto|Qué es|Cuándo|Revisar"
              data-resumen-titulo="Así queda tu gasto fijo" data-resumen-agregar="También puedes hacerlo después." data-preguntas-inicio="${inicio}">
          <div class="monto-hero" data-pregunta="¿Cuánto pagas?" data-pregunta-id="monto" data-paso="Monto" data-resumen="Cuánto pagas" data-resumen-orden="2">
            <span hidden data-resumen-icono>$</span>
            <input id="m" name="monto" data-miles value="${inicio ? '85.000' : ''}" required />
          </div>
          <div data-pregunta="¿Qué es?" data-pregunta-id="que" data-paso="Qué es" data-resumen="Qué es" data-resumen-orden="1" data-falta="Elige una categoría.">
            <span hidden data-contexto><span class="ctx">Pagas $85.000</span></span>
            <label class="chip-cat"><input type="radio" name="categoria" value="Arriendo" required ${inicio ? 'checked' : ''} /><span class="chip-cat__label">Arriendo</span></label>
            <label class="chip-cat"><input type="radio" name="categoria" value="Streaming" required /><span class="chip-cat__label">Streaming</span></label>
            <label class="chip-cat"><input type="radio" name="categoria" value="__nueva__" required /><span class="chip-cat__label">Crear categoría</span></label>
          </div>
          <div id="emp" data-pregunta="¿Cuál plataforma?" data-pregunta-id="empresa" data-paso="Qué es" data-resumen="" data-saltar="Sin empresa" hidden>
            <div hidden data-contexto><button type="button" data-preguntas-volver>Cambiar</button></div>
            <label class="chip-cat"><input type="radio" name="marcaId" value="netflix" /><span class="chip-cat__label">Netflix</span></label>
          </div>
          <div id="nueva" data-pregunta="Crea tu categoría" data-pregunta-id="nueva" data-paso="Qué es" data-resumen="" data-seguir="Usar esta categoría" hidden>
            <input id="nn" name="categoriaNuevaNombre" type="text" required />
          </div>
          <div data-pregunta="¿Cuándo lo pagas?" data-pregunta-id="cuando" data-paso="Cuándo" data-resumen-orden="3" data-falta="Toca el día de pago.">
            <div data-resumen-parte="Cada cuánto"><span hidden data-resumen-valor>Cada mes</span>
              <label class="chip-fecha"><input type="radio" name="frecuenciaOpcion" value="Mensual" checked />Mensual</label>
              <label class="chip-fecha"><input type="radio" name="frecuenciaOpcion" value="Quincenal" />Quincenal</label>
              <label class="chip-fecha" data-no-avanza><input type="radio" name="frecuenciaOpcion" value="otra" />Otra</label>
              <label for="frec">Frecuencia</label>
              <select id="frec" name="frecuencia" required><option value="Mensual" selected>Mensual</option><option value="Bimestral">Bimestral</option></select>
            </div>
            <div data-control="dia" data-resumen-parte="Día de pago"><input id="dia" name="diaPago" type="number" value="${inicio ? '15' : ''}" required /></div>
            <div class="aviso-cal" data-resumen-aviso><p id="banner" aria-live="polite">Aparecerá cada mes en tu calendario el día 15.</p></div>
          </div>
          <div data-opcional="Nota"><input id="n" name="nota" type="text" /></div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar gasto fijo</button></div>
        </form>
      </div>
    </div></div>`;

  beforeEach(() => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => { window.matchMedia = matchMediaReal; vi.useRealTimers(); });

  const abrir = (html = FORM()) => {
    document.body.innerHTML = html;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const titulo = (form) => form.querySelector('[data-preguntas-t]').textContent;
  const seguir = (form) => form.querySelector('[data-preguntas-seguir]').click();
  const tocar = (input) => input.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 1 }));
  const pasoActual = (form) => form.querySelector('.etapa--on')?.textContent;
  const pie = (form) => form.querySelector('[data-preguntas-pie]');
  const sinBoton = (form) => pie(form).classList.contains('preguntas__pie--suave');
  const relojFalso = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const pausa = () => vi.advanceTimersByTime(PAUSA_ELEGIR_MS);

  it('los pasos van rotulados en lugar de "1 de 4", y el contexto sube sobre la pregunta', () => {
    const form = abrir();
    expect([...form.querySelectorAll('.preguntas__cab .etapa')].map(e => e.textContent)).toEqual(['Monto', 'Qué es', 'Cuándo', 'Revisar']);
    expect(form.querySelector('.prog')).toBeNull();
    expect(form.querySelector('[data-preguntas-n]').textContent).toBe('');
    expect(pasoActual(form)).toBe('Monto');
    for (const t of ['8', '5', '000']) form.querySelector(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    seguir(form);
    expect(titulo(form)).toBe('¿Qué es?');
    expect(pasoActual(form)).toBe('Qué es');
    expect(form.querySelector('.etapa--hecha').textContent).toBe('Monto');
    const ctx = form.querySelector('[data-preguntas-ctx]');
    expect(ctx.hidden).toBe(false);
    expect(ctx.textContent.trim()).toBe('Pagas $85.000');
    expect(form.querySelector('[data-preguntas-seguir]').textContent).toBe('Siguiente');
  });

  it('GF.3 (ADR 178): elegir es seguir, sin botón; la opción se ve elegida un instante antes de pasar', () => {
    const form = abrir();
    relojFalso();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    expect(titulo(form)).toBe('¿Qué es?');
    expect(sinBoton(form)).toBe(true);
    const arriendo = form.querySelector('[value="Arriendo"]');
    arriendo.checked = true;
    tocar(arriendo);
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS - 1);
    expect(titulo(form)).toBe('¿Qué es?');
    vi.advanceTimersByTime(1);
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    expect(pasoActual(form)).toBe('Cuándo');
    // Cada pantalla entra con su fundido: la cabecera lleva la clase de nuevo.
    expect(form.querySelector('.preg__fila').classList.contains('preguntas__entra')).toBe(true);
    expect(form.querySelector('.preguntas__cab > .etapas').classList.contains('preguntas__entra')).toBe(false);
  });

  it('GF.3: "Crear categoría" lleva a su pantalla, que conserva su botón para escribir', () => {
    const form = abrir();
    relojFalso();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    const crear = form.querySelector('[value="__nueva__"]');
    crear.checked = true;
    form.querySelector('#nueva').hidden = false; // el dominio la muestra al elegir
    tocar(crear);
    pausa();
    expect(titulo(form)).toBe('Crea tu categoría');
    expect(pasoActual(form)).toBe('Qué es');
    expect(sinBoton(form)).toBe(false);
    expect(form.querySelector('[data-preguntas-seguir]').hidden).toBe(false);
    expect(form.querySelector('[data-preguntas-seguir]').textContent).toBe('Usar esta categoría');
  });

  it('GF.3: un segundo toque durante la pausa no salta otra pantalla, y Atrás la anula', () => {
    const form = abrir();
    relojFalso();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    const streaming = form.querySelector('[value="Streaming"]');
    streaming.checked = true;
    form.querySelector('#emp').hidden = false;
    tocar(streaming);
    tocar(streaming);
    pausa();
    pausa();
    expect(titulo(form)).toBe('¿Cuál plataforma?');
    const netflix = form.querySelector('[value="netflix"]');
    netflix.checked = true;
    tocar(netflix);
    document.querySelector('[data-preguntas-atras]').click();
    pausa();
    expect(titulo(form)).toBe('¿Qué es?');
  });

  it('el armazón conserva data-no-avanza y data-avanza para quien los pida', () => {
    const form = abrir(FORM()
      .replace('data-pregunta-id="que"', 'data-pregunta-id="que" data-no-avanza')
      .replace('<label class="chip-cat"><input type="radio" name="categoria" value="__nueva__"', '<label class="chip-cat" data-avanza><input type="radio" name="categoria" value="__nueva__"'));
    relojFalso();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    expect(sinBoton(form)).toBe(false);
    const arriendo = form.querySelector('[value="Arriendo"]');
    arriendo.checked = true;
    tocar(arriendo);
    pausa();
    expect(titulo(form)).toBe('¿Qué es?');
    const crear = form.querySelector('[value="__nueva__"]');
    crear.checked = true;
    form.querySelector('#nueva').hidden = false;
    tocar(crear);
    pausa();
    expect(titulo(form)).toBe('Crea tu categoría');
  });

  it('"Sin empresa" deja la pregunta sin responder y sigue; "Cambiar" vuelve; tocar una empresa sigue', () => {
    const form = abrir();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    form.querySelector('[value="Streaming"]').checked = true;
    form.querySelector('#emp').hidden = false;
    seguir(form);
    expect(titulo(form)).toBe('¿Cuál plataforma?');
    expect(form.querySelector('[data-preguntas-opcional]').hidden).toBe(false);
    const saltar = form.querySelector('[data-preguntas-saltar]');
    expect(saltar.hidden).toBe(false);
    expect(saltar.textContent).toBe('Sin empresa');
    // GF.3 (ADR 178 D1): el pie se queda solo con "Sin empresa".
    expect(sinBoton(form)).toBe(false);
    expect(form.querySelector('[data-preguntas-seguir]').hidden).toBe(true);
    form.querySelector('[data-preguntas-ctx] [data-preguntas-volver]').click();
    expect(titulo(form)).toBe('¿Qué es?');
    seguir(form);
    form.querySelector('[value="netflix"]').checked = true;
    saltar.click();
    expect(form.querySelector('[value="netflix"]').checked).toBe(false);
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    expect(saltar.hidden).toBe(true);
    expect(form.querySelector('[data-preguntas-opcional]').hidden).toBe(true);
    // Tocar una empresa sigue a "¿Cuándo lo pagas?".
    relojFalso();
    document.querySelector('[data-preguntas-atras]').click();
    expect(titulo(form)).toBe('¿Cuál plataforma?');
    const netflix = form.querySelector('[value="netflix"]');
    netflix.checked = true;
    tocar(netflix);
    pausa();
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
  });

  it('GF.3: cada cuánto espera al día sin marcar error; el día sigue; con el día puesto, cada cuánto sigue', () => {
    const form = abrir();
    relojFalso();
    form.querySelector('#m').value = '85.000';
    seguir(form);
    form.querySelector('[value="Arriendo"]').checked = true;
    seguir(form);
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    expect(sinBoton(form)).toBe(true);
    const quincenal = form.querySelector('[value="Quincenal"]');
    quincenal.checked = true;
    tocar(quincenal);
    pausa();
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    expect(form.textContent).not.toContain('Toca el día de pago.');
    form.querySelector('[data-dia="15"]').click();
    expect(form.querySelector('[data-dia="15"]').getAttribute('aria-pressed')).toBe('true');
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    pausa();
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(pasoActual(form)).toBe('Revisar');
    // Atrás desde el resumen: con el día puesto, cambiar cada cuánto sigue.
    document.querySelector('[data-preguntas-atras]').click();
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    const mensual = form.querySelector('[value="Mensual"]');
    mensual.checked = true;
    tocar(mensual);
    pausa();
    expect(form.dataset.preguntaActual).toBe('resumen');
  });

  it('GF.3: "Otra" frecuencia frena; elegir en su desplegable sigue si ya hay día', () => {
    const form = abrir(FORM('resumen'));
    relojFalso();
    form.querySelector('[data-resumen-filas] .recibo__fila:nth-child(3)').click();
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    const otra = form.querySelector('[value="otra"]');
    otra.checked = true;
    tocar(otra);
    pausa();
    expect(titulo(form)).toBe('¿Cuándo lo pagas?');
    // Elegir en el desplegable de Finko escribe el select y despacha change.
    const frec = form.querySelector('#frec');
    frec.value = 'Bimestral';
    frec.dispatchEvent(new Event('change', { bubbles: true }));
    pausa();
    expect(form.dataset.preguntaActual).toBe('resumen');
  });

  it('GF.3: un select que cambia con otra pregunta a la vista no avanza nada', () => {
    const form = abrir();
    relojFalso();
    const frec = form.querySelector('#frec');
    frec.value = 'Bimestral';
    frec.dispatchEvent(new Event('change', { bubbles: true }));
    pausa();
    expect(titulo(form)).toBe('¿Cuánto pagas?');
    expect(form.dataset.preguntaActual).toBe('monto');
  });

  it('el resumen ordena las filas, parte un bloque en dos, lleva sus íconos y repite el aviso', () => {
    const form = abrir(FORM('resumen'));
    expect(titulo(form)).toBe('Así queda tu gasto fijo');
    expect(form.querySelector('[data-preguntas-s]').hidden).toBe(false);
    const filas = [...form.querySelectorAll('[data-resumen-filas] .recibo__fila')]
      .map(f => [f.querySelector('.recibo__k').textContent, f.querySelector('.recibo__v').textContent]);
    expect(filas).toEqual([
      ['Qué es', 'Arriendo'], ['Cada cuánto', 'Cada mes'], ['Día de pago', 'El 15 de cada mes'],
    ]);
    // FAC.1 (ADR 180 D4): el bloque `data-cifra` es la cifra de la factura,
    // con el título del formulario; tocarla vuelve a su pregunta.
    expect(form.querySelector('[data-resumen-monto]').textContent).toBe('$85.000');
    expect(form.querySelector('[data-resumen-que]').textContent).toBe('Cuánto pagas');
    expect(form.querySelector('[data-resumen-cifra]').dataset.preguntasIr).toBe('monto');
    // Cada fila lleva un ícono: el propio del bloque o uno de contorno.
    expect([...form.querySelectorAll('[data-resumen-filas] .recibo__fila')].every(f => f.querySelector('.recibo__ico'))).toBe(true);
    const aviso = form.querySelector('[data-resumen-aviso-caja]');
    expect(aviso.hidden).toBe(false);
    expect(aviso.classList.contains('aviso-cal')).toBe(true);
    expect(aviso.textContent.trim()).toBe('Aparecerá cada mes en tu calendario el día 15.');
    // Copia sin id ni aria-live.
    expect(aviso.querySelector('[id], [aria-live]')).toBeNull();
    expect(form.querySelector('.preguntas__agregar-s').textContent).toBe('También puedes hacerlo después.');
  });

  it('desde el resumen, "Qué es" lleva a las preguntas de su paso antes de volver', () => {
    const form = abrir(FORM('resumen'));
    form.querySelector('[data-resumen-filas] .recibo__fila').click();
    expect(titulo(form)).toBe('¿Qué es?');
    // GF.3 (ADR 178 D1): sin "Listo" en una pantalla de elegir; Atrás vuelve.
    expect(sinBoton(form)).toBe(true);
    form.querySelector('[value="Streaming"]').checked = true;
    form.querySelector('#emp').hidden = false;
    // Con la empresa a la vista, sigue a ella y no al resumen.
    seguir(form);
    expect(titulo(form)).toBe('¿Cuál plataforma?');
    expect(form.querySelector('[data-preguntas-seguir]').hidden).toBe(true);
    expect(form.querySelector('[data-preguntas-saltar]').hidden).toBe(false);
    document.querySelector('[data-preguntas-atras]').click();
    expect(titulo(form)).toBe('¿Qué es?');
    seguir(form);
    seguir(form);
    expect(form.dataset.preguntaActual).toBe('resumen');
    // La empresa no tiene fila propia.
    expect([...form.querySelectorAll('.recibo__k')].map(k => k.textContent)).not.toContain('¿Cuál plataforma?');
  });
});

describe('simboloDeFilaFactura() - el ícono de contorno de una fila de la factura (FAC.1, ADR 180 D4)', () => {
  it('elige el ícono por lo que dice el rótulo, y un documento si no hay pista', () => {
    expect(simboloDeFilaFactura('Nota')).toBe('i-nota');
    expect(simboloDeFilaFactura('Cada cuánto')).toBe('i-recurring');
    expect(simboloDeFilaFactura('Día de pago')).toBe('i-agenda');
    // GAS.10f (ADR 185 D7): el rayo y el billete, como el tablero.
    expect(simboloDeFilaFactura('Débito automático')).toBe('i-bolt');
    // DEU.1 (ADR 207 D10): la llave para pagarle a alguien; el préstamo y lo
    // que le pagas, como el lienzo de los formularios de deuda.
    expect(simboloDeFilaFactura('Para pagar')).toBe('i-key');
    expect(simboloDeFilaFactura('Te prestó el')).toBe('i-agenda');
    expect(simboloDeFilaFactura('Le pagas')).toBe('i-saldo');
    expect(simboloDeFilaFactura('Recibí este dinero')).toBe('i-cuentas');
    expect(simboloDeFilaFactura('Cuenta donde llega')).toBe('i-cuentas');
    expect(simboloDeFilaFactura('Tasa de interés')).toBe('i-percent');
    expect(simboloDeFilaFactura('Con quién')).toBe('i-users');
    expect(simboloDeFilaFactura('Cuota')).toBe('i-saldo');
    expect(simboloDeFilaFactura('Nombre')).toBe('c-etiqueta');
    expect(simboloDeFilaFactura('Meta')).toBe('c-etiqueta');
    expect(simboloDeFilaFactura('Guardado en')).toBe('i-cuentas');
    expect(simboloDeFilaFactura('Algo raro')).toBe('i-doc');
  });
});

describe('GAS.15b (ADR 191): pasos con lo elegido, pantalla sin título, sin teclado y la factura con teja', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Nueva deuda</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nueva deuda" data-pasos="Crédito|Cuánto|Cuota|Revisar" data-pasos-elegido>
          <input type="hidden" name="tipo" value="deuda-entidad" />
          <div hidden data-factura-quien><span class="factura__quien-teja">DV</span><span class="factura__quien-txt"><span class="factura__quien-n">Libre inversión</span><span class="factura__quien-s">Davivienda</span></span></div>
          <div data-pregunta="¿Qué crédito es?" data-titulo-oculto data-paso="Crédito" data-no-avanza data-resumen="">
            <span hidden data-etapa-valor>Davivienda</span>
            <label class="chip-cat"><input type="radio" name="categoria" value="Libre inversión" required checked /><span class="chip-cat__label">Libre inversión</span></label>
          </div>
          <div class="monto-hero" data-pregunta="¿Cuánto debes hoy?" data-paso="Cuánto" data-resumen="debes hoy">
            <input id="s" name="saldoTotal" data-miles required />
          </div>
          <div data-pregunta="¿Cuánto y qué día pagas?" data-titulo-oculto data-paso="Cuota" data-no-avanza data-sin-teclado data-resumen="Cuota">
            <input id="c" name="cuotaMensual" data-miles required />
          </div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar deuda</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = () => {
    document.body.innerHTML = FORM;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const seguir = (form) => form.querySelector('[data-preguntas-seguir]').click();

  beforeEach(() => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('la pantalla sin título lo deja solo para el lector; el paso hecho dice lo elegido y se toca para volver', () => {
    const form = abrir();
    const cab = form.querySelector('.preguntas__cab');
    expect(cab.classList.contains('preguntas__cab--sin-titulo')).toBe(true);
    expect(form.querySelector('[data-preguntas-t]').textContent).toBe('¿Qué crédito es?');
    seguir(form);
    expect(cab.classList.contains('preguntas__cab--sin-titulo')).toBe(false);
    const etapas = () => [...form.querySelectorAll('.etapa')].map(e => e.textContent.trim());
    expect(etapas()).toEqual(['Davivienda', 'Cuánto', 'Cuota', 'Revisar']);
    const volver = form.querySelector('.etapa--hecha [data-preguntas-paso]');
    expect(volver.getAttribute('aria-label')).toBe('Davivienda, crédito: volver a este paso');
    form.querySelector('#s').value = '6.000.000';
    seguir(form);
    expect(etapas()).toEqual(['Davivienda', '$6.000.000', 'Cuota', 'Revisar']);
    form.querySelector('.etapa--hecha [data-preguntas-paso]').click();
    expect(form.querySelector('[data-preguntas-t]').textContent).toBe('¿Qué crédito es?');
  });

  it('sin teclado de Finko donde se pide; la factura lleva la teja y la cifra a su lado', () => {
    const form = abrir();
    expect(form.querySelector('#c').closest('[data-pregunta]').querySelector('[data-kp-zona]')).toBeNull();
    expect(form.querySelector('#s').closest('[data-pregunta]').querySelector('[data-kp-zona]')).not.toBeNull();
    seguir(form);
    form.querySelector('#s').value = '6.000.000';
    seguir(form);
    form.querySelector('#c').value = '400.000';
    seguir(form);
    const quien = form.querySelector('[data-resumen-quien]');
    expect(quien.hidden).toBe(false);
    expect(quien.querySelector('.factura__quien-n').textContent).toBe('Libre inversión');
    expect(quien.querySelector('[data-resumen-cifra]')).not.toBeNull();
    expect(quien.querySelector('[data-resumen-monto]').textContent).toBe('$6.000.000');
    expect(form.querySelector('.factura__papel').classList.contains('factura__papel--quien')).toBe(true);
  });
});

describe('GAS.15h (ADR 195 D3): con data-pasos-elegido="actual", el paso en curso dice lo elegido', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Nuevo gasto fijo</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nuevo gasto fijo" data-pasos="Monto|Qué es|Cuándo|Revisar" data-pasos-elegido="actual">
          <div class="monto-hero" data-pregunta="¿Cuánto pagas?" data-paso="Monto" data-resumen="Monto">
            <span hidden data-etapa-valor>$62.000</span>
            <input id="m" name="monto" data-miles required />
          </div>
          <div data-pregunta="¿Qué es?" data-titulo-oculto data-paso="Qué es" data-no-avanza data-resumen="">
            <span hidden data-etapa-valor>Servicios públicos</span>
            <label class="chip-cat"><input type="radio" name="categoria" value="Servicios públicos" required checked /><span class="chip-cat__label">Servicios públicos</span></label>
          </div>
          <div data-pregunta="¿Con qué empresa?" data-titulo-oculto data-paso="Qué es" data-no-avanza data-resumen="">
            <input id="e" name="empresa" />
          </div>
          <div data-pregunta="¿Cuándo lo pagas?" data-titulo-oculto data-paso="Cuándo" data-no-avanza data-sin-teclado data-resumen="">
            <input id="d" name="dia" required />
          </div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar</button></div>
        </form>
      </div>
    </div></div>`;

  beforeEach(() => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('en la primera pantalla del paso, su nombre; en la segunda, lo elegido en la primera', () => {
    document.body.innerHTML = FORM;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    const form = overlay.querySelector('form');
    const etapas = () => [...form.querySelectorAll('.etapa')].map(e => e.textContent.trim());
    const seguir = () => form.querySelector('[data-preguntas-seguir]').click();
    form.querySelector('#m').value = '62.000';
    seguir();
    expect(etapas()).toEqual(['$62.000', 'Qué es', 'Cuándo', 'Revisar']);
    seguir();
    expect(etapas()).toEqual(['$62.000', 'Servicios públicos', 'Cuándo', 'Revisar']);
    // El paso en curso no es un botón para volver: sigue siendo el de ahora.
    expect(form.querySelector('.etapa--on [data-preguntas-paso]')).toBeNull();
    expect(form.querySelector('.etapa--on').getAttribute('aria-current')).toBe('step');
  });
});

describe('DEU.2 (ADR 208): papel y teclado', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = (inicio = '') => `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Deuda con una persona</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nueva deuda" data-papel data-resumen-titulo="Así queda tu deuda" data-preguntas-inicio="${inicio}"
              data-resumen-opcionales="Te prestó el|Te cobra interés|Nota">
          <input type="hidden" name="tipo" value="deuda-personal" />
          <div class="papel" data-papel-hoja hidden>
            <button type="button" class="papel__l" id="l-nombre" data-preguntas-ir="nombre" data-papel-de="nombre" data-papel-cede="nombre">Nombre</button>
            <div data-papel-ranura="nombre"></div>
            <button type="button" class="papel__l" id="l-rel" data-preguntas-ir="relacion" data-papel-de="relacion">Quién es</button>
            <button type="button" class="papel__l" id="l-saldo" data-preguntas-ir="saldo" data-papel-de="saldo"><span data-papel-caret-de="saldo">$</span></button>
            <button type="button" class="papel__l" id="l-pago" data-preguntas-ir="como" data-papel-de="como dia">Cómo</button>
            <div data-papel-extra></div>
          </div>
          <div data-pregunta="¿A quién le debes?" data-pregunta-id="nombre" data-papel-escribe data-resumen="">
            <input id="n" name="descripcion" type="text" value="${inicio ? 'Juan' : ''}" required />
          </div>
          <div data-pregunta="¿Quién es para ti?" data-pregunta-id="relacion" data-resumen="">
            <label class="chip-cat"><input type="radio" name="categoria" value="Amigo" required${inicio ? ' checked' : ''} /><span class="chip-cat__label">Amigo</span></label>
          </div>
          <div class="monto-hero" data-pregunta="¿Cuánto le debes?" data-pregunta-id="saldo" data-resumen="">
            <input id="s" name="saldoTotal" data-miles value="${inicio ? '500.000' : ''}" required />
          </div>
          <div data-pregunta="¿Cómo le vas a pagar?" data-pregunta-id="como" data-resumen="">
            <label class="chip-cat"><input type="radio" name="formaPago" value="cuota" required${inicio ? ' checked' : ''} /><span class="chip-cat__label">Cada mes</span></label>
          </div>
          <div data-pregunta="¿Qué día le pagas?" data-pregunta-id="dia" data-control="dia" data-resumen="">
            <input id="dia" name="diaPago" type="number" value="${inicio ? '10' : ''}" required />
          </div>
          <div class="form-group" data-opcional="Nota"><input id="nota" name="nota" type="text" /></div>
          <div class="form-group" data-opcional="Te prestó el" data-resumen-fila><span hidden data-resumen-valor>Hoy, 30 de noviembre</span></div>
          <div class="form-group" data-opcional="Te cobra interés" data-papel-sugerida><span hidden data-resumen-valor></span></div>
          <div class="mini-hoja" id="mini" hidden></div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar deuda</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = (inicio = '') => {
    document.body.innerHTML = FORM(inicio);
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const titulo = (form) => form.querySelector('[data-preguntas-t]').textContent;
  const seguir = (form) => form.querySelector('[data-preguntas-seguir]').click();
  const tocar = (input) => input.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 1 }));

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
  });

  it('arma el papel arriba y el teclado abajo; lo que se escribe va a su renglón', () => {
    const form = abrir();
    expect(form.classList.contains('form-papel')).toBe(true);
    const [zona, ranura, teclado] = [...form.children].filter(el => !el.matches('input[type="hidden"], .mini-hoja'));
    expect(zona.className).toBe('papel-zona');
    expect(ranura.className).toBe('papel-ranura');
    expect(teclado.classList.contains('papel-teclado')).toBe(true);
    expect(form.querySelector('[data-papel-hoja]').hidden).toBe(false);
    // El nombre se escribe en el papel; la mini-hoja se queda en el formulario.
    expect(form.querySelector('[data-papel-ranura="nombre"] #n')).not.toBeNull();
    expect([...form.children].some(el => el.matches('.mini-hoja'))).toBe(true);
    // Sin pasos, sin factura aparte y sin Atrás.
    expect(form.querySelector('.etapas, .prog, .factura')).toBeNull();
    expect(form.closest('.modal').querySelector('[data-preguntas-atras]').hidden).toBe(true);
    // Empieza por el nombre: su renglón cede el lugar y la pregunta no va abajo.
    expect(form.dataset.preguntaActual).toBe('nombre');
    expect(form.querySelector('#l-nombre').hidden).toBe(true);
    expect(form.querySelector('.preguntas__cab').hidden).toBe(true);
    expect(form.querySelector('#l-nombre').classList.contains('papel__l--on')).toBe(true);
  });

  it('sigue el orden del formulario aunque el nombre viva en el papel; elegir lleva a lo que falta', () => {
    const form = abrir();
    form.querySelector('#n').value = 'Juan Diego';
    seguir(form);
    expect(titulo(form)).toBe('¿Quién es para ti?');
    expect(form.querySelector('#l-nombre').hidden).toBe(false);
    expect(form.querySelector('#l-rel').classList.contains('papel__l--on')).toBe(true);
    const amigo = form.querySelector('input[value="Amigo"]');
    amigo.checked = true;
    tocar(amigo);
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
    expect(titulo(form)).toBe('¿Cuánto le debes?');
    // El dinero lleva el teclado de Finko con su ícono y "Siguiente" (GUI.1,
    // ADR 219 D2); el cursor va arriba.
    expect(form.querySelector('[data-pregunta-on] .kp__sistema--icono')).not.toBeNull();
    expect(form.querySelector('[data-preguntas-seguir]').textContent.trim()).toBe('Siguiente');
    expect(form.querySelector('[data-papel-caret-de="saldo"]').classList.contains('papel__caret')).toBe(true);
    for (const t of ['5', '0', '0', '000']) form.querySelector(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    seguir(form);
    expect(titulo(form)).toBe('¿Cómo le vas a pagar?');
    // Sin todo respondido, nada de lo opcional en el papel.
    expect(form.querySelector('[data-papel-extra]').innerHTML).toBe('');
  });

  it('AHO.1d: en "Agrega si quieres", lo que dice (`data-papel-mas`) y su línea de debajo', () => {
    document.body.innerHTML = FORM('resumen').replace('data-opcional="Nota"', 'data-opcional="Nota" data-resumen="Tu nota" data-papel-mas="Anotar algo" data-papel-mas-sub="Lo que quieras recordar"');
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    const mas = [...overlay.querySelectorAll('[data-papel-extra] .papel__mas')].at(-1);
    expect(mas.querySelector('.papel__mas-t').firstChild.textContent).toBe('Anotar algo');
    expect(mas.querySelector('.papel__mas-s').textContent).toBe('Lo que quieras recordar');
    // ADR 254 D1: el lector de pantalla también dice para qué sirve.
    expect(mas.getAttribute('aria-label')).toBe('Agregar anotar algo: lo que quieras recordar');
  });

  it('con todo respondido, el papel es el resumen: lo opcional al final y el botón de guardar', () => {
    const form = abrir('resumen');
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.classList.contains('form-papel--listo')).toBe(true);
    expect(form.querySelector('.modal__footer--principal:not(.preguntas__pie)').hasAttribute('data-pregunta-on')).toBe(true);
    const extra = form.querySelector('[data-papel-extra]');
    // "Te prestó el" va con las filas; lo demás, bajo "Agrega si quieres", en su orden.
    expect([...extra.querySelectorAll('.papel__fila .papel__k-chico')].map(k => k.textContent)).toEqual(['Te prestó el']);
    expect(extra.querySelector('.papel__fila').textContent).toContain('Hoy, 30 de noviembre');
    expect([...extra.querySelectorAll('.papel__mas-t')].map(k => k.firstChild.textContent)).toEqual(['Te cobra interés', 'Nota']);
    // ADR 254 D1: cada una dice para qué sirve.
    expect([...extra.querySelectorAll('.papel__mas-s')].map(k => k.textContent)).toEqual(['Si te cobra algo por prestarte', 'Algo que quieras recordar']);
    expect(extra.querySelector('.papel__mas .papel__sugerida').textContent).toBe('Sugerida');
    expect(extra.querySelector('.papel__mas').getAttribute('aria-label')).toBe('Agregar te cobra interés: si te cobra algo por prestarte, sugerida');
    // Agregar una nota la pasa a las filas.
    extra.querySelector('[data-preguntas-ir]:not(.papel__fila):last-child').click();
    expect(titulo(form)).toBe('Nota');
    form.querySelector('#nota').value = 'Pagar en efectivo';
    form.querySelector('#nota').dispatchEvent(new Event('input', { bubbles: true }));
    expect([...extra.querySelectorAll('.papel__fila .papel__k-chico')].map(k => k.textContent)).toEqual(['Te prestó el', 'Nota']);
    seguir(form);
    expect(form.dataset.preguntaActual).toBe('resumen');
  });

  it('tocar un renglón vuelve a su control con el valor puesto y, desde el renglón, recorre su grupo', () => {
    const form = abrir('resumen');
    form.querySelector('#l-pago').click();
    expect(titulo(form)).toBe('¿Cómo le vas a pagar?');
    expect(form.querySelector('input[value="cuota"]').checked).toBe(true);
    expect(form.querySelector('#l-pago').classList.contains('papel__l--on')).toBe(true);
    const cuota = form.querySelector('input[value="cuota"]');
    tocar(cuota);
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
    // El renglón dice "como dia": sigue al día aunque ya tenga valor.
    expect(titulo(form)).toBe('¿Qué día le pagas?');
    form.querySelector('[data-dia="12"]').click();
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.querySelector('#dia').value).toBe('12');
  });

  it('un control que elige fuera del motor avisa con "preguntas:elegido"', () => {
    const form = abrir('resumen');
    form.querySelector('#l-rel').click();
    expect(titulo(form)).toBe('¿Quién es para ti?');
    form.querySelector('[data-pregunta-on]').dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
    expect(form.dataset.preguntaActual).toBe('resumen');
  });

  describe('GUI.1 (ADR 219 D1 y D2): la bandeja dice dónde estás', () => {
    const paso = (form) => form.querySelector('[data-preguntas-paso-t]').textContent;
    const segs = (form) => [...form.querySelectorAll('[data-preguntas-segs] .preg__seg')]
      .map(s => (s.classList.contains('preg__seg--on') ? 'on' : s.classList.contains('preg__seg--hecho') ? 'hecho' : '-'));
    const anterior = (form) => form.querySelector('.preg__anterior');
    const dice = (form) => form.querySelector('[data-preguntas-seguir]').textContent.trim();

    it('"N de M" con sus segmentos y "Anterior", que vuelve con la respuesta puesta', () => {
      const form = abrir();
      // La fila va en la bandeja, sobre la pregunta, y empieza sin "Anterior".
      expect(form.querySelector('.papel-teclado .preguntas__cab [data-preguntas-paso-fila]')).not.toBeNull();
      expect(anterior(form).hidden).toBe(true);
      form.querySelector('#n').value = 'Juan Diego';
      seguir(form);
      expect(paso(form)).toBe('2 de 5');
      expect(segs(form)).toEqual(['hecho', 'on', '-', '-', '-']);
      expect(anterior(form).hidden).toBe(false);
      expect(anterior(form).getAttribute('aria-label')).toBe('Volver a la pregunta anterior');
      anterior(form).click();
      expect(form.dataset.preguntaActual).toBe('nombre');
      expect(form.querySelector('#n').value).toBe('Juan Diego');
    });

    it('lo que deja de aplicar descuenta su segmento y lo que se suma entra a la vista', () => {
      const form = abrir();
      const dia = form.querySelector('[data-pregunta-id="dia"]');
      dia.hidden = true;
      form.querySelector('#n').value = 'Juan';
      seguir(form);
      expect(paso(form)).toBe('2 de 4');
      anterior(form).click();
      dia.hidden = false;
      seguir(form);
      expect(paso(form)).toBe('2 de 5');
    });

    it('"Siguiente" entre preguntas; "Listo" al corregir desde el papel completo y en lo opcional', () => {
      const form = abrir('resumen');
      // El papel completo: "Todo listo", los segmentos llenos, su título y sin "Anterior".
      expect(form.querySelector('.preguntas__cab').hidden).toBe(false);
      expect(paso(form)).toBe('Todo listo');
      expect(segs(form)).toEqual(['hecho', 'hecho', 'hecho', 'hecho', 'hecho']);
      expect(titulo(form)).toBe('Así queda tu deuda');
      expect(form.querySelector('[data-preguntas-s]').textContent).toBe('Toca un dato para cambiarlo.');
      expect(anterior(form).hidden).toBe(true);
      // Corregir la cifra: "Corrigiendo", "Listo" y "Anterior" vuelve al papel completo.
      form.querySelector('#l-saldo').click();
      expect(paso(form)).toBe('Corrigiendo · vuelve al resumen');
      expect(form.querySelector('[data-preguntas-segs]').hidden).toBe(true);
      expect(dice(form)).toBe('Listo');
      anterior(form).click();
      expect(form.dataset.preguntaActual).toBe('resumen');
      // Lo opcional.
      form.querySelector('[data-papel-extra] .papel__mas:last-child').click();
      expect(titulo(form)).toBe('Nota');
      expect(paso(form)).toBe('Opcional · vuelve al resumen');
      expect(dice(form)).toBe('Listo');
    });

    describe('GUI.6c (ADR 219 D8): pasos respondidos en la hoja que abre el formulario', () => {
      const abrirDesdeHoja = (inicio) => {
        document.body.innerHTML = FORM(inicio).replace(`data-preguntas-inicio="${inicio}"`,
          `data-preguntas-inicio="${inicio}" data-pasos-antes="2" data-pasos-fuera="nombre relacion"`);
        const overlay = document.getElementById('hoja');
        prepararHojaTelefono(overlay);
        overlay.dataset.open = '';
        return overlay.querySelector('form');
      };

      it('la fila cuenta los pasos de la hoja y no vuelve a contar lo que ella respondió', () => {
        const form = abrirDesdeHoja('saldo');
        expect(form.dataset.preguntaActual).toBe('saldo');
        expect(paso(form)).toBe('3 de 5');
        expect(segs(form)).toEqual(['hecho', 'hecho', 'on', '-', '-']);
        // Sin "cómo le pagas", el papel sigue ahí (lo respondido se salta).
        form.querySelector('input[name="formaPago"]').checked = false;
        seguir(form);
        expect(form.dataset.preguntaActual).toBe('como');
        expect(paso(form)).toBe('4 de 5');
        anterior(form).click();
        expect(form.dataset.preguntaActual).toBe('saldo');
      });

      it('"Anterior" en la primera pregunta propia despacha "preguntas:antes" y no salta a lo de la hoja', () => {
        const form = abrirDesdeHoja('saldo');
        const antes = vi.fn();
        form.addEventListener('preguntas:antes', antes);
        expect(anterior(form).hidden).toBe(false);
        anterior(form).click();
        expect(antes).toHaveBeenCalledTimes(1);
        expect(form.dataset.preguntaActual).toBe('saldo');
      });

      it('lo que respondió la hoja se corrige desde el papel completo, como "Corrigiendo"', () => {
        const form = abrirDesdeHoja('resumen');
        expect(paso(form)).toBe('Todo listo');
        expect(segs(form)).toEqual(['hecho', 'hecho', 'hecho', 'hecho', 'hecho']);
        form.querySelector('#l-nombre').click();
        expect(form.dataset.preguntaActual).toBe('nombre');
        expect(paso(form)).toBe('Corrigiendo · vuelve al resumen');
        expect(form.querySelector('[data-preguntas-segs]').hidden).toBe(true);
      });

      it('sin pasos de la hoja, el formulario cuenta como siempre', () => {
        const form = abrir('saldo');
        expect(paso(form)).toBe('3 de 5');
        const antes = vi.fn();
        form.addEventListener('preguntas:antes', antes);
        anterior(form).click();
        expect(antes).not.toHaveBeenCalled();
        expect(form.dataset.preguntaActual).toBe('relacion');
      });
    });

    it('con una sola pregunta, "Un dato" y sin segmentos', () => {
      document.body.innerHTML = `
        <div class="modal-overlay" id="hoja"><div class="modal">
          <header class="modal__header"><h2 class="modal__title">Abonar</h2></header>
          <div class="modal__body">
            <form id="f1" novalidate data-preguntas="Abono" data-papel>
              <div class="papel" data-papel-hoja hidden><button type="button" class="papel__l" data-preguntas-ir="monto" data-papel-de="monto">Abonas</button></div>
              <div data-pregunta="¿Cuánto abonas?" data-pregunta-id="monto" data-resumen=""><input id="m" name="monto" data-miles required /></div>
              <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Abonar</button></div>
            </form>
          </div>
        </div></div>`;
      const overlay = document.getElementById('hoja');
      prepararHojaTelefono(overlay);
      overlay.dataset.open = '';
      const form = overlay.querySelector('form');
      expect(paso(form)).toBe('Un dato');
      expect(form.querySelector('[data-preguntas-segs]').hidden).toBe(true);
      expect(anterior(form).hidden).toBe(true);
    });

    it('la pregunta nueva entra desde la derecha y, con "Anterior", desde la izquierda', () => {
      const form = abrir();
      form.querySelector('#n').value = 'Juan';
      seguir(form);
      const fila = form.querySelector('.preguntas__cab .preg__fila');
      expect(fila.classList.contains('preguntas__entra')).toBe(true);
      expect(fila.classList.contains('preguntas__entra--atras')).toBe(false);
      expect(form.querySelector('[data-preguntas-paso-fila]').classList.contains('preguntas__entra')).toBe(false);
      anterior(form).click();
      seguir(form);
      expect(fila.classList.contains('preguntas__entra--atras')).toBe(false);
      const amigo = form.querySelector('input[value="Amigo"]');
      amigo.checked = true;
      tocar(amigo);
      vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
      anterior(form).click();
      expect(titulo(form)).toBe('¿Quién es para ti?');
      expect(fila.classList.contains('preguntas__entra--atras')).toBe(true);
    });
  });

  describe('GUI.2 (ADR 219 D3): "Siguiente" vive dentro del teclado', () => {
    const boton = (form) => form.querySelector('[data-preguntas-seguir]');
    const pie = (form) => form.querySelector('[data-preguntas-pie]');
    const anterior = (form) => form.querySelector('.preg__anterior');
    const UNA = (extra = '') => `
      <div class="modal-overlay" id="hoja"><div class="modal">
        <header class="modal__header"><h2 class="modal__title">Abonar</h2></header>
        <div class="modal__body">
          <form id="f1" novalidate data-preguntas="Abono" data-papel>
            <div class="papel" data-papel-hoja hidden><button type="button" class="papel__l" data-preguntas-ir="monto" data-papel-de="monto">Abonas</button></div>
            <div data-pregunta="¿Cuánto abonas?" data-pregunta-id="monto" data-resumen=""${extra}><input id="m" name="monto" data-miles required /></div>
            <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Abonar</button></div>
          </form>
        </div>
      </div></div>`;
    const abrirUna = (extra) => {
      document.body.innerHTML = UNA(extra);
      const overlay = document.getElementById('hoja');
      prepararHojaTelefono(overlay);
      overlay.dataset.open = '';
      return overlay.querySelector('form');
    };

    it('en el dinero es la cuarta columna del teclado y el pie se va; al elegir vuelve al pie', () => {
      const form = abrir();
      form.querySelector('#n').value = 'Juan';
      seguir(form);
      const amigo = form.querySelector('input[value="Amigo"]');
      amigo.checked = true;
      tocar(amigo);
      vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
      expect(titulo(form)).toBe('¿Cuánto le debes?');
      const kp = form.querySelector('[data-pregunta-on] .kp');
      expect(boton(form).parentElement).toBe(kp);
      expect(kp.classList.contains('kp--accion')).toBe(true);
      expect(boton(form).classList.contains('kp__accion')).toBe(true);
      expect(pie(form).hasAttribute('data-pie-vacio')).toBe(true);
      // Sin escribir, gris; con la cifra, no.
      expect(kp.classList.contains('kp--vacio')).toBe(true);
      expect(boton(form).hasAttribute('data-vacio-sigue')).toBe(false);
      for (const tecla of ['5', '0', '0', '000']) kp.querySelector(`[data-tecla="${tecla}"]`).click();
      expect(kp.classList.contains('kp--vacio')).toBe(false);
      // Tocarla sigue, como el botón del pie.
      seguir(form);
      expect(titulo(form)).toBe('¿Cómo le vas a pagar?');
      expect(boton(form).parentElement).toBe(pie(form));
      expect(boton(form).classList.contains('kp__accion')).toBe(false);
      expect(kp.classList.contains('kp--accion')).toBe(false);
      expect(pie(form).hasAttribute('data-pie-vacio')).toBe(false);
    });

    it('guardar no es una tecla: con `data-seguir-guarda` el botón ancho se queda en el pie', () => {
      let form = abrirUna();
      expect(boton(form).parentElement.classList.contains('kp')).toBe(true);
      form = abrirUna(' data-seguir-guarda="Abonar"');
      expect(boton(form).parentElement).toBe(pie(form));
      expect(boton(form).dataset.seguirDice).toBe('guarda');
      expect(form.querySelector('.kp').classList.contains('kp--accion')).toBe(false);
      expect(pie(form).hasAttribute('data-pie-vacio')).toBe(false);
    });

    it('el papel completo lo devuelve al pie; al corregir la cifra vuelve al teclado; lo opcional no se ve gris', () => {
      const form = abrir('resumen');
      expect(boton(form).parentElement).toBe(pie(form));
      form.querySelector('#l-saldo').click();
      expect(boton(form).parentElement.classList.contains('kp')).toBe(true);
      expect(boton(form).textContent.trim()).toBe('Listo');
      expect(boton(form).hasAttribute('data-vacio-sigue')).toBe(false);
      anterior(form).click();
      expect(boton(form).parentElement).toBe(pie(form));
      form.querySelector('[data-papel-extra] .papel__mas:last-child').click();
      expect(titulo(form)).toBe('Nota');
      expect(boton(form).hasAttribute('data-vacio-sigue')).toBe(true);
    });
  });


  describe('GUI.3 (ADR 219 D4): el teclado de letras en un nombre que el flujo abre solo', () => {
    const conLetras = () => {
      document.body.innerHTML = FORM().replace('data-pregunta-id="nombre" data-papel-escribe', 'data-pregunta-id="nombre" data-papel-escribe data-letras')
        .replace('<input id="n" name="descripcion" type="text"', '<input id="n" name="descripcion" type="text" data-texto="persona"');
      const overlay = document.getElementById('hoja');
      prepararHojaTelefono(overlay);
      overlay.dataset.open = '';
      return overlay.querySelector('form');
    };
    const zona = (form) => form.querySelector('[data-kl-zona]');

    it('un solo teclado en la bandeja, antes del pie; la pregunta se ve y "Siguiente" va en su cuarta fila', () => {
      const form = conLetras();
      expect(form.querySelectorAll('[data-kl-zona]')).toHaveLength(1);
      expect(zona(form).parentElement.classList.contains('papel-teclado')).toBe(true);
      expect(zona(form).nextElementSibling.matches('[data-preguntas-pie]')).toBe(true);
      expect(zona(form).hasAttribute('data-pregunta-on')).toBe(true);
      expect(form.querySelector('.preguntas__cab').hidden).toBe(false);
      expect(form.classList.contains('form-papel--letras')).toBe(true);
      const campo = form.querySelector('#n');
      expect(campo.hasAttribute('data-teclado-letras')).toBe(true);
      expect(campo.inputMode).toBe('none');
      expect(form.querySelector('[data-preguntas-seguir]').parentElement.classList.contains('kl')).toBe(true);
      expect(form.querySelector('[data-preguntas-pie]').hasAttribute('data-pie-vacio')).toBe(true);
    });

    it('las teclas escriben en el campo del papel; al seguir, el teclado se va y el botón vuelve al pie', () => {
      const form = conLetras();
      for (const l of ['j', 'u', 'a', 'n']) zona(form).querySelector(`[data-capa="letras"] [data-l="${l}"]`).click();
      expect(form.querySelector('#n').value).toBe('Juan');
      seguir(form);
      expect(titulo(form)).toBe('¿Quién es para ti?');
      expect(zona(form).hasAttribute('data-pregunta-on')).toBe(false);
      expect(form.classList.contains('form-papel--letras')).toBe(false);
      expect(form.querySelector('[data-preguntas-seguir]').parentElement.matches('[data-preguntas-pie]')).toBe(true);
    });

    it('sin `data-letras`, el nombre sigue como antes: sin teclado de letras y la pregunta en su renglón', () => {
      const form = abrir();
      expect(form.querySelector('[data-kl-zona]')).toBeNull();
      expect(form.querySelector('.preguntas__cab').hidden).toBe(true);
    });
  });

  describe('GUI.5b (ADR 219 D7): las letras de una parte de la pregunta ("No está aquí")', () => {
    const conParte = () => {
      document.body.innerHTML = FORM()
        .replace('data-pregunta-id="nombre" data-papel-escribe', 'data-pregunta-id="nombre" data-letras')
        .replace('<input id="n" name="descripcion" type="text" value="" required />',
          '<label class="chip-cat"><input type="radio" name="marcaId" value="" /><span>No está aquí</span></label><div id="parte" data-letras-parte hidden><input id="n" name="descripcion" type="text" value="" required /></div>');
      const overlay = document.getElementById('hoja');
      prepararHojaTelefono(overlay);
      overlay.dataset.open = '';
      return overlay.querySelector('form');
    };

    it('con la parte escondida no hay letras; al aparecer y avisar con `preguntas:letras`, el teclado escribe en su campo', () => {
      const form = conParte();
      expect(form.querySelectorAll('[data-kl-zona]')).toHaveLength(1);
      expect(form.dataset.preguntaActual).toBe('nombre');
      expect(form.classList.contains('form-papel--letras')).toBe(false);
      const campo = form.querySelector('#n');
      form.querySelector('#parte').hidden = false;
      form.dispatchEvent(new CustomEvent('preguntas:letras'));
      expect(form.dataset.preguntaActual).toBe('nombre');
      expect(form.classList.contains('form-papel--letras')).toBe(true);
      expect(campo.hasAttribute('data-teclado-letras')).toBe(true);
      form.querySelector('[data-kl-zona] [data-capa="letras"] [data-l="a"]').click();
      expect(campo.value).toBe('A');
      form.querySelector('#parte').hidden = true;
      form.dispatchEvent(new CustomEvent('preguntas:letras'));
      expect(form.classList.contains('form-papel--letras')).toBe(false);
    });
  });

  describe('GUI.7 (ADR 219 D9): "¿Qué significa?" junto a la pregunta', () => {
    const conAyuda = (id = 'mini') => {
      document.body.innerHTML = FORM().replace('data-pregunta-id="relacion"', `data-pregunta-id="relacion" data-ayuda-tino="${id}"`);
      const overlay = document.getElementById('hoja');
      prepararHojaTelefono(overlay);
      overlay.dataset.open = '';
      return overlay.querySelector('form');
    };
    const que = (form) => form.querySelector('[data-preguntas-t] .preg__que');

    it('la pregunta con término lleva su ⓘ, que nombra su mini-hoja; las demás no', () => {
      const form = conAyuda();
      expect(que(form)).toBeNull();
      form.querySelector('#n').value = 'Juan';
      seguir(form);
      expect(titulo(form).trim()).toBe('¿Quién es para ti?');
      expect(que(form).dataset.miniAyuda).toBe('mini');
      expect(que(form).getAttribute('aria-label')).toBe('¿Qué significa?');
      expect(que(form).type).toBe('button');
    });

    it('sin su mini-hoja en el formulario, no hay ⓘ', () => {
      const form = conAyuda('no-existe');
      form.querySelector('#n').value = 'Juan';
      seguir(form);
      expect(titulo(form).trim()).toBe('¿Quién es para ti?');
      expect(que(form)).toBeNull();
    });
  });
});

describe('GUI.7 (ADR 219 D9): la mini-hoja de Tino', () => {
  it('Tino asomado, el texto tal cual (escapado) y "Entendido"', () => {
    document.body.innerHTML = htmlAyudaTino({ id: 'x-ayuda', titulo: 'El 4x1000', texto: 'Es <b>$4</b> por cada $1.000' });
    const hoja = document.getElementById('x-ayuda');
    expect(hoja).not.toBeNull();
    expect(hoja.querySelector('.mini-hoja__panel > .tino-asomado[data-pose="asomado"]')).not.toBeNull();
    expect(hoja.querySelector('.ayuda-tino__txt').textContent).toBe('Es <b>$4</b> por cada $1.000');
    expect(hoja.querySelector('.mini-hoja__pie [data-mini-cerrar]').textContent).toBe('Entendido');
  });
});

describe('GAS.20a (ADR 209): el papel crece con lo que respondes', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = (inicio = '') => `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Deuda con una persona</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nueva deuda" data-papel data-papel-vacio="Tu deuda" data-preguntas-inicio="${inicio}">
          <div class="papel" data-papel-hoja hidden>
            <div class="papel__hoja">
              <div class="sello" id="sello">Finko</div>
              <div class="papel__corte" id="c1"></div>
              <div class="papel__quien" id="quien">
                <span id="teja" data-papel-tira-teja></span>
                <button type="button" class="papel__l" id="l-nombre" data-preguntas-ir="nombre" data-papel-de="nombre" data-papel-cede="nombre" data-papel-falta="a quién le debes" data-papel-tira-t><span class="papel__v">Juan</span></button>
                <div data-papel-ranura="nombre"></div>
                <button type="button" class="papel__l" id="l-rel" data-preguntas-ir="relacion" data-papel-de="relacion" data-papel-falta="quién es para ti">Quién es</button>
              </div>
              <div class="papel__corte" id="c2"></div>
              <button type="button" class="papel__l" id="l-saldo" data-preguntas-ir="saldo" data-papel-de="saldo" data-papel-falta="cuánto le debes" data-papel-cifra><span class="papel__monto">$500.000</span></button>
              <div class="papel__corte" id="c3"></div>
              <button type="button" class="papel__l" id="l-pago" data-preguntas-ir="como" data-papel-de="como" data-papel-falta="cómo le pagas">Cómo</button>
              <div data-papel-extra></div>
            </div>
          </div>
          <div data-pregunta="¿A quién le debes?" data-pregunta-id="nombre" data-papel-escribe data-resumen="">
            <input id="n" name="descripcion" type="text" value="${inicio ? 'Juan' : ''}" required />
          </div>
          <div data-pregunta="¿Quién es para ti?" data-pregunta-id="relacion" data-resumen="">
            <label class="chip-cat"><input type="radio" name="categoria" value="Amigo" required${inicio === 'resumen' ? ' checked' : ''} /><span class="chip-cat__label">Amigo</span></label>
          </div>
          <div class="monto-hero" data-pregunta="¿Cuánto le debes?" data-pregunta-id="saldo" data-resumen="">
            <input id="s" name="saldoTotal" data-miles value="${inicio === 'resumen' ? '500.000' : ''}" required />
          </div>
          <div data-pregunta="¿Cómo le vas a pagar?" data-pregunta-id="como" data-resumen="">
            <label class="chip-cat"><input type="radio" name="formaPago" value="cuando" required${inicio === 'resumen' ? ' checked' : ''} /><span class="chip-cat__label">Cuando pueda</span></label>
          </div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar deuda</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = (inicio = '') => {
    document.body.innerHTML = FORM(inicio);
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const ve = (form, id) => !form.querySelector(`#${id}`).hidden;
  const falta = (form) => {
    const l = form.querySelector('[data-papel-falta-linea]');
    return l.hidden ? '' : l.textContent.trim();
  };
  const desborda = (form) => {
    const zona = form.querySelector('.papel-zona');
    Object.defineProperty(zona, 'scrollHeight', { configurable: true, get: () => 600 });
    Object.defineProperty(zona, 'clientHeight', { configurable: true, get: () => 120 });
    window.dispatchEvent(new Event('resize'));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
  });

  it('dice lo que falta en una línea', () => {
    expect(faltaEnPalabras([])).toBe('');
    expect(faltaEnPalabras(['la categoría'])).toBe('Falta la categoría');
    expect(faltaEnPalabras(['qué es', 'cuándo se paga'])).toBe('Falta qué es y cuándo se paga');
    expect(faltaEnPalabras(['a', 'b', 'a', '', 'c'])).toBe('Falta a, b y c');
    expect(faltaEnPalabras(['cuánto debes', 'la cuota y su día'])).toBe('Falta cuánto debes, la cuota y su día');
  });

  it('solo se ve lo respondido y el renglón de ahora; lo demás va en la línea "Falta"', () => {
    const form = abrir();
    // El nombre se escribe en el papel: su renglón cede y su parte se ve.
    expect(ve(form, 'quien')).toBe(true);
    expect(ve(form, 'l-rel')).toBe(false);
    expect(ve(form, 'l-saldo')).toBe(false);
    expect(ve(form, 'l-pago')).toBe(false);
    expect(falta(form)).toBe('Falta quién es para ti, cuánto le debes y cómo le pagas');
    // El sello y quién, con el primer corte entre los dos; los demás no.
    expect([ve(form, 'c1'), ve(form, 'c2'), ve(form, 'c3')]).toEqual([true, false, false]);
    form.querySelector('#n').value = 'Juan';
    form.querySelector('[data-preguntas-seguir]').click();
    expect(form.dataset.preguntaActual).toBe('relacion');
    expect(ve(form, 'l-nombre')).toBe(true);
    expect(ve(form, 'l-rel')).toBe(true);
    expect(falta(form)).toBe('Falta cuánto le debes y cómo le pagas');
    expect([ve(form, 'c1'), ve(form, 'c2'), ve(form, 'c3')]).toEqual([true, false, false]);
  });

  it('con todo respondido, todos los renglones y sus cortes; sin la línea "Falta"', () => {
    const form = abrir('resumen');
    for (const id of ['l-nombre', 'l-rel', 'l-saldo', 'l-pago', 'c1', 'c2', 'c3']) expect(ve(form, id)).toBe(true);
    expect(falta(form)).toBe('');
  });

  it('si el papel no cabe, se recoge en la tira; abierta, abajo queda "Sigues en"', () => {
    const form = abrir('relacion');
    desborda(form);
    expect(form.classList.contains('form-papel--tira')).toBe(true);
    const tira = form.querySelector('[data-papel-tira]');
    // Sin cifra todavía: lo primero respondido, y lo de ahora con lo que falta (dos).
    expect(tira.querySelector('[data-tira-t]').textContent).toBe('Juan');
    expect(tira.querySelector('[data-tira-s]').textContent).toBe('Falta quién es para ti y cuánto le debes');
    expect(tira.getAttribute('aria-label')).toBe('Juan. Falta quién es para ti y cuánto le debes. Ver el papel completo');
    expect(tira.querySelector('[data-tira-teja]').classList.contains('papel-tira__teja--vacia')).toBe(true);
    tira.click();
    expect(form.classList.contains('form-papel--abierta')).toBe(true);
    expect(form.classList.contains('form-papel--tira')).toBe(false);
    expect(tira.getAttribute('aria-expanded')).toBe('true');
    const sigues = form.querySelector('[data-papel-sigues]');
    expect(sigues.querySelector('[data-sigues-t]').textContent).toBe('¿Quién es para ti?');
    expect(sigues.querySelector('[data-sigues-b]').textContent.trim()).toBe('Elegir');
    sigues.querySelector('[data-sigues-b]').click();
    expect(form.classList.contains('form-papel--abierta')).toBe(false);
    expect(form.classList.contains('form-papel--tira')).toBe(true);
    // Con la cifra respondida, la tira la dice.
    form.querySelector('#s').value = '500.000';
    form.querySelector('#s').dispatchEvent(new Event('input', { bubbles: true }));
    const t = tira.querySelector('[data-tira-t]');
    expect(t.textContent).toBe('$500.000');
    expect(t.classList.contains('papel-tira__t--cifra')).toBe(true);
  });

  it('en el resumen no hay tira: se desliza el papel', () => {
    const form = abrir('resumen');
    desborda(form);
    expect(form.classList.contains('form-papel--tira')).toBe(false);
  });
});

describe('GAS.20c (ADR 209 D5 y D9): las fichas y lo que ya viene puesto', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Abonar a una deuda</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Abonar" data-papel data-resumen-opcionales="Nota">
          <div class="papel" data-papel-hoja hidden>
            <div class="papel__hoja">
              <button type="button" class="papel__l" id="l-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-cifra><span class="papel__monto">$410.000</span></button>
              <button type="button" class="papel__l" id="l-cuenta" data-preguntas-ir="cuenta" data-papel-de="cuenta" data-papel-resumen>Nequi</button>
              <div data-papel-extra></div>
            </div>
          </div>
          <div data-pregunta="¿Cuánto abonas?" data-pregunta-id="monto" data-atajos='[{"t":"La cuota","v":410000},{"t":"Toda la deuda","v":6200000},{"t":"Nada","v":0}]'>
            <input id="m" name="monto" data-miles value="410.000" required />
          </div>
          <div data-pregunta="¿De qué cuenta sale?" data-pregunta-id="cuenta">
            <label class="chip-cat"><input type="radio" name="cuentaId" value="c1" required checked /><span class="chip-cat__label">Nequi</span></label>
          </div>
          <div class="form-group" data-opcional="Nota"><input id="nota" name="nota" type="text" /></div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Abonar</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = () => {
    document.body.innerHTML = FORM;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
  });

  it('las fichas van sobre el teclado; tocar una escribe su cifra y no sigue', () => {
    const form = abrir();
    expect(form.dataset.preguntaActual).toBe('monto');
    const fichas = [...form.querySelectorAll('[data-pregunta-on] .papel-fichas .atajo-monto')];
    // La de cero no va.
    expect(fichas.map(b => [...b.children].map(c => c.textContent).join(' '))).toEqual(['La cuota $410.000', 'Toda la deuda $6.200.000']);
    fichas[1].click();
    expect(form.querySelector('#m').value).toBe('6.200.000');
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
    expect(form.dataset.preguntaActual).toBe('monto');
  });

  it('lo que ya viene puesto va al final, como lo opcional', () => {
    const form = abrir();
    expect(form.querySelector('#l-cuenta').hidden).toBe(true);
    expect(form.querySelector('[data-papel-extra]').innerHTML).toBe('');
    form.querySelector('[data-preguntas-seguir]').click();
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.querySelector('#l-cuenta').hidden).toBe(false);
    expect([...form.querySelectorAll('.papel__mas-t')].map(t => t.firstChild.textContent)).toEqual(['Nota']);
  });
});

describe('AHO.4a (ADR 216): la tarjeta viva en el motor del papel', () => {
  const matchMediaReal = window.matchMedia;
  const FORM = `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Aportar a una meta</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Aportar a una meta" data-papel data-papel-viva="metas">
          <div class="tviva" data-papel-hoja hidden>
            <div class="papel__hoja tviva__tarjeta">
              <span data-papel-tira-teja><svg viewBox="0 0 24 24"><defs><clipPath id="tv-x-c"><path d="M0 0h24v24H0z"/></clipPath><pattern id="tv-x-p" width="2" height="2"><rect width="1" height="2"/></pattern></defs><g clip-path="url(#tv-x-c)"><rect width="24" height="24" fill="url(#tv-x-p)"/></g><use href="#i-metas"/></svg></span>
              <p data-papel-tira-k>Aportas</p>
              <button type="button" class="papel__l" data-preguntas-ir="monto" data-papel-de="monto" data-papel-cifra><span class="papel__monto">$100.000</span></button>
            </div>
          </div>
          <div data-pregunta="¿Cuánto aportas?" data-pregunta-id="monto" data-resumen="" data-seguir-guarda="Aportar $100.000">
            <input id="m" name="monto" data-miles value="100.000" required />
          </div>
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Aportar</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = () => {
    document.body.innerHTML = FORM;
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const boton = (form) => form.querySelector('[data-preguntas-seguir]');

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
  });

  it('el botón dice lo que guarda y se rotula de nuevo con cada cambio', () => {
    const form = abrir();
    expect(boton(form).textContent).toBe('Aportar $100.000');
    const bloque = form.querySelector('[data-pregunta-id="monto"]');
    bloque.dataset.seguirGuarda = 'Elegir otra cuenta';
    bloque.dataset.seguirIcono = 'i-cuentas';
    form.querySelector('#m').dispatchEvent(new Event('input', { bubbles: true }));
    expect(boton(form).textContent).toBe('Elegir otra cuenta');
    expect(boton(form).querySelector('use').getAttribute('href')).toBe('#i-cuentas');
    bloque.dataset.seguirGuarda = 'Aportar';
    delete bloque.dataset.seguirIcono;
    bloque.toggleAttribute('data-seguir-apagado', true);
    form.querySelector('#m').dispatchEvent(new Event('input', { bubbles: true }));
    expect(boton(form).classList.contains('preguntas__seguir--apagado')).toBe(true);
    expect(boton(form).querySelector('use').getAttribute('href')).toBe('#i-check-circle');
  });

  it('"preguntas:seguir" cancelado deja al dominio hacer otra cosa: no guarda', () => {
    const form = abrir();
    let enviado = 0;
    form.requestSubmit = () => { enviado++; };
    form.addEventListener('preguntas:seguir', (e) => e.preventDefault(), { once: true });
    boton(form).click();
    expect(enviado).toBe(0);
    expect(form.dataset.preguntaActual).toBe('monto');
    boton(form).click();
    expect(enviado).toBe(1);
  });

  it('la tira lleva arriba lo que dice la tarjeta y la figura con su recorte', () => {
    const form = abrir();
    const tira = form.querySelector('[data-papel-tira]');
    expect(tira.querySelector('[data-tira-s]').textContent).toBe('Aportas');
    expect(tira.querySelector('[data-tira-t]').textContent).toBe('$100.000');
    expect(tira.getAttribute('aria-label')).toBe('Aportas $100.000. Ver la tarjeta completa');
    const teja = tira.querySelector('[data-tira-teja]');
    expect(teja.querySelector('clipPath').id).toBe('tv-x-c-tira');
    expect(teja.querySelector('g').getAttribute('clip-path')).toBe('url(#tv-x-c-tira)');
    expect(teja.querySelector('g rect').getAttribute('fill')).toBe('url(#tv-x-p-tira)');
    // Lo que no es de la figura (el sprite) no cambia.
    expect(teja.querySelector('use').getAttribute('href')).toBe('#i-metas');
    expect(form.querySelectorAll('#tv-x-c')).toHaveLength(1);
  });
});

describe('GUA.1 (ADR 217 D2): un opcional en varias pantallas, "¿Dónde lo guardas?"', () => {
  const matchMediaReal = window.matchMedia;
  const cuentas = [
    { id: 'c2', nombre: 'Nequi', banco: 'Nequi', activa: true },
    { id: 'c3', nombre: 'Mi Nu', banco: 'Nubank', activa: true },
  ];
  const FORM = () => `
    <div class="modal-overlay" id="hoja"><div class="modal">
      <header class="modal__header"><h2 class="modal__title">Nueva meta</h2></header>
      <div class="modal__body">
        <form id="f" novalidate data-preguntas="Nueva meta" data-papel data-preguntas-inicio="resumen" data-resumen-opcionales="Dónde lo guardas">
          <div class="papel" data-papel-hoja hidden>
            <button type="button" class="papel__l" data-preguntas-ir="nombre" data-papel-de="nombre">Nombre</button>
            <div data-papel-extra></div>
          </div>
          <div data-pregunta="¿Cómo se llama tu meta?" data-pregunta-id="nombre" data-resumen="">
            <input id="n" name="nombre" type="text" value="Viaje" required />
          </div>
          ${htmlCampoGuardadoEn({ cuentas, prefijo: 'meta', papel: true })}
          <div class="modal__footer modal__footer--principal"><button type="submit" class="btn btn-primary">Guardar</button></div>
        </form>
      </div>
    </div></div>`;
  const abrir = () => {
    document.body.innerHTML = FORM();
    const overlay = document.getElementById('hoja');
    prepararHojaTelefono(overlay);
    overlay.dataset.open = '';
    return overlay.querySelector('form');
  };
  const titulo = (form) => form.querySelector('[data-preguntas-t]').textContent;
  const ayuda = (form) => form.querySelector('[data-preguntas-s]').textContent;
  const elegir = (form, name, value) => {
    const r = [...form.querySelectorAll(`input[name="${name}"]`)].find(x => x.value === value);
    r.checked = true;
    r.dispatchEvent(new Event('change', { bubbles: true }));
    r.dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 1 }));
    vi.advanceTimersByTime(PAUSA_ELEGIR_MS + 10);
  };
  const agrega = (form) => [...form.querySelectorAll('[data-papel-extra] .papel__mas')].map(b => b.textContent.replace(/\s+/g, ' ').trim());

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    S.config.tecladoTelefono = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
  });

  it('una pregunta por pantalla: la cuenta, saldo o separado, el espacio y el nombre; el papel dice el tipo', () => {
    const form = abrir();
    // Solo "Dónde lo guardas" se ofrece: sus pasos no tienen ficha propia.
    expect(agrega(form)).toEqual(['Dónde lo guardasLa cuenta y si está separado']);
    form.querySelector('[data-papel-extra] [data-preguntas-ir="guardado"]').click();
    expect(titulo(form)).toBe('¿En qué cuenta lo guardas?');
    elegir(form, 'guardadoCuentaId', 'c2');
    expect(form.dataset.preguntaActual).toBe('guardadoLugar');
    expect(titulo(form)).toBe('¿Dónde tienes ese dinero?');
    expect(ayuda(form)).toBe('Piensa en cómo lo ves en tu app de Nequi.');
    elegir(form, 'guardadoLugar', 'separado');
    expect(titulo(form)).toBe('¿En qué espacio de Nequi?');
    elegir(form, 'guardadoEspacio', 'nequi-bolsillo');
    expect(titulo(form)).toBe('¿Qué nombre le pusiste a tu Bolsillo?');
    const saltar = form.querySelector('[data-preguntas-saltar]');
    expect(saltar.hidden).toBe(false);
    expect(saltar.textContent).toBe('Omitir');
    const campo = form.querySelector('input[name="guardadoBolsillo"]');
    campo.value = 'Viaje a Cartagena';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    form.querySelector('[data-preguntas-seguir]').click();
    expect(form.dataset.preguntaActual).toBe('resumen');
    const fila = form.querySelector('[data-papel-extra] .papel__fila');
    expect(fila.querySelector('.papel__k-chico').textContent).toBe('Guardado en');
    expect(fila.querySelector('.papel__v-fila').textContent).toBe('Nequi · Bolsillo');
    expect([...fila.querySelectorAll('.papel__sub')].map(s => s.textContent)).toEqual(['«Viaje a Cartagena»', 'En tu app lo verás aparte, en tu Bolsillo.']);
    expect(fila.querySelector('.papel__sub--nota')).not.toBeNull();
    expect(fila.getAttribute('aria-label')).toBe('Guardado en: Nequi · Bolsillo. «Viaje a Cartagena». En tu app lo verás aparte, en tu Bolsillo. Cambiar');
    expect(agrega(form)).toEqual([]);
  });

  it('Nu va de separado al nombre; "Omitir" deja el nombre vacío y vuelve al papel', () => {
    const form = abrir();
    form.querySelector('[data-papel-extra] [data-preguntas-ir="guardado"]').click();
    elegir(form, 'guardadoCuentaId', 'c3');
    elegir(form, 'guardadoLugar', 'separado');
    expect(titulo(form)).toBe('¿Qué nombre le pusiste a tu Cajita?');
    const campo = form.querySelector('input[name="guardadoBolsillo"]');
    campo.value = 'Algo';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    form.querySelector('[data-preguntas-saltar]').click();
    expect(campo.value).toBe('');
    expect(form.dataset.preguntaActual).toBe('resumen');
    const fila = form.querySelector('[data-papel-extra] .papel__fila');
    expect(fila.querySelector('.papel__v-fila').textContent).toBe('Mi Nu · Cajita');
    expect([...fila.querySelectorAll('.papel__sub')].map(s => s.textContent)).toEqual(['En tu app lo verás aparte, en tu Cajita.']);
  });

  it('"En mi saldo disponible" termina ahí; "Quitar dónde lo guardas" lo borra y vuelve a ofrecerlo', () => {
    const form = abrir();
    form.querySelector('[data-papel-extra] [data-preguntas-ir="guardado"]').click();
    elegir(form, 'guardadoCuentaId', 'c2');
    elegir(form, 'guardadoLugar', 'disponible');
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.querySelector('[data-papel-extra] .papel__sub').textContent).toBe('En el saldo disponible');
    form.querySelector('[data-papel-extra] .papel__fila').click();
    expect(titulo(form)).toBe('¿En qué cuenta lo guardas?');
    form.querySelector('[data-guardado-quitar]').click();
    expect(form.dataset.preguntaActual).toBe('resumen');
    expect(form.querySelector('input[name="guardadoCuentaId"]:checked')).toBeNull();
    expect(agrega(form)).toEqual(['Dónde lo guardasLa cuenta y si está separado']);
  });

  it('Atrás desde un paso vuelve al paso de antes, no al papel', () => {
    const form = abrir();
    form.querySelector('[data-papel-extra] [data-preguntas-ir="guardado"]').click();
    elegir(form, 'guardadoCuentaId', 'c2');
    elegir(form, 'guardadoLugar', 'separado');
    expect(form.dataset.preguntaActual).toBe('guardadoEspacio');
    form.closest('.modal').querySelector('[data-preguntas-atras]').click();
    expect(form.dataset.preguntaActual).toBe('guardadoLugar');
  });
});
