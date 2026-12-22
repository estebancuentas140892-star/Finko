import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderPanelConfig, renderModalFiscal, miles, desdeMiles, textoUltimoRespaldo, alternarFila, htmlResumenBorrado } from '../../modules/dominio/config/view.js';
import { resumenParaBorrar, PALABRA_BORRAR_TODO } from '../../modules/dominio/config/borrado.js';
import { S, createInitialState } from '../../modules/core/state.js';
import { DOCUMENTOS_LEGALES, documentoLegalPorId } from '../../modules/dominio/config/legal.js';
import { confirmar } from '../../modules/ui/confirm.js';

// ── PERFIL (CFG.1; la situación laboral salió en el ADR 263) ────────────────────────────

describe('renderPanelConfig() - perfil con situación laboral (CFG.1)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  const html = () => document.getElementById('panel-config').innerHTML;

  it('el encabezado del perfil ya no muestra el SMMLV muerto', () => {
    renderPanelConfig();
    expect(html()).not.toContain('SMMLV configurado');
    expect(html()).not.toContain('id="config-smmlv"');
  });

  it('Ajustes ya no pregunta cómo recibes tus ingresos (ADR 263)', () => {
    S.perfil.situacionLaboral = 'independiente';
    renderPanelConfig();
    expect(document.getElementById('config-situacion')).toBeNull();
    expect(document.querySelector('#form-perfil input[name="situacionLaboral"]')).toBeNull();
    expect(html()).not.toContain('¿Cómo recibes tus ingresos?');
  });

  // B3: el `<dl class="config-info">` del perfil repetía los mismos dos datos
  // que el formulario de abajo ya muestra rellenados. Las `.config-info`
  // que queda en el panel es la de "Valores al día" (IND.1), dentro de
  // "Acerca de" (ADR 250).
  it('el perfil ya no repite nombre y situación en un resumen aparte', () => {
    S.perfil.nombre = 'Esteban';
    renderPanelConfig();

    const perfil = document.querySelector('section[aria-labelledby="config-perfil-title"]');
    expect(perfil.querySelector('.config-info')).toBeNull();
    const infos = [...document.querySelectorAll('#panel-config .config-info')];
    expect(infos.map(dl => dl.closest('section').getAttribute('aria-labelledby'))).toEqual(['config-tasas-title']);
    expect(document.querySelector('label[for="config-nombre"]').textContent.trim()).toBe('Tu nombre');
  });
});

// ── VALORES AL DÍA: inflación y usura (IND.2, ADR 225) ────────

describe('renderPanelConfig() - inflación y usura en Valores al día (IND.2)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });
  afterEach(() => { vi.useRealTimers(); });

  const valores = () => document.querySelector('section[aria-labelledby="config-tasas-title"] .config-info').textContent.replace(/\s+/g, ' ');

  it('sin dato de la fuente: ni inflación ni usura, nada escrito a mano', () => {
    renderPanelConfig();
    expect(valores()).not.toContain('Inflación');
    expect(valores()).not.toContain('usura');
  });

  it('con la cifra oficial vigente: la inflación del mes y la usura con su vigencia', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17, 10, 0), toFake: ['Date'] });
    S.config.indicadores = {
      inflacion: { valor: 0.0531, periodo: '2026-11', fuente: 'DANE', consultada: '2026-12-17T12:00:00Z' },
      usura: { valor: 0.2502, desde: '2026-12-01', hasta: '2026-12-31', fuente: 'SFC', consultada: '2026-12-01T12:00:00Z' },
    };
    renderPanelConfig();
    expect(valores()).toContain('Inflación anual 5,31 % IPC a noviembre de 2026, DANE');
    expect(valores()).toContain('Tasa de usura 25,02 % E.A. Vigente en diciembre de 2026, Superintendencia Financiera');
  });

  it('el dólar dice que es el valor oficial y en diciembre se ve el salario del año siguiente', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 21, 10, 0), toFake: ['Date'] });
    S.config.cotizaciones = { tasas: { USD: { tasa: 3445.69, fecha: '2026-12-19', hasta: '2026-12-21', consultada: '2026-12-21T12:00:00Z', fuente: 'BANREP' } } };
    renderPanelConfig();
    expect(valores()).toContain('Dólar hoy (TRM oficial)');
    expect(valores()).toContain('Google y las casas de cambio muestran el del mercado, que cambia a cada rato');
    expect(valores()).toContain('Desde el 1 de enero de 2027 será $1.927.746');
  });

  it('una usura vencida no se muestra', () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 3, 10, 0), toFake: ['Date'] });
    S.config.indicadores = { usura: { valor: 0.2502, desde: '2026-12-01', hasta: '2026-12-31', fuente: 'SFC' } };
    renderPanelConfig();
    expect(valores()).not.toContain('usura');
  });
});

