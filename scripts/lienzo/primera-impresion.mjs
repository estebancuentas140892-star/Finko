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
const teclaGrande = (p) => p.locator('.bandeja--flotante .kp__accion').click();
/** Dos toques seguidos en el mismo sitio cuentan como uno. */
const pausa = (p) => p.waitForTimeout(420);

async function nombre(p, texto = 'Laura', acepta = true) {
  if (texto) await p.locator('#onboarding-nombre').fill(texto);
  if (acepta) await p.locator('#onboarding .pu-casilla__marca').click();
}
async function lugares(p, texto) {
  await nombre(p, texto);
  await continuar(p);
  await p.locator('#form-lugares').waitFor();
}
/** Escribe cuánto hay en un lugar, desde "Ver todos" (ADR 411). */
async function anotar(p, id, v) {
  await pausa(p);
  const logo = p.locator(`#onboarding .tl-todo[data-lugar="${id}"]`);
  if (!(await logo.isVisible())) { await accion(p, 'lugar-todos'); await pausa(p); }
  await logo.click();
  await p.locator('#lugar-monto').fill(v);
}
async function varios(p, cuantos) {
  await lugares(p);
  const lista = [['nequi', '420000'], ['bancolombia', '1850000'], ['efectivo', '60000'], ['daviplata', '95000'], ['davivienda', '310000']].slice(0, cuantos);
  for (const [id, v] of lista) { await anotar(p, id, v); await teclaGrande(p); }
}
async function enInicio(p, v = '420000') {
  await lugares(p);
  await anotar(p, 'nequi', v);
  await teclaGrande(p);
  await pausa(p);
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
const nada = () => {};
const MENSAJE = 'Bancolombia: Transferiste $50.000 desde tu cuenta *1234 a Juan Perez';
async function abrirLeer(p) {
  await p.locator('.pu-leer-uno').click();
  await p.waitForTimeout(500);
}
async function abrirDoc(p, id) {
  await abrirLeer(p);
  await p.locator(`.pu-hoja [data-doc="${id}"]`).click();
  await p.waitForTimeout(700);
}
async function abrirDocumento(p) {
  await p.locator('.pu-leer-uno').click();
  await p.waitForTimeout(400);
  await p.locator('.pu-hoja [data-doc="terminos-y-condiciones"]').click();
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

async function escribirCodigo(p, codigo) {
  await accion(p, 'nube-codigo-nino');
  await p.locator('#nube-codigo-nino').pressSequentially(codigo);
}

/** Desliza una hoja o la pantalla con el dedo. */
const deslizar = (p, donde, cuanto = 500) => p.locator(donde).last().evaluate((e, y) => { e.scrollTop = y; }, cuanto);
async function codigoCompleto(p, respuesta) {
  await p.route('**/rest/v1/rpc/canjear_codigo_nino', respuesta);
  await escribirCodigo(p, '48271596');
  await p.locator('#form-nube-codigo-nino [type="submit"]').click();
  await p.waitForTimeout(600);
}
async function politicaSinMarcar(p) {
  await politicaNueva(p);
  await p.locator('#aceptacion-legal [type="submit"]').click();
  await p.waitForTimeout(300);
}
async function formaDeInicio(p, forma) {
  await enInicio(p);
  await p.locator(`#panel-primeros-pasos [data-forma="${forma}"]`).click();
  await p.waitForTimeout(700);
}

/** Lo que en el más pequeño no se ve sin deslizar. */
const DESLIZA = {
  nombre: ' Tino no sale: no cabe grande.',
};

// ── LA VENTANA ───────────────────────────────────────────────────

export default {
  numero: 1,
  nombre: 'Primera impresión',
  pagina: 'primer',
  prefijo: 'P',
  listo: '#onboarding-nombre',
  // Lo que se ve en el lienzo: una sola ventana para la sección (METODO, sección 3), con los escenarios debajo de su paso.
  // El `id` repite un paso de `grupos` o trae sus propios toques en `antes`.
  estado: 'EN DISEÑO',
  nota: 'Una sola ventana para toda la sección. Va la primera función completa, “Decir tu nombre”: usé la app tocando de todo. Cada fila es un paso, con todo lo que puede pasar ahí. Al final, lo que encontré y lo que propongo.\n\nPara cambiar algo, di el título de la pantalla. Si así te sirve, sumo aquí mismo lo que falta: entrar con tu familia, decir dónde está tu dinero, cuánto hay, agregar otro lugar y llegar a Inicio.\n\nEs igual en los tres niveles: aquí todavía nadie ha escogido nivel, y todos empiezan en Principiante.',
  funciones: [
    {
      titulo: 'Decir tu nombre',
      pasos: [
        { titulo: 'Abre Finko', escenarios: [
          { id: 'abre', titulo: 'Así abre', dice: 'Tino saluda y pide una sola cosa: el nombre. Nada se marca solo.' },
          { id: 'n-nada', titulo: 'Toca a Tino, el cielo o el logo', dice: 'No pasa nada. No son botones.', antes: async (p) => { for (const [x, y] of [[30, 25], [196, 80], [196, 400], [380, 300]]) await p.mouse.click(x, y); } },
          { id: 'n-desliza', titulo: 'Desliza para todos lados', dice: 'No se mueve: todo cabe en la pantalla.', antes: async (p) => { await p.mouse.move(196, 400); await p.mouse.wheel(0, 900); await p.waitForTimeout(300); } },
          { id: 'n-320', titulo: 'Celular muy pequeño', dice: 'Tino no cabe grande, así que no sale. Todo lo demás se ve.', ancho: 320, alto: 568, antes: nada },
          { id: 'n-320g', titulo: 'Muy pequeño y con letra grande', dice: 'Todo cabe y nada se corta, pero la letra casi no crece. Lo explico al final.', ancho: 320, alto: 568, letra: 130, antes: nada },
          { id: 'n-360', titulo: 'Celular mediano', dice: 'Tino sale completo.', ancho: 360, alto: 640, antes: nada },
          { id: 'n-430', titulo: 'Celular grande', dice: 'Igual, con más aire.', ancho: 430, alto: 932, antes: nada },
          { id: 'n-doble', titulo: 'Letra al doble', dice: 'Todo cabe, pero la letra casi no crece. Lo explico al final.', ancho: 360, alto: 780, letra: 200, antes: nada },
          { id: 'contraste-nombre', titulo: 'Con alto contraste', dice: 'La casilla vacía se ve vacía, y cada botón tiene su borde.' },
          { id: 'n-acostado', titulo: 'Celular acostado', dice: 'Los tres documentos quedan a la vista, sin “Leer”, y todo va centrado.', ancho: 780, alto: 360, antes: nada },
          { id: 'n-acostado-falta', titulo: 'Acostado, y toca “Continuar” sin escribir', dice: 'El aviso cabe y nada se mueve.', ancho: 780, alto: 360, antes: (p) => p.locator('.primer-uso button', { hasText: 'Continuar' }).click() },
          { id: 'n-acostado-letra', titulo: 'Acostado y con letra grande', dice: 'Todo sigue cabiendo.', ancho: 780, alto: 360, letra: 130, antes: nada },
          { id: 'n-acostado-320', titulo: 'Celular muy pequeño, acostado', dice: 'Los tres documentos no caben: ahí queda “Leer”, y todo va centrado.', ancho: 568, alto: 320, antes: nada },
        ] },
        { titulo: 'Escribe su nombre', escenarios: [
          { id: 'n-toco', titulo: 'Toca la casilla del nombre', dice: 'Se hunde, y sale el teclado del celular.', antes: (p) => p.locator('#onboarding-nombre').click(), foco: true },
          { id: 'escribiendo', titulo: 'Mientras escribe', dice: 'Quedan el nombre y “Continuar”. El saludo cambia con cada letra.' },
          { id: 'nombre', titulo: 'Baja el teclado', dice: 'Vuelve Tino y ya lo saluda por su nombre.' },
          { id: 'n-borra', titulo: 'Lo borra todo', dice: 'Vuelve a como estaba, sin regaños.', antes: async (p) => { await nombre(p, 'Laura', false); await p.locator('#onboarding-nombre').fill(''); await p.locator('#onboarding-nombre').blur(); } },
          { id: 'n-dos', titulo: 'Escribe nombres y apellidos', dice: 'Se leen completos. Tino saluda con el primero.', antes: (p) => nombre(p, 'María del Pilar Rodríguez Santamaría', false) },
          { id: 'larguisimo', titulo: 'Un nombre larguísimo', dice: 'Baja de renglón y Tino se achica.' },
          { id: 'n-corta', titulo: 'Escribe sin parar', dice: 'Recibe hasta 60 letras. De ahí no deja seguir.', antes: async (p) => { await p.locator('#onboarding-nombre').click(); await p.keyboard.insertText('palabra '.repeat(40)); await p.locator('#onboarding-nombre').blur(); } },
          { id: 'cerro-nombre', titulo: 'Cierra Finko y vuelve', dice: 'Empieza de nuevo. Nada se guarda sin su permiso.' },
        ] },
        { titulo: 'Si quiere, toca “Leer”', escenarios: [
          { id: 'n-leer', titulo: 'Toca “Leer”', dice: 'Escoge cuál de los tres quiere leer.', antes: abrirLeer },
          { id: 'documento', titulo: 'Abre los términos', dice: 'El documento sale encima.' },
          { id: 'documento-baja', titulo: 'Desliza el documento', dice: 'Se lee hasta el final. Lo de atrás no se mueve y la X queda a la mano.' },
          { id: 'n-datos', titulo: 'Abre “Tratamiento de mis datos”', dice: 'Igual que los términos.', antes: (p) => abrirDoc(p, 'tratamiento-de-datos-personales') },
          { id: 'n-privacidad', titulo: 'Abre “Política de privacidad”', dice: 'Igual que los términos.', antes: (p) => abrirDoc(p, 'politica-de-privacidad') },
          { id: 'n-leer-dos', titulo: 'Toca “Leer” dos veces seguidas', dice: 'Se abre una sola vez.', antes: async (p) => { await p.locator('.pu-leer-uno').dblclick(); await p.waitForTimeout(600); } },
          { id: 'n-leer-fuera', titulo: 'Toca afuera', dice: 'Se cierra, y el nombre sigue ahí.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirLeer(p); await p.mouse.click(200, 120); await p.waitForTimeout(600); } },
          { id: 'documento-cierra', titulo: 'Cierra el documento', dice: 'Vuelve a la lista, por si quiere leer otro.' },
        ] },
        { titulo: 'Toca la casilla para aceptar', escenarios: [
          { id: 'acepta', titulo: 'Toca la casilla', dice: 'Se pone verde.' },
          { id: 'n-texto', titulo: 'Toca el texto, no la casilla', dice: 'También acepta.', antes: async (p) => { await nombre(p, 'Laura', false); await p.locator('.pu-aceptar__texto').first().click(); } },
          { id: 'n-quita', titulo: 'La toca otra vez', dice: 'Se quita. Puede cambiar de idea.', antes: async (p) => { await nombre(p); await p.locator('.pu-casilla__marca').click(); } },
          { id: 'n-gira', titulo: 'Gira el celular y vuelve', dice: 'El nombre y lo aceptado siguen igual.', antes: async (p) => { await nombre(p); await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(300); await p.setViewportSize({ width: 393, height: 873 }); await p.waitForTimeout(400); } },
        ] },
        { titulo: 'Toca “Continuar”', escenarios: [
          { id: 'lugares', titulo: 'Con todo listo', dice: 'Tino ya sabe cómo se llama y pregunta por su dinero.' },
          { id: 'faltan', titulo: 'Sin llenar nada', dice: 'Pide el nombre, y la mano de Tino aprieta la casilla. En la app aprieta dos veces; acá se repite.' },
          { id: 'n-insiste', titulo: 'Insiste cuatro veces sin llenar nada', dice: 'Dice lo mismo. No se daña ni se llena de avisos.', mano: true, antes: async (p) => { for (let i = 0; i < 4; i++) await continuar(p); } },
          { id: 'falta-nombre', titulo: 'Aceptó, pero sin nombre', dice: 'Pide solo el nombre.' },
          { id: 'n-espacios', titulo: 'Solo espacios', dice: 'Cuenta como vacío.', antes: async (p) => { await nombre(p, '     '); await continuar(p); } },
          { id: 'falta-casilla', titulo: 'Puso el nombre, pero no aceptó', dice: 'Pide solo eso. El nombre no se borra.' },
          { id: 'numero', titulo: 'Escribió su celular', dice: 'Lo nota y vuelve a pedir el nombre.' },
          { id: 'n-correo', titulo: 'Escribió su correo', dice: 'Lo nota y vuelve a pedir el nombre.', antes: async (p) => { await nombre(p, 'laura@correo.com'); await continuar(p); } },
          { id: 'n-emoji', titulo: 'Puso caritas', dice: 'Lo nota y vuelve a pedir el nombre.', antes: async (p) => { await nombre(p, '😀🔥'); await continuar(p); } },
          { id: 'n-mayus', titulo: 'Escribió en mayúsculas o minúsculas', dice: '“LAURA” y “laura” quedan “Laura”.', antes: (p) => lugares(p, 'LAURA MARIA') },
          { id: 'doble', titulo: 'Toca dos veces seguidas', dice: 'El segundo toque no cuenta.' },
          { id: 'volver-nombre', titulo: 'Se devuelve', dice: 'El nombre y lo aceptado siguen como los dejó.' },
          { id: 'n-reabre', titulo: 'Cierra Finko y vuelve', dice: 'Sigue en el dinero. No repite el nombre.', antes: async (p) => { await lugares(p); await volverAEntrar(p); await p.locator('#form-lugares').waitFor(); } },
        ] },
        { titulo: 'O toca uno de los dos botones de abajo', escenarios: [
          { id: 'codigo', titulo: 'Toca “Tengo un código familiar”', dice: 'Se abre encima. Va completo más abajo.' },
          { id: 'n-codigo-cierra', titulo: 'Cierra el código', dice: 'Vuelve, con su nombre puesto.', antes: async (p) => { await nombre(p, 'Laura', false); await accion(p, 'nube-codigo-nino'); await p.waitForTimeout(500); await p.mouse.click(200, 60); await p.waitForTimeout(600); } },
          { id: 'n-nino', titulo: 'Toca “Es para un niño”', dice: 'Pregunta por el niño. Su diseño está en pausa, para más adelante.', antes: async (p) => { await accion(p, 'onboarding-nino'); await p.waitForTimeout(400); } },
          { id: 'n-para-mi', titulo: 'Se arrepiente: “Es para mí”', dice: 'Vuelve con su nombre. Pide aceptar otra vez, porque lo que se acepta por un niño es distinto.', antes: async (p) => { await nombre(p); await accion(p, 'onboarding-nino'); await p.waitForTimeout(400); await accion(p, 'onboarding-adulto'); await p.waitForTimeout(400); } },
        ] },
      ],
      hallazgos: [
        { id: 'n-mensaje', titulo: 'Pegó un mensaje del banco', dice: 'Lo recibe como si fuera su nombre y lo saluda “¡Mucho gusto, Bancolombia:!”. Pasa igual con “$50.000 pesos” o una página web.', propongo: 'que lo note, como con el celular. Así, a la derecha.', antes: (p) => lugares(p, MENSAJE) },
        { id: 'n-mensaje-si', titulo: 'Mi propuesta', dice: 'Dice qué pasó y pide solo el nombre.', antes: async (p) => { await nombre(p, '3001234567'); await continuar(p); await p.evaluate((t) => { const n = document.querySelector('#onboarding-nombre'); n.value = t; n.style.fontSize = '17px'; n.style.height = '48px'; const w = document.createTreeWalker(document.querySelector('.pu-nombre .pu-falta'), NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/número/.test(w.currentNode.data)) w.currentNode.data = 'Es un mensaje. Escribe tu nombre.'; }, 'Bancolombia: Transferiste $50.000 desde tu…'); } },
        { id: 'n-letra', titulo: 'Usa el celular con la letra al doble', dice: 'La letra de esta pantalla casi no crece, para que todo quepa. Quien ve poco no la puede leer mejor.', propongo: 'que la letra crezca, y que Tino le deje el espacio.', ancho: 360, alto: 780, letra: 200, antes: nada },
        { id: 'n-sin-red', titulo: 'Se va el internet la primera vez', dice: 'Puede seguir, pero Tino no carga y queda una imagen rota. Lo vi solo en la primera visita, antes de que Finko termine de guardarse en el celular.', propongo: 'cargar a Tino desde el principio y, si no llega, dejar el paisaje solo.', antes: async (p) => { await p.context().setOffline(true); await lugares(p); } },
        { id: 'n-doc-red', titulo: 'Sin internet, abre los términos', dice: 'El documento no carga y dice “Intenta de nuevo”, pero no hay dónde. También, solo la primera vez.', propongo: 'decir “No hay internet” y poner el botón “Intentar otra vez”.', antes: async (p) => { await abrirLeer(p); await p.context().setOffline(true); await p.locator('.pu-hoja [data-doc="terminos-y-condiciones"]').click(); await p.waitForTimeout(700); } },
        { id: 'n-doc-estilo', titulo: 'El documento tiene el estilo anterior', dice: 'La X ya va en la esquina, como pediste. El fondo y la letra del título todavía no son los de las demás ventanas de aquí.', propongo: 'el mismo fondo y el mismo título de “Lo que aceptas”.', antes: (p) => abrirDocumento(p) },
        { id: 'n-doc-viejo', titulo: 'Los términos dicen algo que ya no es', dice: 'Dicen que Finko no tiene cuentas ni sincroniza, y en la misma pantalla está “Tengo un código familiar”, que sí lo hace.', propongo: 'corregir los textos. Necesitan tu visto y el de un abogado.', antes: async (p) => { await abrirDocumento(p); } },
      ],
    },
  ],
  grupos: [
    {
      id: 'nombre', titulo: '1. Tu nombre', visto: ['claro', 'oscuro'],
      pasos: [
        { id: 'abre', titulo: 'Así abre', dice: 'Finko saluda y pide una sola cosa: el nombre. Nada se marca solo.', toca: { '.pu-nombre': 'nombre', '[data-action="onboarding-nino"]': 'nino', '[data-action="nube-codigo-nino"]': 'codigo', '[type="submit"]': 'faltan', '.pu-casilla': 'falta-nombre' } },
        { id: 'escribiendo', titulo: 'Mientras escribe', dice: 'Con el teclado abierto quedan el nombre y “Continuar”. El saludo cambia con cada letra.', antes: async (p) => { await nombre(p, 'Laura', false); await tecladoDelCelular(p); }, foco: true },
        { id: 'nombre', titulo: 'Ya escribió su nombre', dice: 'El saludo ya dice “¡Hola, Laura!”. Falta aceptar.', antes: (p) => nombre(p, 'Laura', false), toca: { '.pu-casilla': 'acepta', '.pu-leer-uno': 'documento', '[type="submit"]': 'falta-casilla' } },
        { id: 'acepta', titulo: 'Aceptó', dice: 'La casilla se llena de verde. “Continuar” lleva a dónde tiene su dinero.', antes: (p) => nombre(p), toca: { '[type="submit"]': 'lugares', '.pu-casilla': 'nombre' } },
        { id: 'documento', titulo: 'Tocó “Términos”', dice: 'El documento se abre encima. Al cerrarlo, todo sigue como estaba. Igual con “Mis datos” y “Privacidad”.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); } },
        { id: 'documento-baja', titulo: 'Deslizó el documento', dice: 'Se lee completo. Lo de atrás no se mueve y la X queda a la mano.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); await deslizar(p, '.modal-overlay[data-open] .modal__body'); } },
        { id: 'documento-cierra', titulo: 'Cerró el documento', dice: 'Vuelve a la misma pantalla, con su nombre puesto. Igual con el atrás del celular.', antes: async (p) => { await nombre(p, 'Laura', false); await abrirDocumento(p); await p.locator('.modal-overlay[data-open] [data-action="modal-close"]').last().click(); await p.waitForTimeout(500); } },
      ],
    },
    {
      id: 'nombre-error', titulo: '2. Si se equivoca con el nombre',
      pasos: [
        { id: 'faltan', mano: true, titulo: 'Tocó “Continuar” sin nada', dice: 'Dice qué falta en cada parte, sin rojo. Escribir solo espacios cuenta como vacío.', antes: continuar, toca: { '.pu-nombre': 'nombre' } },
        { id: 'falta-nombre', titulo: 'Aceptó, pero sin nombre', dice: 'Pide solo el nombre. Lo aceptado sigue marcado.', antes: async (p) => { await nombre(p, ''); await continuar(p); }, toca: { '.pu-nombre': 'acepta' } },
        { id: 'falta-casilla', mano: true, titulo: 'Puso el nombre, pero no aceptó', dice: 'Pide solo aceptar. El nombre no se borra.', antes: async (p) => { await nombre(p, 'Laura', false); await continuar(p); }, toca: { '.pu-casilla': 'acepta' } },
        { id: 'larguisimo', titulo: 'Un nombre larguísimo', dice: 'Baja de renglón y Tino se achica. Recibe hasta 60 letras.', antes: (p) => nombre(p, 'Wolfeschlegelsteinhausenbergerdorff Montoya de la Santísima') },
        { id: 'numero', titulo: 'Escribió su celular', dice: 'Lo dice y vuelve a pedir el nombre, sin borrar lo escrito. Igual con un correo.', antes: async (p) => { await nombre(p, '3001234567'); await continuar(p); }, toca: { '.pu-nombre': 'acepta' } },
        { id: 'minuscula', titulo: 'Escribió en minúscula', dice: 'Queda “Maria”. Si escribe todo en mayúscula, “LAURA” queda “Laura”.', antes: (p) => lugares(p, 'maria') },
        { id: 'doble', titulo: 'Tocó dos veces “Continuar”', dice: 'El segundo toque no cuenta: ve todos los lugares.', antes: dobleToque },
      ],
    },
    {
      id: 'familia', titulo: '3. Tiene un código',
      pasos: [
        { id: 'codigo', titulo: 'Tocó “Tengo un código familiar”', dice: 'Las ocho casillas muestran cuántos números son. Se cierra con la X, tocando afuera o con el atrás.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#nube-codigo-nino').waitFor(); }, toca: { '[type="submit"]': 'codigo-falta', '[data-action="nube-codigo-nino-volver"]': 'abre' } },
        { id: 'codigo-falta', titulo: 'Tocó “Entrar” sin código', dice: 'Pide el código ahí mismo.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.locator('#form-nube-codigo-nino [type="submit"]').click(); }, toca: { '[data-action="nube-codigo-nino-volver"]': 'abre' } },
        { id: 'codigo-va', titulo: 'Va escribiendo el código', dice: '“Pegar” toma el código de un mensaje copiado.', antes: (p) => escribirCodigo(p, '482'), foco: true, toca: { '[data-action="nube-codigo-nino-volver"]': 'abre' } },
        { id: 'codigo-incompleto', titulo: 'Tocó “Entrar” con tres números', dice: 'Dice cuántos lleva. Lo escrito no se borra.', antes: async (p) => { await escribirCodigo(p, '482'); await p.locator('#form-nube-codigo-nino [type="submit"]').click(); } },
        { id: 'codigo-busca', titulo: 'Escribió los ocho y tocó “Entrar”', dice: 'Mientras busca, lo dice. Si cierra, no pasa nada.', antes: (p) => codigoCompleto(p, () => {}) },
        { id: 'codigo-sin-red', titulo: 'No hay internet', dice: 'Lo dice y deja intentar otra vez, con el código escrito.', antes: (p) => codigoCompleto(p, (r) => r.abort()) },
      ],
    },
    {
      id: 'llegar', titulo: '4. Llega a Inicio',
      pasos: [
        { id: 'inicio', titulo: 'Con dinero', dice: 'Ve cuánto tiene y dónde. Finko le propone anotar su primer gasto.', antes: (p) => enInicio(p), toca: { '[data-forma="escribir"]': 'primer-gasto', '[data-forma="hablar"]': 'hablar' } },
        { id: 'inicio-tres', titulo: 'Con tres lugares', dice: 'El total es el mismo, y dice dónde está.', antes: async (p) => { await varios(p, 3); await pausa(p); await verMiDinero(p); await p.locator('#panel-primeros-pasos').waitFor(); }, toca: { '[data-forma="escribir"]': 'primer-gasto', '[data-forma="hablar"]': 'hablar' } },
        { id: 'inicio-cero', titulo: 'Con cero', dice: 'Le propone anotar lo que le llegue, no un gasto.', antes: (p) => enInicio(p, '0') },
        { id: 'inicio-despues', titulo: 'Tocó “Lo hago después”', dice: 'Entra igual. Los lugares lo esperan en Inicio.', antes: despues, toca: { '.nav-item--registrar': 'antes-de-anotar' } },
        { id: 'antes-de-anotar', titulo: 'Tocó el + sin tener lugares', dice: 'Primero pregunta de dónde sale el dinero. Después sigue con lo que iba a anotar.', antes: async (p) => { await despues(p); await p.locator('.nav-item--registrar').click(); await p.waitForTimeout(500); } },
        { id: 'primer-gasto', titulo: 'Tocó “Escribir”', dice: 'Tres preguntas: cuánto, en qué y con qué. Al aprobar sale la factura con su sello.', antes: async (p) => { await enInicio(p); await p.locator('#panel-primeros-pasos [data-forma="escribir"]').click(); await p.waitForTimeout(500); }, foco: true },
        { id: 'hablar', titulo: 'Tocó “Hablar”', dice: 'Muestra qué puede decir antes de encender el micrófono.', antes: async (p) => { await enInicio(p); await p.locator('#panel-primeros-pasos [data-forma="hablar"]').click(); await p.waitForTimeout(700); } },
        { id: 'mensaje', titulo: 'Tocó “Mensaje”', dice: 'Si el celular deja leer lo copiado, llena el gasto. Si no, abre esta ventana para pegarlo: mira la falla 6.', antes: (p) => formaDeInicio(p, 'mensaje') },
        { id: 'politica', titulo: 'Cambian las políticas', dice: 'Después, si cambian, dice qué cambió y pide aceptar otra vez.', antes: politicaNueva },
        { id: 'politica-sin', titulo: 'Siguió sin aceptarlas', dice: 'No pasa nada a la vista: solo lo dice el lector de pantalla. Mira la falla 4.', antes: politicaSinMarcar },
      ],
    },
    {
      id: 'cerro', titulo: '5. Si cierra la app a la mitad',
      pasos: [
        { id: 'cerro-nombre', titulo: 'Cerró antes de “Continuar”', dice: 'Empieza de nuevo. Nada se guarda sin su permiso.', antes: async (p) => { await nombre(p, 'Laura', false); await volverAEntrar(p); await p.locator('#onboarding-nombre').waitFor(); } },
      ],
    },
    {
      id: 'tamanos', titulo: '6. En otros celulares', soloClaro: true,
      pasos: [
        ['320', 'Pequeño, con letra grande', 320, 568, 130], ['360', 'Mediano', 360, 640, 100],
        ['393', 'Normal, con letra grande', 393, 787, 130], ['430', 'Grande', 430, 932, 100],
      ].flatMap(([id, titulo, ancho, alto, letra]) => [
        ['nombre', 'el nombre', (p) => nombre(p)],
      ].map(([que, cual, antes]) => ({
        id: `t${id}-${que}`, titulo: `${titulo}: ${cual}`, dice: `${ancho} de ancho, letra al ${letra} %.${ancho === 320 ? DESLIZA[que] : ''}`, ancho, alto, letra, antes,
      }))),
    },
    {
      id: 'ayudas', titulo: '7. Con ayudas del celular', soloClaro: true,
      pasos: [
        { id: 'contraste-nombre', titulo: 'Con alto contraste: el nombre', dice: 'La casilla vacía se ve vacía, y cada botón tiene su borde.', contraste: true, antes: (p) => nombre(p, 'Laura', false) },
      ],
    },
    {
      id: 'otros', titulo: 'Para más adelante: es para un niño',
      pasos: [
        { id: 'nino', titulo: 'Tocó “Es para un niño”', dice: 'La misma pantalla pregunta por el niño, y quien acepta es el adulto.', antes: async (p) => { await accion(p, 'onboarding-nino'); await p.locator('#onboarding-nombre').fill('Sofía'); }, toca: { '[data-action="onboarding-adulto"]': 'abre', '.pu-casilla': 'nino-edad', '[type="submit"]': 'nino-edad' } },
        { id: 'nino-edad', titulo: 'La edad y el dibujo', dice: 'De 7 a 12 años. El dibujo ya viene escogido y se cambia con un toque.', antes: nino, toca: { '.kprimera__volver': 'nino', '[type="submit"]': 'nino-falta', '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-falta', titulo: 'No escogió la edad', dice: 'Pide la edad ahí mismo.', antes: async (p) => { await nino(p); await p.locator('#form-onboarding-nino [type="submit"]').click(); }, toca: { '.onboarding-edad': 'nino-listo' } },
        { id: 'nino-listo', titulo: 'Llega a su Finko', dice: 'Una app aparte, con lecciones cortas y una alcancía.', antes: async (p) => { await nino(p); await p.locator('.onboarding-edad').nth(2).click(); await p.locator('#form-onboarding-nino [type="submit"]').click(); await p.locator('#nino-app').waitFor(); await p.waitForTimeout(600); } },
      ],
    },
  ],
  // Lo que apareció al probar lo aprobado (METODO, sección 3): lo decide el usuario.
  sugerencias: [
    {
      titulo: 'Políticas nuevas: si no marca la casilla, el botón parece dañado', estado: 'propuesta',
      hoy: { antes: politicaSinMarcar },
      porque: 'Pasa al tocar “Aceptar y continuar” sin marcar la casilla: no aparece nada. Propuesta: la casilla se pone en ámbar y lo dice, como al empezar.',
      antes: async (p) => {
        await politicaSinMarcar(p);
        await p.evaluate(() => {
          const g = document.querySelector('#aceptacion-legal .form-group--checkbox');
          g.style.cssText = 'background:#F6E6BE;color:#4A2C00;border-radius:18px;padding:12px 14px;';
          g.insertAdjacentHTML('afterbegin', '<b style="display:block;text-align:center;margin-bottom:8px;font-size:16px">Para seguir, marca la casilla</b>');
          document.querySelector('#aceptacion-legal .onboarding__title').scrollIntoView();
        });
      },
    },
    {
      titulo: '“Mensaje” abre la ventana anterior y el aviso tapa el título', estado: 'propuesta',
      hoy: { antes: (p) => formaDeInicio(p, 'mensaje') },
      porque: 'Pasa cuando el celular no deja leer lo copiado. Propuesta: sin aviso encima; la misma caja dice cómo pegar. El diseño de esa ventana cambia cuando le toque a Registrar.',
      antes: async (p) => {
        await formaDeInicio(p, 'mensaje');
        await p.evaluate(() => { document.querySelector('#modal-anotar textarea').placeholder = 'Deja el dedo aquí y toca “Pegar”'; });
      },
      estilo: '.fk-toast { display: none !important; }',
    },
  ],
};
