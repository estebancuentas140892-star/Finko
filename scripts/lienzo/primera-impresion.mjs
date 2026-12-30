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
const tecla = (p, t) => p.locator(`.bandeja--flotante [data-tecla="${t}"]`).click();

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
  await p.waitForTimeout(410);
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

/** Lo escrito en Nequi, y un toque en la caneca. */
async function quitarSinQuerer(p) {
  await enNequi(p, '1850000');
  await guardarTeclado(p);
  await p.waitForTimeout(200);
  await accion(p, 'lugar-quitar');
  await p.waitForTimeout(600);
}
async function escribirCodigo(p, codigo) {
  await accion(p, 'nube-codigo-nino');
  await p.locator('#nube-codigo-nino').pressSequentially(codigo);
}

/** Desliza una hoja o la pantalla con el dedo. */
const deslizar = (p, donde, cuanto = 500) => p.locator(donde).last().evaluate((e, y) => { e.scrollTop = y; }, cuanto);
const pregunta = async (p, v) => { await enNequi(p, v); await guardarTeclado(p); await verMiDinero(p); };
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
async function corregirEnorme(p) {
  await pregunta(p, '9999999999999999');
  await accion(p, 'lugar-corregir');
  await p.waitForTimeout(400);
}
async function formaDeInicio(p, forma) {
  await enInicio(p);
  await p.locator(`#panel-primeros-pasos [data-forma="${forma}"]`).click();
  await p.waitForTimeout(700);
}

/** Una ventana de otra sección, abierta encima de Inicio, solo para ver su X. */
async function ventanaCualquiera(p, id) {
  await enInicio(p);
  await p.evaluate((v) => { const m = document.getElementById(`modal-${v}`); m.hidden = false; m.setAttribute('data-open', ''); m.setAttribute('aria-hidden', 'false'); }, id);
  await p.waitForTimeout(500);
}