// ── ESTRUCTURA DEL PANEL (B1, B2, B13) ───────────────────────────

describe('renderPanelConfig() - grupos, jerarquía de botón y sprite (B1, B2, B13)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
    renderPanelConfig();
  });

  it('agrupa el panel en los mismos cuatro grupos del teléfono (ADR 250)', () => {
    const rotulos = [...document.querySelectorAll('.config-grupo__label')].map(e => e.textContent.trim());
    expect(rotulos).toEqual(['Tú y tu familia', 'Tus datos', 'La app', 'Información']);
  });

  it('sin Apariencia, letra ni atajos; centavos va con el nivel (ADR 265)', () => {
    expect(document.getElementById('toggle-tema')).toBeNull();
    expect(document.getElementById('config-letra-title')).toBeNull();
    expect(document.getElementById('toggle-atajos')).toBeNull();
    const perfil = document.querySelector('section[aria-labelledby="config-perfil-title"]');
    expect(perfil.querySelector('#config-nivel-title').tagName).toBe('H3');
    expect(perfil.querySelector('#toggle-centavos')).not.toBeNull();
  });

  it('deja un solo botón primario en reposo: el de guardar perfil', () => {
    // Los dos formularios de impuestos ya no viven montados en el panel
    // (CFG.2c: pasaron al asistente); los de instalar y activar recordatorios
    // pasaron a secundario (R11).
    // "Compartir" es el único botón de su bloque (ADR 265) y no cuenta.
    const primarios = [...document.querySelectorAll('#panel-config .btn-primary')]
      .filter(b => !b.closest('details') && b.dataset.action !== 'compartir-finko');
    expect(primarios).toHaveLength(1);
    expect(primarios[0].textContent.trim()).toBe('Guardar perfil');
    expect(document.querySelector('[data-action="install-pwa"]').className)
      .toContain('btn-secondary');
  });

  // CFG.2c/ADR 050 D1: lo fiscal ya no vive montado en Ajustes, ni plegado.
  it('lo fiscal ya no se renderiza en el panel: solo queda el botón del asistente', () => {
    const fiscal = document.querySelector('section[aria-labelledby="config-fiscal-title"]');
    expect(fiscal.querySelector('details')).toBeNull();
    expect(document.getElementById('form-perfil-fiscal')).toBeNull();
    expect(document.getElementById('form-datos-fiscales')).toBeNull();

    const boton = fiscal.querySelector('[data-action="abrir-perfil-fiscal"]');
    expect(boton).not.toBeNull();
    expect(boton.textContent.trim()).toBe('Completar perfil fiscal');
    expect(boton.className).toContain('btn-secondary');
  });

  it('ningún título de tarjeta lleva emoji: la sección usa el sprite como el resto de la app', () => {
    const titulos = [...document.querySelectorAll('#panel-config .config-section__title')];
    expect(titulos.length).toBeGreaterThan(0);
    for (const t of titulos) {
      expect(t.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

// ── TUS DATOS: importador accesible y ámbito de cada par (B5, B6) ─

describe('renderPanelConfig() - gestión de datos (B5, B6)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
    renderPanelConfig();
  });

  it('el importador es un botón de verdad y el input file va con hidden, no sr-only', () => {
    const boton = document.querySelector('[data-action="importar-datos"]');
    expect(boton.tagName).toBe('BUTTON');

    const input = document.getElementById('config-importar-json');
    expect(input.hasAttribute('hidden')).toBe(true);
    expect(input.getAttribute('aria-hidden')).toBeNull();
    expect(input.classList.contains('sr-only')).toBe(false);
  });

  it('guardar va primero; restaurar en "Más opciones", sin CSV ni informe, y borrar aparte (ADR 136 D3, ADR 265)', () => {
    const datos = document.querySelector('section[aria-labelledby="config-datos-title"]');
    expect(datos.querySelector('.respaldo-guardar').dataset.action).toBe('exportar-datos');
    expect(datos.querySelector('.respaldo-guardar').textContent.trim()).toBe('Guardar respaldo ahora');
    const filas = [...datos.querySelectorAll('.respaldo-mas .respaldo-fila')];
    expect(filas.map(f => f.dataset.action)).toEqual(['importar-datos']);
    expect(filas.map(f => f.querySelector('.respaldo-fila__sub').textContent))
      // En escritorio (el ancho de este entorno) se dice "dispositivo".
      .toEqual(['Reemplaza lo de este dispositivo']);
    expect(document.querySelector('#panel-config [data-action="exportar-gastos-csv"], #panel-config [data-action="abrir-import"], #panel-config [data-action="informe-abrir"]')).toBeNull();
    expect(datos.querySelector('.config-danger [data-action="resetear-app"]')).not.toBeNull();
  });
});

// ── BORRADO AUTOMÁTICO DEL NAVEGADOR (CFG.4a, ADR 043 D2.1) ──────

describe('renderPanelConfig() - bloque de borrado automático (CFG.4a)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
    renderPanelConfig();
  });

  it('el bloque vive dentro de "Tus datos", no en una sección propia', () => {
    const datos = document.querySelector('section[aria-labelledby="config-datos-title"]');
    expect(datos.querySelector('#config-persistencia')).not.toBeNull();
  });

  it('nace oculto y sin texto: el estado real es asíncrono y lo pinta index.js', () => {
    const bloque = document.getElementById('config-persistencia');
    expect(bloque.hasAttribute('hidden')).toBe(true);
    expect(document.getElementById('config-persistencia-estado').textContent.trim()).toBe('');
  });

  it('el botón nace oculto: solo se muestra cuando hay algo que pedir', () => {
    const boton = document.getElementById('config-persistencia-btn');
    expect(boton.hasAttribute('hidden')).toBe(true);
    expect(boton.dataset.action).toBe('proteger-datos');
  });

  it('vive en "Más opciones", con las otras salidas de los datos (ADR 136 D3)', () => {
    expect(document.querySelector('.respaldo-mas #config-persistencia')).not.toBeNull();
  });
});

