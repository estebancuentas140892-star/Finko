/**
 * Ventana 1 del lienzo: la Primera impresión, como está hoy en la app.
 *
 * Cada paso es una pantalla real: `antes` toca y escribe lo mismo que una
 * persona. Qué significa cada campo: scripts/lienzo.mjs.
 */

// ── LO QUE TOCA LA PERSONA ───────────────────────────────────────

const continuar = (p) => p.locator('#form-onboarding [type="submit"]').click();
const verMiDinero = (p) => p.locator('#form-lugares [type="submit"]').click();
const accion = (p, nombre) => p.locator(`#onboarding [data-action="${nombre}"]`).first().click();
const banco = (p, id) => p.locator(`#onboarding [data-action="lugar-abrir"][data-lugar="${id}"]`).click();
const valor = (p, v) => p.locator('#lugar-monto').fill(v);
const guardarTeclado = (p) => p.locator('#lugar-monto').blur();

async function nombre(p, texto = 'Laura', acepta = true) {
  if (texto) await p.locator('#onboarding-nombre').fill(texto);
  if (acepta) await p.locator('#onboarding .pu-casilla__marca').click();
}
async function lugares(p, texto) {
  await nombre(p, texto);
  await continuar(p);
  await p.locator('#form-lugares').waitFor();
}
async function enNequi(p, v = '') {
  await lugares(p);
  await banco(p, 'nequi');
  if (v) await valor(p, v);
}
async function varios(p, cuantos) {
  await lugares(p);
  const lista = [['nequi', '420000'], ['bancolombia', '1850000'], ['efectivo', '60000'], ['daviplata', '95000'], ['davivienda', '310000']].slice(0, cuantos);
  for (const [id, v] of lista) {
    await banco(p, id);
    await valor(p, v);
    await guardarTeclado(p);
    await accion(p, 'lugar-agregar');
  }
}
async function otroConNombre(p) {
  await lugares(p);
  await accion(p, 'lugar-otros');
  await p.locator('#onboarding .pu-otros [data-lugar="otro-nuevo"]').click();
  await p.locator('#lugar-nombre').waitFor();
}
async function enInicio(p, v = '420000') {
  await enNequi(p, v);
  await verMiDinero(p);
  await p.locator('#panel-primeros-pasos').waitFor();
}
async function despues(p) {
  await lugares(p);
  await accion(p, 'onboarding-despues');
  await p.locator('#hero-lugares').waitFor();
}
async function nino(p) {
  await accion(p, 'onboarding-nino');
  await nombre(p, 'Sofía');
  await continuar(p);
  await p.locator('#form-onboarding-nino').waitFor();
}
/** Dos toques en el mismo sitio, como quien no está seguro de haber tocado. */
async function dobleToque(p) {
  await nombre(p);
  const caja = await p.locator('#form-onboarding [type="submit"]').boundingBox();
  const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
  await p.touchscreen.tap(x, y);
  await p.waitForTimeout(180);
  await p.touchscreen.tap(x, y);
  await p.waitForTimeout(400);
}
/** El celular sin espacio: la app no puede guardar. */
const llenarCelular = (p) => p.evaluate(() => {
  const guardar = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === 'fk_v1') throw new DOMException('lleno', 'QuotaExceededError');
    return guardar.call(this, k, v);
  };
});
/** Lo que queda a la vista con el teclado del celular abierto. El teclado es un dibujo. */
const tecladoDelCelular = (p) => p.evaluate(() => {
  const raiz = document.documentElement;
  raiz.dataset.teclado = 'abierto';
  raiz.style.setProperty('--fk-vv-alto', '573px');
  raiz.style.setProperty('--fk-vv-arriba', '0px');
  const t = document.createElement('div');
  t.textContent = 'Aquí va el teclado del celular';
  t.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:300px;z-index:9999;background:#3b4144;color:#fff;display:grid;place-items:center;font:600 17px Onest';
  document.body.append(t);
});
async function abrirDocumento(p) {
  await p.locator('.pu-leer [data-doc="terminos-y-condiciones"]').click();
  await p.waitForTimeout(500);
}
async function volverAEntrar(p) {
  await p.waitForTimeout(500);
  await p.goto('about:blank');
  await p.goto('/');
}
async function politicaNueva(p) {
  await enInicio(p);
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.fk_v1);
    s.config.legalAceptado.version = 'v0';
    localStorage.fk_v1 = JSON.stringify(s);
  });
  await volverAEntrar(p);
  await p.locator('#aceptacion-legal[data-open]').waitFor();
}

