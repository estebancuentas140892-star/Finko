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

// ── LOS CAMBIOS QUE SE PROPONEN ──────────────────────────────────

/** Cambia la línea de arriba de un campo por un aviso, con la pieza que ya usa la app. */
const avisoEnCampo = (p, campo, texto) => p.evaluate(([id, t]) => {
  const caja = document.getElementById(id).closest('.pu-nombre');
  caja.querySelector('.pu-falta')?.remove();
  caja.querySelector('label').insertAdjacentHTML('afterend',
    `<p class="pu-falta"><svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg><span>${t}</span></p>`);
  document.getElementById(id).setAttribute('aria-invalid', 'true');
}, [campo, texto]);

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
        { id: 'documento', titulo: 'Tocó “Términos”', dice: 'Parece que no pasa nada: el documento se abre detrás de esta pantalla. Igual con “Mis datos” y “Privacidad”.', mejora: 1, antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); } },
      ],
    },
    {
      id: 'nombre-error', titulo: '2. Si se equivoca con el nombre',
      pasos: [
        { id: 'faltan', titulo: 'Tocó “Continuar” sin nada', dice: 'Dice qué falta en cada parte, sin rojo. Escribir solo espacios cuenta como vacío.', antes: continuar, toca: { '.pu-nombre': 'nombre' } },
        { id: 'falta-nombre', titulo: 'Aceptó, pero sin nombre', dice: 'Pide solo el nombre. Lo aceptado sigue marcado.', antes: async (p) => { await nombre(p, ''); await continuar(p); }, toca: { '.pu-nombre': 'acepta' } },
        { id: 'falta-casilla', titulo: 'Puso el nombre, pero no aceptó', dice: 'Pide solo aceptar. El nombre no se borra.', antes: async (p) => { await nombre(p, 'Laura', false); await continuar(p); }, toca: { '.pu-casilla': 'acepta' } },
        { id: 'larguisimo', titulo: 'Un nombre larguísimo', dice: 'Baja de renglón y Tino se achica. Recibe hasta 60 letras.', antes: (p) => nombre(p, 'Wolfeschlegelsteinhausenbergerdorff Montoya de la Santísima') },
        { id: 'numero', titulo: 'Escribió su celular', dice: 'Finko lo toma como nombre y saluda al número. Pasa igual con un correo.', mejora: 7, antes: (p) => lugares(p, '3001234567') },
        { id: 'minuscula', titulo: 'Escribió en minúscula', dice: 'Queda tal cual: “maria”. En mayúsculas también: “LAURA”.', mejora: 8, antes: (p) => lugares(p, 'maria') },
        { id: 'doble', titulo: 'Tocó dos veces “Continuar”', dice: 'El segundo toque cae sobre un banco y lo abre. No escogió Efectivo.', mejora: 2, antes: dobleToque, foco: true },
      ],
    },
    {
      id: 'otros', titulo: '3. Es para un niño, o tiene un código',
      pasos: [
        { id: 'nino', titulo: 'Tocó “Es para un niño”', dice: 'La misma pantalla pregunta por el niño, y quien acepta es el adulto.', antes: async (p) => { await accion(p, 'onboarding-nino'); await p.locator('#onboarding-nombre').fill('Sofía'); }, toca: { '[data-action="onboarding-adulto"]': 'abre', '.pu-casilla': 'nino-edad', '[type="submit"]': 'nino-edad' } },
        { id: 'nino-edad', titulo: 'La edad y el dibujo', dice: 'De 7 a 12 años. El dibujo ya viene escogido y se cambia con un toque.', antes: nino, toca: { '.kprimera__volver': 'nino', '[type="submit"]': 'nino-falta', '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-falta', titulo: 'No escogió la edad', dice: 'Pide la edad ahí mismo.', antes: async (p) => { await nino(p); await p.locator('#form-onboarding-nino [type="submit"]').click(); }, toca: { '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-listo', titulo: 'Llega a su Finko', dice: 'Una app aparte, con lecciones cortas y una alcancía.', antes: async (p) => { await nino(p); await p.locator('.onboarding-edad').nth(2).click(); await p.locator('#form-onboarding-nino [type="submit"]').click(); await p.locator('#nino-app').waitFor(); await p.waitForTimeout(600); } },
        { id: 'codigo', titulo: 'Tocó “Tengo un código familiar”', dice: 'Dice cuántas letras son y dónde lo encuentra. Se cierra solo con la X.', mejora: 3, antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#nube-codigo-nino').waitFor(); }, toca: { '[type="submit"]': 'codigo-falta', '[data-action="nube-codigo-nino-volver"]': 'abre' } },
        { id: 'codigo-falta', titulo: 'Tocó “Entrar” sin código', dice: 'Pide el código ahí mismo.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#form-nube-codigo-nino [type="submit"]').click(); }, toca: { '[data-action="nube-codigo-nino-volver"]': 'abre' } },
      ],
    },
    {
      id: 'dinero', titulo: '4. Dónde está tu dinero',
      pasos: [
        { id: 'lugares', titulo: 'Los lugares', dice: 'Los más usados, con su color. “Lo hago después” lo deja seguir sin contestar.', antes: (p) => lugares(p), toca: { '[data-lugar="nequi"]': 'nequi', '[data-action="lugar-otros"]': 'otros', '[data-action="onboarding-despues"]': 'inicio-despues', '[data-action="onboarding-volver"]': 'acepta' } },
        { id: 'nequi', titulo: 'Tocó Nequi', dice: 'Queda solo ese lugar y se abre el teclado de Finko. “Quitar” devuelve a los lugares.', antes: (p) => enNequi(p), foco: true, toca: { '[data-action="lugar-quitar"]': 'lugares', '[type="submit"]': 'sin-valor', '.pu-dato': 'valor', '[data-action="onboarding-volver"]': 'acepta' } },
        { id: 'valor', titulo: 'Escribió cuánto hay', dice: 'Los puntos se ponen solos. “Listo” baja el teclado.', antes: (p) => enNequi(p, '420000'), foco: true, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'listo', titulo: 'Bajó el teclado', dice: 'Ahora puede ver su dinero o agregar otro lugar.', antes: async (p) => { await enNequi(p, '420000'); await guardarTeclado(p); }, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-agregar"]': 'tres', '.pu-dato': 'valor', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'tres', titulo: 'Con tres lugares', dice: 'Quedan en una lista, con la suma. Tocar uno lo abre para corregirlo.', antes: (p) => varios(p, 3), toca: { '[type="submit"]': 'inicio', '[data-action="lugar-otros"]': 'otros' } },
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
        { id: 'cincuenta', titulo: 'Escribió “50 mil”', dice: 'Las letras no entran y no se le dice. Queda en $50, y sigue sin preguntar.', mejora: 9, antes: async (p) => { await enNequi(p); await p.locator('#lugar-monto').pressSequentially('50 mil'); }, foco: true },
        { id: 'pegado', titulo: 'Pegó “$ 50.000,00”', dice: 'Los centavos se leen como pesos: queda en $5.000.000, cien veces más.', mejora: 4, antes: async (p) => { await enNequi(p); await valor(p, '$ 50.000,00'); }, foco: true },
        { id: 'enorme', titulo: 'Un número enorme', dice: 'Se corta el primer número y lo recibe sin preguntar.', mejora: 10, antes: async (p) => { await enNequi(p); await valor(p, '9999999999999999'); }, foco: true },
        { id: 'cinco', titulo: 'Con cinco lugares', dice: 'En un celular mediano, “Suman” se escribe encima de la lista.', mejora: 5, ancho: 360, alto: 640, antes: (p) => varios(p, 5) },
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
        { id: 'politica', titulo: 'Cambian las políticas', dice: 'Después, si cambian, dice qué cambió y pide aceptar otra vez.', mejora: 1, antes: politicaNueva },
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
    { titulo: 'Que se pueda leer lo que acepta', hoy: 'documento', otra: true, estado: 'lista', porque: 'Hoy acepta algo que no puede leer. Con el cambio, el documento se abre encima. También en el aviso de políticas nuevas.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); } },
    { titulo: 'Que tocar dos veces no abra nada', hoy: 'doble', otra: true, estado: 'lista', porque: 'Mucha gente toca dos veces por si acaso. Con el cambio, el segundo toque no cuenta y ve todos los lugares.', antes: dobleToque },
    { titulo: 'Que “volver” devuelva un solo paso', hoy: 'nequi', otra: true, estado: 'lista', porque: 'Hoy, si abrió Nequi por error, la flecha lo lleva hasta el nombre. Con el cambio vuelve a los lugares. El código familiar también se cierra con el atrás.', antes: async (p) => { await enNequi(p); await accion(p, 'onboarding-volver'); } },
    { titulo: 'Que un valor pegado quede bien', hoy: 'pegado', otra: true, estado: 'lista', porque: 'Pegó “$ 50.000,00” del banco. Hoy quedan 5 millones; con el cambio, $50.000. Sirve en toda la app.', foco: true, antes: async (p) => { await enNequi(p); await valor(p, '$ 50.000,00'); } },
    { titulo: 'Que la suma no tape la lista', hoy: 'cinco', otra: true, estado: 'lista', ancho: 360, alto: 640, porque: 'En un celular mediano, con cinco lugares o más, “Suman” queda sobre su propio fondo y se lee.', antes: (p) => varios(p, 5) },
    { titulo: 'Que el aviso se quite al corregir', hoy: { foco: true, antes: async (p) => { await enNequi(p); await verMiDinero(p); await valor(p, '420000'); } }, otra: true, estado: 'lista', porque: 'Hoy sigue diciendo “Escribe cuánto tienes” con el valor ya escrito. Con el cambio, el aviso se va solo.', foco: true, antes: async (p) => { await enNequi(p); await verMiDinero(p); await valor(p, '420000'); } },
    { titulo: 'Que note cuando no es un nombre', hoy: 'numero', estado: 'propuesta', porque: 'Si solo hay números o un correo, lo dice antes de seguir. No bloquea los nombres raros: basta con una letra y sin @.', antes: async (p) => { await nombre(p, '3001234567'); await avisoEnCampo(p, 'onboarding-nombre', 'Eso es un número. Escribe tu nombre.'); } },
    { titulo: 'Que el nombre quede con mayúscula', hoy: 'minuscula', estado: 'propuesta', porque: 'Solo la primera letra, y solo si escribió todo en minúscula o todo en mayúscula. Finko lo saluda bien todos los días.', antes: (p) => lugares(p, 'Maria') },
    { titulo: 'Que entienda “50 mil” y dude de $50', hoy: 'cincuenta', estado: 'propuesta', porque: 'Nadie tiene cincuenta pesos en el banco. Si escribe “mil”, Finko pone los ceros. Si queda en menos de $1.000, pregunta y lo arregla con un toque.', foco: true, antes: async (p) => {
      await enNequi(p, '50');
      await avisoEnCampo(p, 'lugar-monto', '¿Son 50 pesos o 50 mil?');
      await p.evaluate(() => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pu-abierto__quitar'; b.textContent = 'Son $50.000';
        b.style.cssText = 'margin:8px auto 4px;min-height:44px;padding-inline:24px';
        document.getElementById('lugar-monto').closest('.pu-dato').append(b);
      });
    } },
    { titulo: 'Que un número enorme se revise', hoy: 'enorme', estado: 'propuesta', porque: 'Casi siempre es un dedo pegado. Lo recibe hasta $999.999.999.999 y pide revisarlo, sin cortar ningún número.', foco: true, antes: async (p) => { await enNequi(p, '999999999999'); await avisoEnCampo(p, 'lugar-monto', 'Es un valor muy alto. Revísalo.'); } },
  ],
};