// ── SELLO DEL ÚLTIMO RESPALDO (CFG.4b, ADR 043 D2.2) ─────────────

describe('textoUltimoRespaldo()', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 15)); // 2026-08-15
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('nunca respaldó', () => {
    expect(textoUltimoRespaldo(null)).toBe('Nunca has guardado un respaldo.');
  });

  it('respaldó hoy mismo', () => {
    expect(textoUltimoRespaldo('2026-08-15')).toBe('Guardaste tu último respaldo hoy.');
  });

  it('respaldó ayer', () => {
    expect(textoUltimoRespaldo('2026-08-14')).toBe('Guardaste tu último respaldo ayer.');
  });

  it('respaldó hace varios días', () => {
    expect(textoUltimoRespaldo('2026-08-01')).toBe('Guardaste tu último respaldo hace 14 días.');
  });
});

describe('renderPanelConfig() - sello del último respaldo (CFG.4b)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  it('sin respaldo previo, muestra el aviso de "nunca"', () => {
    renderPanelConfig();
    const sello = document.getElementById('config-ultimo-respaldo');
    expect(sello).not.toBeNull();
    expect(sello.textContent).toBe('Nunca has guardado un respaldo');
    // ADR 136 D3: sin respaldo, el estado lleva el aviso.
    expect(sello.closest('.respaldo-estado').classList.contains('respaldo-estado--aviso')).toBe(true);
  });

  it('con un sello guardado, lo muestra en la misma sección de "Tus datos"', () => {
    S.config.ultimoRespaldoISO = '2026-01-01';
    renderPanelConfig();
    const datos = document.querySelector('section[aria-labelledby="config-datos-title"]');
    const sello = datos.querySelector('#config-ultimo-respaldo');
    expect(sello).not.toBeNull();
    expect(sello.textContent).toContain('Guardaste tu último respaldo hace');
  });

  it('el sello vive en la tarjeta del estado del respaldo, con para qué sirve', () => {
    renderPanelConfig();
    const estado = document.getElementById('config-ultimo-respaldo').closest('.respaldo-estado');
    expect(estado.querySelector('.respaldo-estado__desc').textContent).toBe('Es un archivo con todo lo tuyo. Guárdalo en tu correo o en tu nube personal.');
  });
});

// ── RESPALDO CIFRADO (CFG.4c, ADR 043 D2.3) ──────────────────────

describe('renderPanelConfig() - interruptor de respaldo cifrado (CFG.4c)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  const datos = () => document.querySelector('section[aria-labelledby="config-datos-title"]');

  it('nace apagado y dentro de "Tus datos"', () => {
    renderPanelConfig();
    const input = document.getElementById('toggle-respaldo-cifrado');
    expect(input).not.toBeNull();
    expect(input.checked).toBe(false);
    expect(datos().contains(input)).toBe(true);
    expect(input.dataset.action).toBe('toggle-respaldo-cifrado');
  });

  it('con la preferencia activa nace marcado', () => {
    S.config.respaldoCifrado = true;
    renderPanelConfig();
    expect(document.getElementById('toggle-respaldo-cifrado').checked).toBe(true);
  });

  it('apagado advierte que el archivo va en texto plano', () => {
    renderPanelConfig();
    expect(datos().textContent).toContain('texto plano');
  });

  it('encendido advierte que la contraseña no se recupera', () => {
    S.config.respaldoCifrado = true;
    renderPanelConfig();
    expect(datos().textContent).toContain('no se puede abrir');
  });

  it('usa el switch único de la app, no un checkbox suelto', () => {
    renderPanelConfig();
    const label = document.querySelector('label[for="toggle-respaldo-cifrado"]');
    expect(label.classList.contains('config-toggle')).toBe(true);
    expect(label.querySelector('.toggle .toggle__track')).not.toBeNull();
  });

  it('va justo debajo de "Guardar respaldo ahora", fuera de "Más opciones" (ADR 136 D3)', () => {
    renderPanelConfig();
    const input = document.getElementById('toggle-respaldo-cifrado');
    expect(input.closest('details')).toBeNull();
    expect(input.closest('label').textContent.trim()).toBe('Protegerlo con contraseña');
  });
});