/** Lo que en el más pequeño no se ve sin deslizar. */
const DESLIZA = {
  nombre: ' Tino no sale: no cabe grande.',
  lugares: ' Tino no sale, y se desliza un poco para “Lo hago después”.',
  valor: '',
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
  nota: 'Una sola ventana para toda la sección, por funciones: decir tu nombre, entrar con tu familia, decir dónde está tu dinero, decir cuánto hay, agregar otro lugar y llegar a Inicio. Usé la app tocando de todo. Cada fila es un paso, con todo lo que puede pasar ahí. Al final de cada función, lo que encontré y lo que propongo.\n\nPara cambiar algo, di el título de la pantalla. Cuando una función te guste completa, di “apruebo Decir tu nombre”, por ejemplo.\n\nEs igual en los tres niveles: aquí todavía nadie ha escogido nivel, y todos empiezan en Principiante.',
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
          { id: 'contraste-nombre', titulo: 'Si la persona ve poco y usa letras y bordes más marcados', dice: 'Es un ajuste del celular o del computador, no un tema de Finko. Cada botón se ve con su borde.' },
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
    {
      titulo: 'Entrar con tu familia',
      pasos: [
        { titulo: 'Toca “Tengo un código familiar”', escenarios: [
          { id: 'codigo', titulo: 'Se abre la ventana', dice: 'Ocho casillas, y dónde pedir el código.' },
          { id: 'codigo-fuera', titulo: 'Toca afuera o la X', dice: 'Se cierra y vuelve a su nombre.', antes: async (p) => { await accion(p, 'nube-codigo-nino'); await p.waitForTimeout(500); await p.locator('.pu-hoja__cerrar').click(); await p.waitForTimeout(500); } },
          { id: 'codigo-320', titulo: 'Celular muy pequeño', dice: 'Todo cabe, con las teclas a la vista.', ancho: 320, alto: 568, antes: (p) => accion(p, 'nube-codigo-nino'), foco: true },
          { id: 'codigo-acostado', titulo: 'Celular acostado', dice: 'La ventana a un lado y las teclas al otro.', ancho: 780, alto: 360, antes: (p) => accion(p, 'nube-codigo-nino'), foco: true },
          { id: 'codigo-acostado-320', titulo: 'Muy pequeño, acostado', dice: 'El camino no cabe. Quedan las casillas, a quién pedirlo y “Entrar”.', ancho: 568, alto: 320, antes: (p) => accion(p, 'nube-codigo-nino'), foco: true },
        ] },
        { titulo: 'Escribe el código', escenarios: [
          { id: 'codigo-va', titulo: 'Va por la mitad', dice: 'La casilla que sigue se marca en ámbar.' },
          { id: 'codigo-ocho', titulo: 'Escribe los ocho', dice: 'Ya puede tocar “Entrar”.', antes: (p) => escribirCodigo(p, '48271596'), foco: true },
          { id: 'codigo-mas', titulo: 'Escribe letras o números de más', dice: 'Las letras no entran, y después del octavo no sigue.', antes: (p) => escribirCodigo(p, 'ab4827cd159633'), foco: true },
        ] },
        { titulo: 'Toca “Entrar”', escenarios: [
          { id: 'codigo-falta', titulo: 'Sin escribir nada', dice: 'Pide el código ahí mismo.' },
          { id: 'codigo-incompleto', titulo: 'Con tres números', dice: 'Dice cuántos lleva. Lo escrito no se borra.' },
          { id: 'codigo-busca', titulo: 'Con los ocho', dice: 'Mientras busca, dice “Entrando…”.' },
          { id: 'codigo-malo', titulo: 'El código no es', dice: 'Lo dice y deja corregirlo.', antes: (p) => codigoCompleto(p, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"codigo_invalido"}' })) },
          { id: 'codigo-sin-red', titulo: 'No hay internet', dice: 'Lo dice y deja intentar otra vez, con el código escrito.' },
        ] },
      ],
      hallazgos: [],
    },
    {
      titulo: 'Decir dónde está tu dinero',
      pasos: [
        { titulo: 'Ve los lugares', escenarios: [
          { id: 'd-lugares', titulo: 'Así abre', dice: 'Los cinco más usados y “Otro lugar”.', antes: (p) => lugares(p) },
          { id: 'd-nada', titulo: 'Toca a Tino o el paisaje', dice: 'No pasa nada. No son botones.', antes: async (p) => { await lugares(p); for (const [x, y] of [[196, 120], [196, 300], [30, 200]]) await p.mouse.click(x, y); } },
          { id: 't320-lugares', titulo: 'Muy pequeño y con letra grande', dice: 'Tino no cabe, así que no sale. Lo explico al final.', ancho: 320, alto: 568 },
          { id: 't360-lugares', titulo: 'Celular mediano', dice: 'Los cuadros son más bajitos para que Tino quepa.' },
          { id: 't430-lugares', titulo: 'Celular grande', dice: 'Igual, con más aire.' },
          { id: 'doble-letra', titulo: 'Letra al doble', dice: 'Los lugares van de a dos.' },
          { id: 'contraste-lugares', titulo: 'Si la persona ve poco y usa letras y bordes más marcados', dice: 'Es un ajuste del celular o del computador, no un tema de Finko. Cada banco conserva su color.' },
          { id: 'd-acostado', titulo: 'Celular acostado', dice: 'Tino a un lado y los lugares al otro.', ancho: 780, alto: 360, antes: (p) => lugares(p) },
          { id: 'd-acostado-320', titulo: 'Muy pequeño, acostado', dice: 'Tino ya sale completo. Antes quedaba cortado.', ancho: 568, alto: 320, antes: (p) => lugares(p) },
        ] },
        { titulo: 'Toca uno', escenarios: [
          { id: 'nequi', titulo: 'Toca Nequi', dice: 'Se abre con el teclado de Finko.' },
          { id: 'efectivo', titulo: 'Toca Efectivo', dice: 'Pregunta lo mismo. Con los demás solo cambia el logo.' },
          { id: 'd-dos', titulo: 'Toca dos veces seguidas', dice: 'Se abre una sola vez.', antes: async (p) => { await lugares(p); const c = await p.locator('#onboarding [data-lugar="nequi"]').boundingBox(); await p.touchscreen.tap(c.x + 30, c.y + 30); await p.waitForTimeout(150); await p.touchscreen.tap(c.x + 30, c.y + 30); await p.waitForTimeout(500); }, foco: true },
        ] },
        { titulo: 'O no toca ninguno', escenarios: [
          { id: 'inicio-despues', titulo: 'Toca “Lo hago después”', dice: 'Entra a Inicio. Los lugares lo esperan ahí.' },
          { id: 'd-reabre', titulo: 'Cierra Finko y vuelve', dice: 'Sigue aquí. No repite el nombre.', antes: async (p) => { await lugares(p); await volverAEntrar(p); await p.locator('#form-lugares').waitFor(); } },
          { id: 'volver-nombre', titulo: 'Se devuelve', dice: 'Su nombre y lo aceptado siguen como los dejó.' },
        ] },
      ],
      hallazgos: [
        { id: 'd-letra', titulo: 'Letra grande en un celular muy pequeño', dice: 'Hay que deslizar para ver “Lo hago después”.', propongo: 'los cuadros más bajitos, para que quepa todo.', ancho: 320, alto: 568, letra: 130, antes: (p) => lugares(p) },
      ],
    },
    {
      titulo: 'Decir cuánto hay',
      pasos: [
        { titulo: 'Escribe el valor', escenarios: [
          { id: 'valor', titulo: 'Escribe cuánto hay', dice: 'Los puntos se ponen solos.' },
          { id: 'borrar', titulo: 'Toca “Borrar”', dice: 'Quita el último número. Dejarlo apretado borra todo.' },
          { id: 'cuenta', titulo: 'Hace una cuenta', dice: 'El resultado, en grande. La operación, debajo.' },
          { id: 'v-cero-entre', titulo: 'Divide por cero', dice: 'No inventa un número: avisa que esa cuenta no da.', antes: async (p) => { await enNequi(p); await p.waitForTimeout(450); for (const t of ['5', '÷', '0']) await tecla(p, t); }, foco: true },
          { id: 'cincuenta', titulo: 'Escribe “50 mil”', dice: 'Lo entiende: quedan $50.000.' },
          { id: 'pegado', titulo: 'Pega “$ 50.000,00”', dice: 'Lo entiende: quedan $50.000.' },
          { id: 'listo', titulo: 'Toca “Listo”', dice: 'Baja el teclado y vuelve Tino.' },
        ] },
        { titulo: 'Toca “Ver mi dinero”', escenarios: [
          { id: 'sin-valor', titulo: 'Sin escribir cuánto', dice: 'Lo pide y dice qué hacer si no tiene nada.' },
          { id: 'corrigio', titulo: 'Escribe lo que faltaba', dice: 'El aviso se va solo.' },
          { id: 'cero', titulo: 'Tiene cero', dice: 'Vale: “Está bien empezar en cero”.' },
          { id: 'poco', titulo: 'Escribió 50', dice: 'Pregunta si son 50 mil. Con cualquiera sigue.' },
          { id: 'enorme', titulo: 'Un número enorme', dice: 'Se ve completo y pide revisarlo.' },
          { id: 'corregir', titulo: 'Toca “Corregir”', dice: 'Vuelve al valor, listo para escribir encima.' },
          { id: 'lleno', titulo: 'El celular no tiene espacio', dice: 'Dice que no se guardó y por qué. Lo escrito sigue ahí.' },
        ] },
        { titulo: 'Se arrepiente', escenarios: [
          { id: 'quito', titulo: 'Toca la caneca', dice: 'Dice qué quitó y deja deshacer.' },
          { id: 'deshizo', titulo: 'Toca “Deshacer”', dice: 'Nequi vuelve con su valor.' },
          { id: 'volver-lugares', titulo: 'Toca Volver', dice: 'Nequi conserva su valor.' },
          { id: 'cerro-valor', titulo: 'Cierra Finko y vuelve', dice: 'Vuelve donde iba, con lo que ya había escrito.' },
        ] },
        { titulo: 'En otros celulares', escenarios: [
          { id: 't320-valor', titulo: 'Muy pequeño y con letra grande', dice: 'Todo a la vista, sin deslizar.' },
          { id: 't360-valor', titulo: 'Celular mediano', dice: 'Igual.' },
          { id: 't430-valor', titulo: 'Celular grande', dice: 'Igual, con más aire.' },
          { id: 'acostado', titulo: 'Celular acostado', dice: 'El valor a un lado y las teclas al otro, centrado.' },
          { id: 'v-acostado-320', titulo: 'Muy pequeño, acostado', dice: 'La cifra completa, con sus millones. Antes se cortaba.', ancho: 568, alto: 320, foco: true, antes: (p) => enNequi(p, '1850000') },
        ] },
      ],
      hallazgos: [],
    },
    {
      titulo: 'Agregar otro lugar',
      pasos: [
        { titulo: 'Toca “Agregar otro lugar”', escenarios: [
          { id: 'agrego', titulo: 'Con uno puesto', dice: 'Nequi queda arriba con su valor. Debajo, los que faltan.' },
          { id: 'tres', titulo: 'Con tres', dice: 'Arriba, cuánto tiene en total.' },
          { id: 'cinco', titulo: 'Con cinco', dice: 'Los botones de abajo siempre se ven.' },
          { id: 'corrige', titulo: 'Toca uno que ya puso', dice: 'Se abre con su valor para corregirlo.' },
          { id: 'a-acostado', titulo: 'Celular acostado', dice: 'Los lugares puestos arriba y los que faltan, debajo.', ancho: 780, alto: 360, antes: (p) => varios(p, 1) },
        ] },
        { titulo: 'Toca “Otro lugar”', escenarios: [
          { id: 'otros', titulo: 'Se abre la lista', dice: 'Los demás bancos y billeteras.' },
          { id: 'otros-nu', titulo: 'Escoge Nu', dice: 'La lista se cierra y pregunta cuánto hay.' },
          { id: 'otros-cierra', titulo: 'Cierra la lista', dice: 'Vuelve a los lugares.' },
          { id: 'otro-nuevo', titulo: 'Escoge “Otro” y le pone nombre', dice: 'Cómo lo llama y cuánto hay.' },
          { id: 'otro-sin-nombre', titulo: 'No le pone nombre', dice: 'Pide el nombre primero, y el valor después.' },
        ] },
      ],
      hallazgos: [],
    },
    {
      titulo: 'Llegar a Inicio',
      pasos: [
        { titulo: 'Entra', escenarios: [
          { id: 'inicio', titulo: 'Con dinero', dice: 'Ve cuánto tiene y dónde. Finko le propone anotar su primer gasto.' },
          { id: 'inicio-tres', titulo: 'Con tres lugares', dice: 'El total es el mismo, y dice dónde está.' },
          { id: 'inicio-cero', titulo: 'Con cero', dice: 'Le propone anotar lo que le llegue, no un gasto.' },
        ] },
        { titulo: 'Más adelante', escenarios: [
          { id: 'politica', titulo: 'Cambian las políticas', dice: 'Dice qué cambió y pide aceptar otra vez.' },
        ] },
      ],
      hallazgos: [
        { id: 'politica-sin', titulo: 'Sigue sin aceptar las políticas nuevas', dice: 'No aparece nada, y el botón parece dañado.', propongo: 'la casilla en ámbar y la mano de Tino, como al empezar.' },
        { id: 'x-prestamo', titulo: 'La X nueva, en las demás ventanas', dice: 'Así se vería en Me deben. La X es una sola pieza: cambia igual en las 50 ventanas. Las revisé todas, y no tapa ningún título.', propongo: 'cambiarlas todas de una vez, con tu visto.', antes: (p) => ventanaCualquiera(p, 'personal') },
        { id: 'x-cuenta', titulo: 'En Mis cuentas', dice: 'La misma X, en “Nueva cuenta”.', antes: (p) => ventanaCualquiera(p, 'cuenta') },
        { id: 'x-reserva', titulo: 'En Reservas', dice: 'La misma X, en “Nuevo apartado”.', antes: (p) => ventanaCualquiera(p, 'apartado') },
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
      id: 'dinero', titulo: '4. Dónde está tu dinero',
      pasos: [
        { id: 'lugares', titulo: '¿Dónde tienes tu dinero?', dice: 'Tino pide el lugar. En un celular corto, la pregunta va sobre los bancos. “Lo hago después” lo deja seguir sin contestar.', antes: (p) => lugares(p), toca: { '[data-lugar="nequi"]': 'nequi', '[data-action="lugar-otros"]': 'otros', '[data-action="onboarding-despues"]': 'inicio-despues', '[data-action="onboarding-volver"]': 'acepta' } },
        { id: 'nequi', titulo: 'Tocó Nequi', dice: 'Queda solo ese lugar y se abre el teclado de Finko. La caneca de la esquina lo quita y devuelve a los lugares.', antes: (p) => enNequi(p), foco: true, toca: { '[data-action="lugar-quitar"]': 'lugares', '[type="submit"]': 'sin-valor', '.pu-dato': 'valor', '[data-action="onboarding-volver"]': 'lugares' } },
        { id: 'valor', titulo: 'Escribió cuánto hay', dice: 'Los puntos se ponen solos. “Listo” baja el teclado.', antes: (p) => enNequi(p, '420000'), foco: true, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'borrar', titulo: 'Tocó “Borrar” en el teclado', dice: 'Quita el último número. Dejarlo apretado borra todo.', antes: async (p) => { await enNequi(p, '420000'); await tecla(p, 'borrar'); }, foco: true },
        { id: 'volver-lugares', titulo: 'Tocó Volver con el valor escrito', dice: 'Vuelve a los lugares y Nequi conserva su valor. Si no había escrito, no queda.', antes: async (p) => { await enNequi(p, '420000'); await accion(p, 'onboarding-volver'); } },
        { id: 'quito', titulo: 'Tocó la caneca sin querer', dice: 'Finko dice qué quitó, y “Deshacer” lo devuelve con su valor.', antes: quitarSinQuerer, toca: { '[data-lugar="nequi"]': 'nequi' } },
        { id: 'deshizo', titulo: 'Tocó “Deshacer”', dice: 'Nequi vuelve con sus $1.850.000.', antes: async (p) => { await quitarSinQuerer(p); await p.getByRole('button', { name: 'Deshacer' }).click(); await p.waitForTimeout(500); } },
        { id: 'cuenta', titulo: 'Hizo una cuenta', dice: 'El resultado sale en grande y la operación, debajo. “Listo” deja solo el resultado.', antes: async (p) => { await enNequi(p); await p.waitForTimeout(450); for (const t of ['1', '2', '0', '000', '÷', '3']) await tecla(p, t); }, foco: true, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'listo', titulo: 'Bajó el teclado', dice: 'Ahora puede ver su dinero o agregar otro.', antes: async (p) => { await enNequi(p, '420000'); await guardarTeclado(p); }, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-agregar"]': 'tres', '.pu-dato': 'valor', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'agrego', titulo: 'Tocó “Agregar otro lugar”', dice: 'Nequi queda arriba con su valor. Debajo, los que faltan.', antes: (p) => varios(p, 1) },
        { id: 'efectivo', titulo: 'Tocó Efectivo', dice: 'Pregunta lo mismo. Bancolombia, Davivienda y Daviplata también: solo cambia el logo.', antes: async (p) => { await lugares(p); await banco(p, 'efectivo'); }, foco: true },
        { id: 'tres', titulo: 'Con tres lugares', dice: 'Arriba, cuánto tiene en total; debajo, cada lugar. Tocar uno lo abre para corregirlo.', antes: (p) => varios(p, 3), toca: { '[type="submit"]': 'inicio-tres', '[data-action="lugar-otros"]': 'otros' } },
        { id: 'corrige', titulo: 'Tocó un lugar que ya puso', dice: 'Se abre con su valor para corregirlo.', antes: async (p) => { await varios(p, 3); await banco(p, 'bancolombia'); }, foco: true },
        { id: 'otros', titulo: 'Tocó “Otro lugar”', dice: 'Salen los demás bancos y billeteras. “Cerrar” vuelve sin escoger.', antes: async (p) => { await lugares(p); await accion(p, 'lugar-otros'); }, toca: { '[data-lugar="otro-nuevo"]': 'otro-nuevo', '[data-action="lugar-otros-cerrar"]': 'lugares' } },
        { id: 'otros-nu', titulo: 'Escogió Nu', dice: 'La lista se cierra y pregunta cuánto hay.', antes: async (p) => { await lugares(p); await accion(p, 'lugar-otros'); await p.waitForTimeout(410); await banco(p, 'nu'); }, foco: true },
        { id: 'otros-cierra', titulo: 'Cerró la lista', dice: 'Vuelve a los lugares. También tocando afuera o con el atrás del celular.', antes: async (p) => { await lugares(p); await accion(p, 'lugar-otros'); await p.waitForTimeout(410); await p.locator('#onboarding .pu-otros .pu-despues').click(); await p.waitForTimeout(400); } },
        { id: 'otro-nuevo', titulo: 'Un lugar con su propio nombre', dice: 'Escribe cómo lo llama y cuánto hay. El ejemplo cambia cada vez.', antes: async (p) => { await otroConNombre(p); await p.locator('#lugar-nombre').fill('Cooperativa'); await valor(p, '250000'); await guardarTeclado(p); }, toca: { '[type="submit"]': 'inicio', '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'volver-nombre', titulo: 'Volvió al nombre', dice: 'Todo sigue como lo dejó: el nombre y lo aceptado. Ya no pregunta si es para un niño.', antes: async (p) => { await lugares(p); await accion(p, 'onboarding-volver'); } },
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
        { id: 'son-mil', titulo: 'Tocó “Son $50.000”', dice: 'Pone $50.000 y sigue a Inicio.', antes: async (p) => { await pregunta(p, '50'); await accion(p, 'lugar-son-mil'); await p.locator('#panel-primeros-pasos').waitFor(); } },
        { id: 'son-50', titulo: 'Tocó “Son $50”', dice: 'Le cree y sigue a Inicio con $50.', antes: async (p) => { await pregunta(p, '50'); await accion(p, 'lugar-seguro'); await p.locator('#panel-primeros-pasos').waitFor(); } },
        { id: 'cincuenta', titulo: 'Escribió “50 mil”', dice: 'Lo entiende: al salir quedan $50.000. También “2 millones”.', antes: async (p) => { await enNequi(p); await p.locator('#lugar-monto').pressSequentially('50 mil'); await guardarTeclado(p); } },
        { id: 'pegado', titulo: 'Pegó “$ 50.000,00”', dice: 'Lo entiende: al salir quedan $50.000.', antes: async (p) => { await enNequi(p); await valor(p, '$ 50.000,00'); }, foco: true },
        { id: 'enorme', titulo: 'Un número enorme', dice: 'Se ve completo, hasta $999.999.999.999, y pide revisarlo. “Sí, es ese” lo recibe.', antes: async (p) => { await enNequi(p); await valor(p, '9999999999999999'); await guardarTeclado(p); await verMiDinero(p); }, toca: { '[data-action="lugar-quitar"]': 'lugares' } },
        { id: 'corregir', titulo: 'Tocó “Corregir”', dice: 'Vuelve al valor, ya marcado para escribir encima.', antes: corregirEnorme, foco: true },
        { id: 'cinco', titulo: 'Con cinco lugares', dice: 'El total es el primer renglón. “Otro lugar” y “Ver mi dinero” quedan siempre completos, abajo.', ancho: 360, alto: 640, antes: (p) => varios(p, 5) },
        { id: 'lleno', titulo: 'El celular no tiene espacio', dice: 'Dice que no se guardó y por qué. Lo escrito sigue ahí para intentar otra vez.', antes: async (p) => { await enNequi(p, '420000'); await llenarCelular(p); await verMiDinero(p); await p.locator('.pu-fallo').waitFor(); } },
      ],
    },
    {
      id: 'llegar', titulo: '6. Llega a Inicio',
      pasos: [
        { id: 'inicio', titulo: 'Con dinero', dice: 'Ve cuánto tiene y dónde. Finko le propone anotar su primer gasto.', antes: (p) => enInicio(p), toca: { '[data-forma="escribir"]': 'primer-gasto', '[data-forma="hablar"]': 'hablar' } },
        { id: 'inicio-tres', titulo: 'Con tres lugares', dice: 'El total es el mismo, y dice dónde está.', antes: async (p) => { await varios(p, 3); await verMiDinero(p); await p.locator('#panel-primeros-pasos').waitFor(); }, toca: { '[data-forma="escribir"]': 'primer-gasto', '[data-forma="hablar"]': 'hablar' } },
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
    {
      id: 'ayudas', titulo: '9. Con ayudas del celular', soloClaro: true,
      pasos: [
        { id: 'acostado', titulo: 'Con el celular acostado', dice: 'La cifra a un lado y el teclado al otro, todo a la vista.', ancho: 780, alto: 360, foco: true, antes: (p) => enNequi(p, '420000') },
        { id: 'doble-letra', titulo: 'Con la letra al doble', dice: 'Los lugares van de a dos, para no deslizar tanto.', ancho: 360, alto: 780, letra: 200, antes: (p) => lugares(p) },
        { id: 'contraste-nombre', titulo: 'Con alto contraste: el nombre', dice: 'La casilla vacía se ve vacía, y cada botón tiene su borde.', contraste: true, antes: (p) => nombre(p, 'Laura', false) },
        { id: 'contraste-lugares', titulo: 'Con alto contraste: los lugares', dice: 'Cada banco conserva su color.', contraste: true, antes: (p) => lugares(p) },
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
      titulo: 'Acostado, “000” toca los bordes de su tecla', estado: 'propuesta', ancho: 780, alto: 360, foco: true, columnas: 1,
      hoy: { ancho: 780, alto: 360, foco: true, antes: (p) => enNequi(p, '420000') },
      porque: 'Pasa con el celular acostado. Propuesta: el “000” un poco más pequeño, solo ahí.',
      estilo: '.kp .kp__k--ceros { font-size: 16px !important; }', antes: (p) => enNequi(p, '420000'),
    },
    {
      resuelta: true, titulo: 'Letra grande en un celular pequeño: Volver queda cortado', estado: 'propuesta', ancho: 320, alto: 568, letra: 130, foco: true,
      hoy: { ancho: 320, alto: 568, letra: 130, foco: true, antes: (p) => enNequi(p, '420000') },
      porque: 'Pasa en 320 de ancho, con la letra al 130 % y el teclado abierto. Propuesta: con el teclado abierto, los tres renglones van más bajitos y Volver se ve completo.',
      estilo: '#form-lugares { zoom: 0.76; }', antes: (p) => enNequi(p, '420000'),
    },
    {
      titulo: 'Letra grande en un celular pequeño: no se ve “Lo hago después”', estado: 'propuesta', ancho: 320, alto: 568, letra: 130,
      hoy: { ancho: 320, alto: 568, letra: 130, antes: (p) => lugares(p) },
      porque: 'Pasa en 320 de ancho, con la letra al 130 %: hay que deslizar para verlo. Propuesta: los cuadros más bajitos, para que quepa todo.',
      estilo: '#onboarding .pu-lugares > .pu-lugar:nth-child(n):nth-child(n):nth-child(n) { aspect-ratio: auto !important; min-height: 0 !important; height: 104px !important; }', antes: (p) => lugares(p),
    },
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
      resuelta: true, titulo: 'En oscuro, al tocar “Corregir” el valor casi no se lee', estado: 'propuesta', tema: 'dark', foco: true,
      hoy: { foco: true, antes: corregirEnorme },
      porque: 'El valor queda marcado para escribir encima, con números claros sobre blanco. Propuesta: números oscuros sobre verde suave, como en claro.',
      estilo: '#lugar-monto::selection { background: #BFE3D1; color: #10332A; }', antes: corregirEnorme,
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
    {
      resuelta: true, titulo: 'En oscuro, la línea debajo del valor no se lee', estado: 'propuesta', tema: 'dark', foco: true,
      hoy: { foco: true, antes: (p) => enNequi(p, '0') },
      porque: 'Dice “Está bien empezar en cero”, en gris claro sobre blanco. Pasa igual con la operación, “20.000 ÷ 3”. Propuesta: las dos en verde oscuro, como en claro.',
      estilo: '#form-lugares .pu-dato p { color: #2B3B35 !important; }', antes: (p) => enNequi(p, '0'),
    },
  ],
};