/** Lo escrito en Nequi, y un toque en "Quitar". */
async function quitarSinQuerer(p) {
  await enNequi(p, '1850000');
  await guardarTeclado(p);
  await p.waitForTimeout(200);
  await accion(p, 'lugar-quitar');
  await p.waitForTimeout(600);
}
async function hojaCodigo(p) {
  await accion(p, 'nube-codigo-nino');
  await p.locator('#nube-codigo-nino').blur();
}

async function escribirCodigo(p, codigo, entrar) {
  await accion(p, 'nube-codigo-nino');
  await p.locator('#nube-codigo-nino').pressSequentially(codigo);
  if (entrar) await p.locator('#form-nube-codigo-nino [type="submit"]').click();
}

async function terminos(p) {
  await accion(p, 'abrir-legal');
  await p.locator('#modal-legal-body li').first().waitFor();
}

// ── VOLVER, PARTE DE LO DE ARRIBA (solo muestra) ─────────────────

const V = 'html body:not(.kid) #onboarding .pu__volver.pu__volver.pu__volver.pu__volver';
const ZONA = 'html #onboarding .pu--lugares > .pu-llegada.pu-llegada.pu-llegada';
const PUNTA = `
  ${ZONA} { position: relative !important; padding-top: 66px !important; }
  ${V} { position: absolute !important; top: 0; left: 0; margin: 0 !important; width: 66px !important; height: 60px !important; border: solid var(--fk-pz-girasol) !important; border-width: 0 2px 2px 0 !important; border-radius: 0 0 32px 0 !important; background: linear-gradient(160deg, #2f7a66, #1b5547) !important; box-shadow: 0 5px 12px rgb(0 0 0 / .35) !important; }
  ${V}::before { content: none !important; }
  ${V}::after { inset: 6px 4px 0 0 !important; }`;
const BARRA = `${PUNTA}
  ${ZONA} { padding-top: 72px !important; }
  .muestra-barra { position: absolute; inset: 0 0 auto; display: flex; align-items: center; justify-content: center; height: 60px; border-bottom: 2px solid var(--fk-pz-girasol); background: linear-gradient(90deg, #225f50, #1b4f43); }
  .muestra-barra .pu-llegada__marca { display: flex !important; margin: 0 !important; }
  ${V} { z-index: 1; border-radius: 0 30px 30px 0 !important; }`;
const SOLA = `
  ${V} { width: auto !important; padding: 0 12px 0 34px !important; background: none !important; box-shadow: none !important; border: 0 !important; color: #fff !important; font-size: 17px !important; font-weight: 600 !important; }
  ${V}::before { content: none !important; }
  ${V}::after { inset: 0 auto 0 0 !important; width: 36px !important; }
  ${V} > .icon { display: none !important; }
  ${V} > span { position: static !important; display: inline !important; width: auto !important; height: auto !important; clip-path: none !important; clip: auto !important; opacity: 1 !important; font-size: 17px !important; }`;
/** Hace el recorrido y, en la B, deja a Finko en el centro de la barra. */
const conVolver = (recorrido, barra) => async (p) => {
  const marca = await p.locator('.pu-llegada__marca').evaluate((e) => e.outerHTML);
  await recorrido(p);
  await p.locator('.pu__volver > span').evaluate((e) => { e.textContent = 'Volver'; });
  if (barra) await p.locator('#onboarding .pu-llegada').evaluate((e, m) => e.insertAdjacentHTML('afterbegin', `<div class="muestra-barra">${m}</div>`), marca);
};
const enBanco = (p) => enNequi(p, '420000');
const enLugares = (p) => lugares(p);