// ── MONTOS DE RENTA CON SEPARADOR DE MILES (B4/R16) ──────────────

describe('miles() y desdeMiles()', () => {
  it('agrupa de a tres desde la derecha', () => {
    expect(miles(72000000)).toBe('72.000.000');
    expect(miles('1234')).toBe('1.234');
    expect(miles(999)).toBe('999');
  });

  it('descarta lo que no sea dígito y los ceros a la izquierda', () => {
    expect(miles('72.000.000')).toBe('72.000.000');
    expect(miles('$72,000,000')).toBe('72.000.000');
    // ADR 120: el signo se conserva (el saldo de una cuenta puede ser negativo).
    expect(miles('-500')).toBe('-500');
    expect(miles('007')).toBe('7');
  });

  it('sin dígitos devuelve cadena vacía: los tres campos son opcionales', () => {
    expect(miles('')).toBe('');
    expect(miles(null)).toBe('');
    expect(miles('abc')).toBe('');
  });

  it('desdeMiles() es la inversa y distingue vacío de cero', () => {
    expect(desdeMiles('72.000.000')).toBe(72000000);
    expect(desdeMiles('0')).toBe(0);
    expect(desdeMiles('')).toBeNull();
    expect(desdeMiles(null)).toBeNull();
  });
});

// CFG.2c: los dos formularios fiscales viven en el asistente (modal), no en
// el panel. `renderModalFiscal()` es el HTML que `config/index.js` inyecta
// en `#modal-fiscal-body` al abrirlo.
describe('renderModalFiscal() - asistente fiscal (B4, CFG.2c)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="modal-fiscal-body"></div>';
  });

  const render = () => {
    document.getElementById('modal-fiscal-body').innerHTML = renderModalFiscal();
  };

  it('incluye el formulario de perfil fiscal y el de datos de renta', () => {
    render();
    expect(document.getElementById('form-perfil-fiscal')).not.toBeNull();
    expect(document.getElementById('form-datos-fiscales')).not.toBeNull();
  });

  it('los tres campos son texto numérico con separador, no type=number pelado', () => {
    render();
    for (const id of ['df-ingresos', 'df-tc', 'df-consig']) {
      const campo = document.getElementById(id);
      expect(campo.getAttribute('type')).toBe('text');
      expect(campo.getAttribute('inputmode')).toBe('numeric');
      expect(campo.hasAttribute('data-miles')).toBe(true);
    }
  });

  it('un valor ya guardado se muestra con puntos de miles', () => {
    const anio = new Date().getFullYear();
    S.config = { datosFiscales: { [anio]: { ingresosBrutos: 72000000 } } };
    render();
    expect(document.getElementById('df-ingresos').getAttribute('value')).toBe('72.000.000');
  });
});

// ── CENTRO LEGAL (LEG.1) ──────────────────────────────────────────

describe('renderPanelConfig() - Centro Legal (LEG.1)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
    renderPanelConfig();
  });

  it('muestra la sección con un botón por cada documento del catálogo', () => {
    const html = document.getElementById('panel-config').innerHTML;
    expect(html).toContain('Centro Legal');

    const botones = [...document.querySelectorAll('[data-action="abrir-legal"]')];
    expect(botones).toHaveLength(DOCUMENTOS_LEGALES.length);
  });

  // B9: los dos que la gente busca de verdad quedan sueltos arriba; los otros
  // ocho, a un toque dentro del desplegable.
  it('destaca Términos y Privacidad y pliega los ocho restantes', () => {
    const legal = document.querySelector('section[aria-labelledby="config-legal-title"]');
    const sueltos = [...legal.querySelectorAll('.legal-lista__link')]
      .filter(b => !b.closest('details'))
      .map(b => b.dataset.doc);
    expect(sueltos).toEqual(['terminos-y-condiciones', 'politica-de-privacidad']);

    const plegados = legal.querySelectorAll('details .legal-lista__link');
    expect(plegados).toHaveLength(DOCUMENTOS_LEGALES.length - 2);
    expect(legal.querySelector('details > summary').textContent).toContain('Más documentos (8)');
  });

  it('cada botón lleva el id correcto en data-doc y el título visible', () => {
    for (const doc of DOCUMENTOS_LEGALES) {
      const boton = document.querySelector(`[data-action="abrir-legal"][data-doc="${doc.id}"]`);
      expect(boton, `falta el botón de "${doc.id}"`).not.toBeNull();
      expect(boton.textContent).toContain(doc.titulo);
    }
  });
});

// ── Toggle de tema: único switch de la app (TX.11) ────────────────

describe('renderPanelConfig() - toggle de tema con el switch único (TX.11)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
    renderPanelConfig();
  });

  it('usa el componente .toggle de atoms.css, no un checkbox estilizado a mano', () => {
    const label = document.querySelector('.config-toggle');
    expect(label).not.toBeNull();
    expect(label.querySelector('.toggle')).not.toBeNull();
    expect(label.querySelector('.toggle__track')).not.toBeNull();
    // Ya no queda ningún resto de los otros dos switches que existían.
    expect(label.querySelector('.toggle-switch')).toBeNull();
  });

  it('el tema ya no vive en Ajustes: se cambia con su botón de arriba (ADR 265)', () => {
    expect(document.getElementById('toggle-tema')).toBeNull();
  });
});

// ── AVISOS POR SECCIÓN (CFG.3c, ADR 066 nota 2026-08-13) ─────────

describe('renderPanelConfig() - preferencias de avisos por tipo (CFG.3c)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.config.notificaciones = true;
    document.body.innerHTML = '<div id="panel-config"></div>';
    // La rama 'granted' de _renderNotificaciones() es la única que muestra el
    // fieldset nuevo; happy-dom no trae `Notification`, así que se stubea acá
    // (primer test de este archivo que necesita esa rama).
    globalThis.Notification = { permission: 'granted' };
  });

  afterEach(() => {
    delete globalThis.Notification;
  });

  it('con recordatorios activos, muestra un interruptor por cada sección', () => {
    renderPanelConfig();
    const fieldset = document.querySelector('.config-avisos-tipos');
    expect(fieldset).not.toBeNull();
    expect(fieldset.querySelectorAll('.config-toggle').length).toBe(6);
    expect(fieldset.textContent).toContain('Deudas y pagos fijos');
    expect(fieldset.textContent).toContain('Límites de gasto');
    expect(fieldset.textContent).toContain('Apartados');
    expect(fieldset.textContent).toContain('Préstamos personales');
    expect(fieldset.textContent).toContain('Día de pago');
    expect(fieldset.textContent).toContain('Respaldo de tus datos');
  });

  it('sin recordatorios activos, no se muestra ningún interruptor por sección', () => {
    S.config.notificaciones = false;
    renderPanelConfig();
    expect(document.querySelector('.config-avisos-tipos')).toBeNull();
  });

  it('una sección apagada en S nace desmarcada; las demás siguen marcadas', () => {
    S.config.avisosPorSeccion = { compromisos: false, presupuesto: true, apartados: true, personales: true, tesoreria: true };
    renderPanelConfig();
    const compromisos = document.getElementById('toggle-aviso-compromisos');
    const presupuesto = document.getElementById('toggle-aviso-presupuesto');
    expect(compromisos.checked).toBe(false);
    expect(presupuesto.checked).toBe(true);
  });

  it('sin preferencia guardada, las seis secciones nacen activas', () => {
    delete S.config.avisosPorSeccion;
    renderPanelConfig();
    const inputs = document.querySelectorAll('.config-avisos-tipos input[type="checkbox"]');
    expect(inputs.length).toBe(6);
    for (const input of inputs) expect(input.checked).toBe(true);
  });

  it('cada input trae data-action y data-seccion para el delegador', () => {
    renderPanelConfig();
    const input = document.getElementById('toggle-aviso-tesoreria');
    expect(input.dataset.action).toBe('toggle-aviso-seccion');
    expect(input.dataset.seccion).toBe('tesoreria');
  });
});

describe('documentoLegalPorId()', () => {
  it('encuentra un documento existente', () => {
    expect(documentoLegalPorId('politica-de-privacidad')?.archivo).toBe('politica-de-privacidad.md');
  });

  it('devuelve null para un id desconocido (defensivo ante un data-doc-link roto)', () => {
    expect(documentoLegalPorId('no-existe')).toBeNull();
  });
});

// ── CANDADO DE ACCESO (CFG.5a, ADR 063) ──────────────────────────