// ── LAS OTRAS DOS FORMAS CON EL CELULAR ACOSTADO (solo muestra) ──

const DEBAJO = `
  html .pu--nombre.pu--abierto { flex-direction: column !important; }
  html .pu--abierto > .pu-llegada, html .pu--abierto .pu-abierto__cabeza { display: none !important; }
  html .pu--nombre.pu--abierto > .pu-cuadro { flex: none !important; margin: -16px auto 0 !important; width: 100%; max-width: 560px; }
  html[data-primer-uso] .bandeja.bandeja--flotante { inset: auto 0 0 !important; width: 560px !important; margin-inline: auto !important; padding-block: 2px 6px !important; }
  html .bandeja .kp__k { min-height: 38px !important; }`;
const pedirGiro = (p) => p.evaluate(() => {
  const d = document.createElement('div');
  d.innerHTML = '<b style="font-size:30px">Endereza tu celular</b><span style="font-size:19px">Así ves la cifra y el teclado</span>';
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-content:center;gap:8px;text-align:center;background:#184E40;color:#fff;font-family:Onest';
  document.body.append(d);
});

/** Lo que en el más pequeño no se ve sin deslizar. */
const DESLIZA = {
  nombre: ' “Es para un niño” y el código quedan más abajo.',
  lugares: ' Se desliza para ver Efectivo, los demás y “Lo hago después”.',
  valor: ' La flecha de volver queda cortada arriba.',
};

// ── LA VENTANA ───────────────────────────────────────────────────