describe('renderPanelConfig() - candado de acceso (CFG.5a)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  const html = () => document.getElementById('panel-config').innerHTML;

  it('sin candado ofrece activarlo con PIN y confirmación', () => {
    renderPanelConfig();
    expect(document.getElementById('form-bloqueo-crear')).not.toBeNull();
    expect(document.getElementById('bloqueo-pin')).not.toBeNull();
    expect(document.getElementById('bloqueo-pin2')).not.toBeNull();
    expect(document.getElementById('form-bloqueo-quitar')).toBeNull();
  });

  it('dice de frente que no cifra los datos (ADR 063, ADN 11)', () => {
    renderPanelConfig();
    expect(html()).toContain('No cifra tus datos');
  });

  it('avisa que si se olvida el PIN la unica salida es borrar todo', () => {
    renderPanelConfig();
    expect(html()).toContain('borrar todo');
  });

  it('el PIN se captura como password, nunca como texto visible', () => {
    renderPanelConfig();
    expect(document.getElementById('bloqueo-pin').type).toBe('password');
    expect(document.getElementById('bloqueo-pin').getAttribute('inputmode')).toBe('numeric');
  });

  it('con candado activo muestra el estado y ofrece cambiarlo o quitarlo', () => {
    S.config.bloqueo = { hash: 'a'.repeat(64), salt: 'b'.repeat(32), creado: '2026-08-12' };
    renderPanelConfig();

    expect(document.getElementById('config-bloqueo-estado')?.textContent).toContain('Candado activo');
    expect(document.getElementById('form-bloqueo-cambiar')).not.toBeNull();
    expect(document.getElementById('form-bloqueo-quitar')).not.toBeNull();
    expect(document.getElementById('form-bloqueo-crear')).toBeNull();
  });

  it('quitar el candado exige el PIN actual', () => {
    S.config.bloqueo = { hash: 'a'.repeat(64), salt: 'b'.repeat(32), creado: '2026-08-12' };
    renderPanelConfig();

    const campo = document.querySelector('#form-bloqueo-quitar [name="pinActual"]');
    expect(campo).not.toBeNull();
    expect(campo.type).toBe('password');
  });

  it('el bloque vive en el grupo "Tú y tu familia", junto al perfil', () => {
    renderPanelConfig();
    const grupo = document.getElementById('form-bloqueo-crear').closest('.config-grupo');
    expect(grupo.querySelector('.config-grupo__label').textContent.trim()).toBe('Tú y tu familia');
  });
});

// ── ADR 112 (CFG.6): Ajustes como índice en el teléfono ─────────
// happy-dom mide 1024px: los demás tests ven el panel de escritorio. Acá se
// finge el ancho del teléfono con `matchMedia`.

describe('renderPanelConfig() - índice de filas bajo 1024px (ADR 112)', () => {
  let original;
  const anchoTelefono = (telefono) => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width') ? telefono : !telefono, media: q, addEventListener() {}, removeEventListener() {} });
  };

  beforeEach(() => {
    original = window.matchMedia;
    Object.assign(S, createInitialState());
    S.perfil.nombre = 'Laura';
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  afterEach(() => {
    // Las filas abiertas viven en el módulo: se cierran para el test siguiente.
    document.querySelectorAll('.config-fila__boton[aria-expanded="true"]').forEach(b => alternarFila(b));
    window.matchMedia = original;
  });

  it('ADR 267: cuatro grupos, la tarjeta de tu nombre y "Borrar todo" aparte, al final', () => {
    anchoTelefono(true);
    renderPanelConfig();
    const rotulos = [...document.querySelectorAll('.config-grupo__label')].map(e => e.textContent.trim());
    expect(rotulos).toEqual(['Tú', 'Valores al día', 'Tu información', 'Finko']);
    // La tarjeta de arriba: inicial, nombre y el lápiz que abre la mini-hoja.
    expect(document.querySelector('.config-yo__inicial').textContent).toBe('L');
    expect(document.getElementById('config-perfil-title').textContent).toBe('Laura');
    expect(document.querySelector('.config-yo__editar').dataset.action).toBe('config-nombre');
    // El formulario sigue dentro del panel, con su id: config/index.js lo cablea igual.
    expect(document.querySelector('#panel-config #form-perfil #config-nombre')).not.toBeNull();
    // Los tres niveles, el actual marcado.
    const niveles = [...document.querySelectorAll('.config-yo__nivel')];
    expect(niveles.map(n => n.value)).toEqual(['principiante', 'intermedio', 'avanzado']);
    expect(niveles.map(n => n.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(niveles.every(n => n.dataset.action === 'config-nivel')).toBe(true);
    // Lo que se hace de una vez es una fila que lo hace.
    const acciones = [...document.querySelectorAll('.config-accion[data-action]')].map(b => b.dataset.action);
    expect(acciones).toEqual(['abrir-perfil-fiscal', 'copia-abrir', 'recuperar-abrir', 'compartir-finko', 'buscar-actualizacion']);
    // Lo que tiene más adentro se despliega en su sitio, por grupo.
    const filas = (i) => [...document.querySelectorAll('.config-grupo--tel')[i].querySelectorAll('.config-fila__boton[data-fila]')].map(b => b.dataset.fila);
    expect(filas(0)).toEqual(['familia']);
    expect(filas(2)).toEqual(['nube', 'bloqueo']);
    expect(filas(3)).toEqual(['recordatorios', 'app', 'legal']);
    expect(document.querySelector('.config-fila__boton[data-fila="bloqueo"] .config-fila__nombre').textContent).toBe('Proteger tus datos');
    // Borrar todo: fuera de los grupos y al final.
    const ultimo = document.getElementById('panel-config').lastElementChild;
    expect(ultimo.classList.contains('config-peligro')).toBe(true);
    expect(ultimo.querySelector('[data-action="resetear-app"]')).not.toBeNull();
    // Acerca de, el CSV y la versión en su propio bloque ya no están.
    expect(document.querySelector('[data-fila="acerca"]')).toBeNull();
    // El archivo se escoge en la hoja "Recuperar tus datos" (ADR 274).
    expect(document.querySelector('#config-importar-json')).toBeNull();
  });

  it('una fila abierta sigue abierta después de repintar el panel (D2)', () => {
    anchoTelefono(true);
    renderPanelConfig();
    alternarFila(document.querySelector('.config-fila__boton[data-fila="nube"]'));
    expect(document.getElementById('config-fila-nube').hidden).toBe(false);
    renderPanelConfig();
    expect(document.querySelector('.config-fila__boton[data-fila="nube"]').getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('config-fila-nube').hidden).toBe(false);
  });

  it('Valores al día es para leer; guardar una copia avisa si nunca guardaste (ADR 267)', () => {
    anchoTelefono(true);
    renderPanelConfig();
    const valores = document.querySelector('.config-valores');
    expect(valores.querySelector('button')).toBeNull();
    expect([...valores.querySelectorAll('.config-valor__nombre')].map(e => e.textContent)).toContain('Salario mínimo');
    expect(valores.querySelector('#toggle-servicios-externos')).not.toBeNull();
    const copia = document.querySelector('.config-accion[data-action="copia-abrir"]');
    expect(copia.querySelector('.config-fila__estado--aviso').textContent).toBe('Nunca has guardado un respaldo');
    expect(document.getElementById('config-ultimo-respaldo')).not.toBeNull();
    const actualizar = document.getElementById('config-actualizar-btn');
    expect(actualizar.textContent).toContain('Tienes la versión');
    expect(document.getElementById('config-reparar-btn').hidden).toBe(true);
  });

  it('desde 1024px el panel se pinta abierto, sin filas (D6)', () => {
    anchoTelefono(false);
    renderPanelConfig();
    expect(document.querySelector('.config-fila__boton')).toBeNull();
    expect(document.querySelector('.config-grupo__label').textContent.trim()).toBe('Tú y tu familia');
  });

  it('"Tus categorías" sale solo con alguna tuya (ADR 265)', () => {
    anchoTelefono(true);
    const antes = S.categoriasPersonalizadas;
    S.categoriasPersonalizadas = [];
    renderPanelConfig();
    expect(document.querySelector('.config-fila__boton[data-fila="categorias"]')).toBeNull();
    S.categoriasPersonalizadas = [{ id: 'cp1', nombre: 'Pilates', icono: 'c-pesa', seccion: 'gasto' }];
    renderPanelConfig();
    expect(document.querySelector('.config-fila__boton[data-fila="categorias"] .config-fila__estado').textContent).toBe('1 tuya');
    S.categoriasPersonalizadas = antes;
  });

  it('Principiante no ve Impuestos ni Centavos; lo guardado se conserva (ADR 265)', () => {
    anchoTelefono(true);
    S.config.nivel = 'principiante';
    S.config.centavos = true;
    renderPanelConfig();
    expect(document.querySelector('[data-action="abrir-perfil-fiscal"]')).toBeNull();
    expect(document.getElementById('toggle-centavos')).toBeNull();
    expect(S.config.centavos).toBe(true);
    S.config.nivel = 'avanzado';
    renderPanelConfig();
    expect(document.querySelector('[data-action="abrir-perfil-fiscal"]')).not.toBeNull();
    expect(document.getElementById('toggle-centavos')).not.toBeNull();
    delete S.config.nivel;
    delete S.config.centavos;
  });
});

// ── LA HOJA DE BORRAR TODO (ADR 136 D3) ──────────────────────────

describe('confirmar() con aviso (ADR 136 D3)', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('pinta el aviso con su salida, y tocarla resuelve "aviso", que no es confirmar', async () => {
    const promesa = confirmar({
      mensaje: 'Se borran tus gastos.',
      aviso: { titulo: 'Nunca has guardado un respaldo', texto: 'No habrá cómo recuperarlos.', accion: 'Guardar respaldo primero' },
    });
    expect(document.querySelector('.confirm__aviso .nudge__title').textContent).toBe('Todavía no tienes ninguna');
    const salida = document.querySelector('[data-role="aviso"]');
    expect(salida.textContent.trim()).toBe('Guardar respaldo primero');
    salida.click();
    expect(await promesa).toBe('aviso');
    expect(document.querySelector('.confirm__aviso')).toBeNull();
  });

  it('sin aviso, la hoja es la de siempre', async () => {
    const promesa = confirmar({ mensaje: 'Borrar' });
    expect(document.querySelector('.confirm__aviso')).toBeNull();
    document.querySelector('[data-role="cancelar"]').click();
    expect(await promesa).toBe(false);
  });
});

// ── BORRAR TODO CON SEGURIDAD (ADR 226 D1) ───────────────────────

describe('resumenParaBorrar(): lo que se va, contado (ADR 226 D1)', () => {
  it('cuenta cada colección con su nombre en singular o plural y deja fuera lo vacío', () => {
    const r = resumenParaBorrar({
      gastos: Array.from({ length: 312 }, (_, i) => ({ id: `g${i}` })),
      cuentas: [{ id: 'c1' }],
      ingresos: [{ id: 'i1' }], ingresosPuntuales: [{ id: 'p1' }, { id: 'p2' }],
      compromisos: [], metas: [{ id: 'm1' }, { id: 'm2' }],
    });
    expect(r.map(x => x.texto)).toEqual(['312 gastos', '1 cuenta', '3 ingresos', '2 metas']);
  });

  it('los miles van con punto y un estado vacío o raro no rompe', () => {
    expect(resumenParaBorrar({ gastos: Array.from({ length: 1200 }, () => ({})) })[0].texto).toBe('1.200 gastos');
    expect(resumenParaBorrar({})).toEqual([]);
    expect(resumenParaBorrar(null)).toEqual([]);
    expect(resumenParaBorrar({ gastos: 'no es lista' })).toEqual([]);
  });

  it('la palabra que se pide es ELIMINAR', () => {
    expect(PALABRA_BORRAR_TODO).toBe('ELIMINAR');
  });
});

describe('htmlResumenBorrado(): la tarjeta de la hoja (ADR 226 D1)', () => {
  it('un renglón por colección, con su ícono', () => {
    document.body.innerHTML = htmlResumenBorrado([{ id: 'gastos', icono: 'gastos', texto: '3 gastos' }, { id: 'cuentas', icono: 'cuentas', texto: '1 cuenta' }]);
    const filas = [...document.querySelectorAll('.confirm__efecto')];
    expect(filas.map(f => f.textContent.trim())).toEqual(['3 gastos', '1 cuenta']);
    expect(filas[0].querySelector('use').getAttribute('href')).toBe('#i-gastos');
  });

  it('sin registros dice qué se borra igual', () => {
    document.body.innerHTML = htmlResumenBorrado([]);
    expect(document.querySelector('.confirm__efecto').textContent).toContain('Todavía no tienes registros');
  });
});

describe('confirmar() con palabra y casilla (ADR 226 D1)', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('el botón sigue apagado hasta escribir ELIMINAR, sin importar mayúsculas', async () => {
    const promesa = confirmar({ mensaje: 'Se borra todo.', palabra: 'ELIMINAR', confirmarTexto: 'Borrar todo' });
    const boton = document.querySelector('[data-role="confirmar"]');
    const campo = document.getElementById('confirm-palabra');
    expect(boton.disabled).toBe(true);
    campo.value = 'elimina';
    campo.dispatchEvent(new Event('input'));
    expect(boton.disabled).toBe(true);
    boton.click();
    campo.value = 'eliminar';
    campo.dispatchEvent(new Event('input'));
    expect(boton.disabled).toBe(false);
    boton.click();
    expect(await promesa).toBe(true);
  });

  it('la casilla viene como la pide quien llama y, al confirmar, deja en el objeto lo que la persona eligió', async () => {
    const casilla = { texto: 'Descargar un respaldo antes de borrar', marcada: true };
    const promesa = confirmar({ mensaje: 'Se borra todo.', casilla });
    const input = document.getElementById('confirm-casilla');
    expect(input.checked).toBe(true);
    expect(input.closest('label').textContent.trim()).toBe('Descargar un respaldo antes de borrar');
    input.checked = false;
    document.querySelector('[data-role="confirmar"]').click();
    expect(await promesa).toBe(true);
    expect(casilla.marcada).toBe(false);
  });

  it('cancelar no toca la casilla', async () => {
    const casilla = { texto: 'Descargar un respaldo antes de borrar', marcada: true };
    const promesa = confirmar({ mensaje: 'Se borra todo.', casilla });
    document.getElementById('confirm-casilla').checked = false;
    document.querySelector('[data-role="cancelar"]').click();
    expect(await promesa).toBe(false);
    expect(casilla.marcada).toBe(true);
  });
});