export default {
  numero: 1,
  nombre: 'Primera impresión',
  pagina: 'primer',
  prefijo: 'P',
  listo: '#onboarding-nombre',
  grupos: [
    {
      id: 'nombre', titulo: '1. Tu nombre',
      pasos: [
        { id: 'abre', titulo: 'Así abre', dice: 'Finko saluda y pide una sola cosa: el nombre. Nada se marca solo.', toca: { '.pu-nombre': 'nombre', '[data-action="onboarding-nino"]': 'nino', '[data-action="nube-codigo-nino"]': 'codigo', '[type="submit"]': 'faltan', '.pu-casilla': 'falta-nombre' } },
        { id: 'escribiendo', titulo: 'Mientras escribe', dice: 'Con el teclado abierto quedan el nombre y “Continuar”. El saludo cambia con cada letra.', antes: async (p) => { await nombre(p, 'Laura', false); await tecladoDelCelular(p); }, foco: true },
        { id: 'nombre', titulo: 'Ya escribió su nombre', dice: 'El saludo ya dice “¡Hola, Laura!”. Falta aceptar.', antes: (p) => nombre(p, 'Laura', false), toca: { '.pu-casilla': 'acepta', '.pu-leer': 'documento', '[type="submit"]': 'falta-casilla' } },
        { id: 'acepta', titulo: 'Aceptó', dice: 'La casilla se llena de verde. “Continuar” lleva a dónde tiene su dinero.', antes: (p) => nombre(p), toca: { '[type="submit"]': 'lugares', '.pu-casilla': 'nombre' } },
        { id: 'documento', titulo: 'Tocó “Términos”', dice: 'El documento se abre encima. Al cerrarlo, todo sigue como estaba. Igual con “Mis datos” y “Privacidad”.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); } },
      ],
    },
    {
      id: 'nombre-error', titulo: '2. Si se equivoca con el nombre', visto: ['claro', 'oscuro'],
      pasos: [
        { id: 'faltan', titulo: 'Tocó “Continuar” sin nada', dice: 'Dice qué falta en cada parte, sin rojo. Escribir solo espacios cuenta como vacío.', antes: continuar, toca: { '.pu-nombre': 'nombre' } },
        { id: 'falta-nombre', titulo: 'Aceptó, pero sin nombre', dice: 'Pide solo el nombre. Lo aceptado sigue marcado.', antes: async (p) => { await nombre(p, ''); await continuar(p); }, toca: { '.pu-nombre': 'acepta' } },
        { id: 'falta-casilla', titulo: 'Puso el nombre, pero no aceptó', dice: 'Pide solo aceptar. El nombre no se borra.', antes: async (p) => { await nombre(p, 'Laura', false); await continuar(p); }, toca: { '.pu-casilla': 'acepta' } },
        { id: 'larguisimo', titulo: 'Un nombre larguísimo', dice: 'Baja de renglón y Tino se achica. Recibe hasta 60 letras.', antes: (p) => nombre(p, 'Wolfeschlegelsteinhausenbergerdorff Montoya de la Santísima') },
        { id: 'numero', titulo: 'Escribió su celular', dice: 'Lo dice y vuelve a pedir el nombre, sin borrar lo escrito. Igual con un correo.', antes: async (p) => { await nombre(p, '3001234567'); await continuar(p); }, toca: { '.pu-nombre': 'acepta' } },
        { id: 'minuscula', titulo: 'Escribió en minúscula', dice: 'Queda “Maria”. Si escribe todo en mayúscula, “LAURA” queda “Laura”.', antes: (p) => lugares(p, 'maria') },
        { id: 'doble', titulo: 'Tocó dos veces “Continuar”', dice: 'El segundo toque no cuenta: ve todos los lugares.', antes: dobleToque },
      ],
    },
    {
      id: 'otros', titulo: '3. Es para un niño, o tiene un código',
      pasos: [
        { id: 'nino', titulo: 'Tocó “Es para un niño”', dice: 'La misma pantalla pregunta por el niño, y quien acepta es el adulto.', antes: async (p) => { await accion(p, 'onboarding-nino'); await p.locator('#onboarding-nombre').fill('Sofía'); }, toca: { '[data-action="onboarding-adulto"]': 'abre', '.pu-casilla': 'nino-edad', '[type="submit"]': 'nino-edad' } },
        { id: 'nino-edad', titulo: 'La edad y el dibujo', dice: 'De 7 a 12 años. El dibujo ya viene escogido y se cambia con un toque.', antes: nino, toca: { '.kprimera__volver': 'nino', '[type="submit"]': 'nino-falta', '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-falta', titulo: 'No escogió la edad', dice: 'Pide la edad ahí mismo.', antes: async (p) => { await nino(p); await p.locator('#form-onboarding-nino [type="submit"]').click(); }, toca: { '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-listo', titulo: 'Llega a su Finko', dice: 'Una app aparte, con lecciones cortas y una alcancía.', antes: async (p) => { await nino(p); await p.locator('.onboarding-edad').nth(2).click(); await p.locator('#form-onboarding-nino [type="submit"]').click(); await p.locator('#nino-app').waitFor(); await p.waitForTimeout(600); } },
        { id: 'codigo', titulo: 'Tocó “Tengo un código familiar”', dice: 'Dice cuántas letras son y dónde lo encuentra. Se cierra con la X, tocando afuera o con el atrás.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#nube-codigo-nino').waitFor(); }, toca: { '[type="submit"]': 'codigo-falta', '[data-action="nube-codigo-nino-volver"]': 'abre' } },
        { id: 'codigo-falta', titulo: 'Tocó “Entrar” sin código', dice: 'Pide el código ahí mismo.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#form-nube-codigo-nino [type="submit"]').click(); }, toca: { '[data-action="nube-codigo-nino-volver"]': 'abre' } },
      ],
    },
    {
      id: 'dinero', titulo: '4. Dónde está tu dinero',
      pasos: [
        { id: 'lugares', titulo: 'Los lugares', dice: 'Los más usados, con su color. “Lo hago después” lo deja seguir sin contestar.', antes: (p) => lugares(p), toca: { '[data-lugar="nequi"]': 'nequi', '[data-action="lugar-otros"]': 'otros', '[data-action="onboarding-despues"]': 'inicio-despues', '[data-action="onboarding-volver"]': 'acepta' } },
        { id: 'nequi', titulo: 'Tocó Nequi', dice: 'Queda solo ese lugar y se abre el teclado de Finko. “Quitar” devuelve a los lugares.', antes: (p) => enNequi(p), foco: true, toca: { '[data-action="lugar-quitar"]': 'lugares', '[type="submit"]': 'sin-valor', '.pu-dato': 'valor', '[data-action="onboarding-volver"]': 'lugares' } },
        { id: 'valor', titulo: 'Escribió cuánto hay', dice: 'Los puntos se ponen solos. “Listo” baja el teclado.', antes: (p) => enNequi(p, '420000'), foco: true, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'listo', titulo: 'Bajó el teclado', dice: 'Con un solo lugar, su casilla lleva el color del banco. Ahora puede ver su dinero o agregar otro.', antes: async (p) => { await enNequi(p, '420000'); await guardarTeclado(p); }, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-agregar"]': 'tres', '.pu-dato': 'valor', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'tres', titulo: 'Con tres lugares', dice: 'Arriba, cuánto tiene en total; debajo, cada lugar. Tocar uno lo abre para corregirlo.', antes: (p) => varios(p, 3), toca: { '[type="submit"]': 'inicio', '[data-action="lugar-otros"]': 'otros' } },
        { id: 'otros', titulo: 'Tocó “Otro lugar”', dice: 'Los demás bancos. “Otro” es para lo que no está.', antes: async (p) => { await lugares(p); await accion(p, 'lugar-otros'); }, toca: { '[data-lugar="otro-nuevo"]': 'otro-nuevo', '[data-action="lugar-otros-cerrar"]': 'lugares' } },
        { id: 'otro-nuevo', titulo: 'Un lugar con su propio nombre', dice: 'Escribe cómo lo llama y cuánto hay. El ejemplo cambia cada vez.', antes: async (p) => { await otroConNombre(p); await p.locator('#lugar-nombre').fill('Cooperativa'); await valor(p, '250000'); await guardarTeclado(p); }, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
      ],
    },
    {
      id: 'dinero-error', titulo: '5. Si se equivoca con el dinero',
      pasos: [
        { id: 'sin-valor', titulo: 'No escribió cuánto', dice: 'Lo pide y explica qué hacer si no tiene nada.', antes: async (p) => { await enNequi(p); await verMiDinero(p); }, foco: true, toca: { '.pu-dato': 'valor', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'cero', titulo: 'Tiene cero', dice: 'Es una respuesta válida: “Está bien empezar en cero”.', antes: (p) => enNequi(p, '0'), foco: true, toca: { '[type="submit"]': 'inicio-cero' } },
        { id: 'otro-sin-nombre', titulo: 'Un lugar sin nombre', dice: 'Pide el nombre ahí mismo, y el valor después.', antes: async (p) => { await otroConNombre(p); await p.locator('#lugar-nombre').blur(); await verMiDinero(p); await p.locator('#lugar-nombre').blur(); } },
        { id: 'corrigio', titulo: 'Escribió lo que faltaba', dice: 'El aviso se va solo.', antes: async (p) => { await enNequi(p); await verMiDinero(p); await valor(p, '420000'); }, foco: true },
        { id: 'poco', titulo: 'Escribió 50', dice: 'Casi siempre son 50 mil. Pregunta, y cualquiera de las dos respuestas sigue a Inicio. “Agregar otro lugar” pregunta lo mismo.', antes: async (p) => { await enNequi(p, '50'); await guardarTeclado(p); await verMiDinero(p); }, toca: { '[data-action="lugar-son-mil"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'cincuenta', titulo: 'Escribió “50 mil”', dice: 'Lo entiende: al salir quedan $50.000. También “2 millones”.', antes: async (p) => { await enNequi(p); await p.locator('#lugar-monto').pressSequentially('50 mil'); await guardarTeclado(p); } },
        { id: 'pegado', titulo: 'Pegó “$ 50.000,00”', dice: 'Los centavos se quitan: quedan $50.000.', antes: async (p) => { await enNequi(p); await valor(p, '$ 50.000,00'); }, foco: true },
        { id: 'enorme', titulo: 'Un número enorme', dice: 'Se ve completo, hasta $999.999.999.999, y pide revisarlo. “Sí, es ese” lo recibe.', antes: async (p) => { await enNequi(p); await valor(p, '9999999999999999'); await guardarTeclado(p); await verMiDinero(p); }, toca: { '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'cinco', titulo: 'Con cinco lugares', dice: 'El total es el primer renglón. “Otro lugar” y “Ver mi dinero” quedan siempre completos, abajo.', ancho: 360, alto: 640, antes: (p) => varios(p, 5) },
        { id: 'lleno', titulo: 'El celular no tiene espacio', dice: 'Dice que no se guardó y por qué. Lo escrito sigue ahí para intentar otra vez.', antes: async (p) => { await enNequi(p, '420000'); await llenarCelular(p); await verMiDinero(p); await p.locator('.pu-fallo').waitFor(); } },
      ],
    },
    {
      id: 'llegar', titulo: '6. Llega a Inicio',
      pasos: [
        { id: 'inicio', titulo: 'Con dinero', dice: 'Ve cuánto tiene y dónde. Finko le propone anotar su primer gasto.', antes: (p) => enInicio(p), toca: { '[data-forma="escribir"]': 'primer-gasto', '[data-forma="hablar"]': 'hablar' } },
        { id: 'inicio-cero', titulo: 'Con cero', dice: 'Le propone anotar lo que le llegue, no un gasto.', antes: (p) => enInicio(p, '0') },
        { id: 'inicio-despues', titulo: 'Tocó “Lo hago después”', dice: 'Entra igual. Los lugares lo esperan en Inicio.', antes: despues, toca: { '.nav-item--registrar': 'antes-de-anotar' } },
        { id: 'antes-de-anotar', titulo: 'Tocó el + sin tener lugares', dice: 'Primero pregunta de dónde sale el dinero. Después sigue con lo que iba a anotar.', antes: async (p) => { await despues(p); await p.locator('.nav-item--registrar').click(); await p.waitForTimeout(500); } },
        { id: 'primer-gasto', titulo: 'Tocó “Escribir”', dice: 'La factura, con su cuenta y la fecha de hoy ya puestas.', antes: async (p) => { await enInicio(p); await p.locator('#panel-primeros-pasos [data-forma="escribir"]').click(); await p.waitForTimeout(500); }, foco: true },
        { id: 'hablar', titulo: 'Tocó “Hablar”', dice: 'Muestra qué puede decir antes de encender el micrófono.', antes: async (p) => { await enInicio(p); await p.locator('#panel-primeros-pasos [data-forma="hablar"]').click(); await p.waitForTimeout(700); } },
        { id: 'politica', titulo: 'Cambian las políticas', dice: 'Después, si cambian, dice qué cambió y pide aceptar otra vez.', antes: politicaNueva },
      ],
    },
    {
      id: 'cerro', titulo: '7. Si cierra la app a la mitad',
      pasos: [
        { id: 'cerro-nombre', titulo: 'Cerró antes de “Continuar”', dice: 'Empieza de nuevo. Nada se guarda sin su permiso.', antes: async (p) => { await nombre(p, 'Laura', false); await volverAEntrar(p); await p.locator('#onboarding-nombre').waitFor(); } },
        { id: 'cerro-valor', titulo: 'Cerró escribiendo cuánto tiene', dice: 'Vuelve justo donde iba, con lo que ya había escrito.', antes: async (p) => { await enNequi(p, '420000'); await volverAEntrar(p); await p.locator('#lugar-monto').waitFor(); } },
      ],
    },
    {
      id: 'tamanos', titulo: '8. En otros celulares', soloClaro: true,
      pasos: [
        ['320', 'Pequeño, con letra grande', 320, 568, 130], ['360', 'Mediano', 360, 640, 100],
        ['393', 'Normal, con letra grande', 393, 787, 130], ['430', 'Grande', 430, 932, 100],
      ].flatMap(([id, titulo, ancho, alto, letra]) => [
        ['nombre', 'el nombre', (p) => nombre(p)], ['lugares', 'los lugares', (p) => lugares(p)], ['valor', 'el valor', (p) => enNequi(p, '420000')],
      ].map(([que, cual, antes]) => ({
        id: `t${id}-${que}`, titulo: `${titulo}: ${cual}`, dice: `${ancho} de ancho, letra al ${letra} %.${ancho === 320 ? DESLIZA[que] : ''}`, ancho, alto, letra, antes, foco: que === 'valor',
      }))),
    },
  ],
  sugerencias: [
    {
      titulo: 'Con el celular acostado, el teclado tapa la cifra', estado: 'propuesta', otra: true, ancho: 780, alto: 360, foco: true,
      porque: 'Quien tiene el celular en un soporte, o lo usa acostado, hoy escribe sin ver qué escribe. Pasa igual con el nombre.',
      hoy: { ancho: 780, alto: 360, foco: true, antes: (p) => enNequi(p, '420000') }, diceHoy: 'El botón y el teclado tapan la cifra.',
      antes: (p) => enNequi(p, '420000'),
      opciones: [
        { nombre: 'A. Lado a lado', dice: 'La cifra a un lado y el teclado al otro. Todo a la vista, sin deslizar.' },
        { nombre: 'B. Una debajo de otra', dice: 'La cifra queda sola arriba. Para ver el botón hay que bajar el teclado.', estilo: DEBAJO },
        { nombre: 'C. Pedir que lo enderece', dice: 'No sirve a quien no puede girar su celular.', antes: async (p) => { await enNequi(p, '420000'); await pedirGiro(p); } },
      ],
    },
    {
      titulo: 'Tocó “Quitar” sin querer', estado: 'propuesta', otra: true,
      porque: 'Hoy lo escrito se pierde con un solo toque, sin aviso. Con el cambio, Finko dice qué quitó y “Deshacer” lo devuelve. También se lo dice a quien no ve la pantalla.',
      hoy: { antes: quitarSinQuerer }, antes: quitarSinQuerer,
    },
    {
      titulo: 'No aceptó, y en claro no se nota qué falta', estado: 'propuesta', otra: true,
      porque: 'El borde dorado que señala la casilla solo salía en oscuro. En claro cambiaban las palabras y nada más.',
      hoy: { antes: async (p) => { await nombre(p, 'Laura', false); await continuar(p); } }, antes: async (p) => { await nombre(p, 'Laura', false); await continuar(p); },
    },
    {
      titulo: 'Con la letra al doble, los bancos ocupan toda la pantalla', estado: 'propuesta', otra: true, letra: 200, ancho: 360, alto: 780,
      porque: 'Quien ve poco sube la letra. Hoy, en un celular de 360 de ancho, cada banco llena la pantalla y hay que deslizar tres veces para llegar a “Efectivo”. Con el cambio van de a dos.',
      hoy: { letra: 200, ancho: 360, alto: 780, antes: (p) => lugares(p) }, antes: (p) => lugares(p),
    },
    {
      titulo: 'Con alto contraste, la casilla parece marcada', estado: 'propuesta', otra: true, contraste: true,
      porque: 'Es una ayuda del sistema para quien ve poco: quita los colores. Hoy el chulo sale sin haber aceptado, y los botones no tienen borde.',
      hoy: { contraste: true, antes: (p) => nombre(p, 'Laura', false) }, antes: (p) => nombre(p, 'Laura', false),
    },
    {
      titulo: 'Con alto contraste no se ven los logos', estado: 'propuesta', otra: true, contraste: true,
      porque: 'Daviplata, Davivienda y otros quedaban en blanco sobre blanco. Con el cambio, cada banco conserva su color.',
      hoy: { contraste: true, antes: (p) => lugares(p) }, antes: (p) => lugares(p),
    },
    {
      titulo: '“Entra con tu familia”, más Finko', estado: 'propuesta', otra: true, columnas: 4,
      porque: 'Escogiste la C el 28 de diciembre. Son las mismas piezas de “¿Cómo te llamas?”. Se puede escribir, dictar o pegar el código completo, y el lector de pantalla lo lee como un solo campo.', escogida: true,
      hoy: { antes: hojaCodigo }, diceHoy: 'Una ventana distinta a las demás de la primera vez.',
      opciones: [
        { nombre: 'Aprobada: ocho cuadros', dice: 'El borde dorado dice cuál sigue.', antes: (p) => escribirCodigo(p, 'abc'), foco: true },
        { nombre: 'Si le faltan letras', dice: 'Dice cuántas van. Hoy, sin internet, decía “Sin conexión”.', antes: (p) => escribirCodigo(p, 'abc', true), foco: true },
        { nombre: 'En oscuro', dice: 'Completo. Las mismas piezas en verde noche.', antes: (p) => escribirCodigo(p, 'abcd2345'), foco: true, tema: 'dark' },
        { nombre: 'Con el teclado abierto', dice: 'La ventana sube y todo queda a la vista.', antes: async (p) => { await escribirCodigo(p, 'abcd'); await tecladoDelCelular(p); }, foco: true },
        { nombre: 'Celular pequeño', dice: 'De a cuatro, con la letra al 130 %.', antes: (p) => escribirCodigo(p, 'abcde'), foco: true, ancho: 320, alto: 568, letra: 130 },
        { nombre: 'Letra al doble', dice: 'Para quien ve poco: los cuadros crecen con la letra.', antes: (p) => escribirCodigo(p, 'abcde'), foco: true, ancho: 360, alto: 780, letra: 200 },
        { nombre: 'Alto contraste', dice: 'Cada cuadro con su borde.', antes: (p) => escribirCodigo(p, 'abc'), foco: true, contraste: true },
      ],
    },
    {
      titulo: 'Los documentos dicen “Borrador v0.2”', estado: 'propuesta', otra: true,
      porque: 'Eso no le sirve a la persona. La versión queda anotada solo para nosotros, y el documento dice nada más cuándo se actualizó.',
      hoy: { antes: terminos }, antes: terminos,
    },
    {
      titulo: 'Volver, parte de lo de arriba', estado: 'propuesta', columnas: 4,
      porque: 'La A usa la misma forma aprobada para Registrar: la punta de arriba, con su curva dorada. Así Volver se reconoce igual en toda la app, y se toca más fácil porque llega hasta el borde.',
      hoy: { antes: enLugares }, diceHoy: 'El botón flota suelto sobre el verde.',
      opciones: [
        { nombre: 'A. La punta', dice: 'Sale de la esquina, con la curva dorada. Se toca toda la punta.', antes: conVolver(enLugares), estilo: PUNTA },
        { nombre: 'B. Una barra con Finko', dice: 'La misma punta, dentro de una barra completa.', antes: conVolver(enLugares, true), estilo: BARRA },
        { nombre: 'C. Sin botón', dice: 'La flecha y la palabra, sobre el verde. Lo más liviano.', antes: conVolver(enLugares), estilo: SOLA },
        { nombre: 'Hoy, en Nequi', dice: 'Una franja solo para el botón.', antes: enBanco, foco: true },
        { nombre: 'A, en Nequi', dice: 'La punta llena la franja.', antes: conVolver(enBanco), estilo: PUNTA, foco: true },
        { nombre: 'B, en Nequi', dice: 'La barra dice Finko.', antes: conVolver(enBanco, true), estilo: BARRA, foco: true },
        { nombre: 'C, en Nequi', dice: 'Se lee “Volver”.', antes: conVolver(enBanco), estilo: SOLA, foco: true },
        { nombre: 'A, en oscuro', dice: 'Arriba no cambia: es el mismo verde.', antes: conVolver(enBanco), estilo: PUNTA, foco: true, tema: 'dark' },
      ],
    },
  ],
};
