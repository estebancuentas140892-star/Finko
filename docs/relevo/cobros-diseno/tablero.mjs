/* Arma el cuadro "Los cobros de la tarjeta" del lienzo con la opción que escogió Esteban.
   node docs/relevo/cobros-diseno/tablero.mjs ~/lienzo/project
   Deja Q-tarjeta.dc.html, Q-cobros.dc.html y cobros/<fila>.jpg. FK_SOLO=fila,fila repite solo esas fotos. Se sube como dice docs/relevo/lienzo-al-dia.md. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { levantarServidor } from '../../../scripts/capturas.mjs';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';

const sale = path.resolve(process.argv[2]);
const LETRA = '/_blob/0e66619a8cdf59660c3deef7cc9a995a';
const TEMAS = { claro: ['light', '#E9ECE6', '#17201D', '#4A554F'], oscuro: ['dark', '#0E1927', '#F3F7F5', '#CBD5DC'] };
const ANCHO = 393, HUECO = 56, LADO = 6 * ANCHO + 5 * HUECO + 96;

/* [pantalla, título, qué hace la persona y qué responde Finko, extras] */
const FILAS = [
  ['orden', 'Abrir Mis cuentas', [
    ['mis', 'Tiene cuentas de ahorros y corrientes', 'El bolsillo abierto es el que está viendo. Las pestañas separan sus cuentas. Efectivo sale en las dos.', { v: 'cuentas', corriente: {}, archivadas: 1 }],
    ['mis', 'Toca "Corrientes"', 'Ve solo las corrientes, y su efectivo.', { v: 'cuentas', corriente: {}, aCorriente: true, archivadas: 1 }],
    ['mis', 'Toca "Crédito"', 'Sus tarjetas y cuánto debe. Es prestado: no suma a su dinero.', { v: 'credito', bancos: true }],
    ['mis', 'Solo tiene cuentas de ahorros', 'El bolsillo de Crédito y las pestañas no salen: no hay nada que escoger.', { v: 'cuentas', sinTarjetas: true }],
    ['mis', 'Toca su efectivo', 'El billete sale completo de la billetera.', { v: 'cuentas', afuera: true }],
    ['mis', 'Celular muy pequeño', 'Nada se corta.', { v: 'cuentas', corriente: {}, w: 320, h: 900 }]]],
  ['sueldo', 'Saber cuándo le llega el sueldo', [
    ['mis', 'Falta un mes', 'La fila empieza en hoy. Unos puntos resumen los días de en medio.', { v: 'cuentas', pago: { faltan: 30 } }],
    ['mis', 'Faltan 3 días', 'En la última semana, la pila de billetes se corre un puesto cada día.', { v: 'cuentas', pago: { faltan: 3 } }],
    ['mis', 'Es mañana', 'Queda al lado de hoy.', { v: 'cuentas', pago: { faltan: 1 } }],
    ['mis', 'Es hoy', 'El billete sale de la correa, como de un cajero.', { v: 'cuentas', pago: { faltan: 0 } }],
    ['mis', 'Le pagan cada quincena', 'Muestra el pago más cercano.', { v: 'cuentas', pago: { faltan: 15, fecha: [2027, 0, 15], valor: 1300000, cada: 'El 15 y el 30' } }],
    ['mis', 'No tiene sueldo fijo', 'Ese espacio no sale.', { v: 'cuentas', pago: null }]]],
  ['billetes', 'El billete, según su efectivo', [
    ['mis', 'Menos de $10.000', 'La ballena del Pacífico.', { v: 'cuentas', efectivo: 7000 }],
    ['mis', 'De $10.000 a $19.999', 'La rama de café.', { v: 'cuentas', efectivo: 18000 }],
    ['mis', 'De $20.000 a $49.999', 'El sombrero vueltiao.', { v: 'cuentas', efectivo: 46000 }],
    ['mis', 'De $50.000 a $99.999', 'La orquídea.', { v: 'cuentas', efectivo: 80000 }],
    ['mis', '$100.000 o más', 'Las palmas del Cocora. Desde ahí ya no cambia.', { v: 'cuentas', efectivo: 350000 }],
    ['mis', 'No lleva efectivo', 'Se ve la billetera por dentro, vacía.', { v: 'cuentas', efectivo: 0 }]]],
  ['vacia', 'Sin cuentas, con una y con muchas', [
    ['mis', 'Todavía no tiene cuentas', 'La billetera vacía y un solo botón. Abre lo mismo que la primera vez: "¿Dónde tienes tu dinero?".', { v: 'cuentas', vacia: true, sinTarjetas: true, pago: null, ahorros: 0, nequi: 0, efectivo: 0 }],
    ['mis', 'Ya puso la primera', 'Sin sueldo fijo ni tarjetas, la pantalla queda limpia.', { v: 'cuentas', una: true, sinTarjetas: true, pago: null, efectivo: 0 }],
    ['mis', 'Tiene ocho cuentas', 'Montadas, para ver todas sin deslizar de más. Se toca una y se abre.', { v: 'cuentas', muchas: true, sinTarjetas: true, pago: null, efectivo: 0 }],
    ['mis', 'Celular muy pequeño, vacía', 'El botón se ve sin deslizar.', { v: 'cuentas', vacia: true, sinTarjetas: true, pago: null, ahorros: 0, nequi: 0, efectivo: 0, w: 320, h: 568 }]]],
  ['fechas', 'Abrir la tarjeta', [
    ['mis', 'Abre su tarjeta', 'Lo que se mira seguido: cuánto pagar, hasta cuándo, cuánto debe y cuánto cupo le queda.'],
    ['mis', 'Toca "Mi tarjeta"', 'Todo lo demás de esa tarjeta y, al final, qué le cobran.', { cara: 1 }],
    ['fechas', 'Toca "Fecha de corte"', 'Una ventana corta explica las dos fechas.'],
    ['mis', 'No pagó a tiempo', 'Dice qué día venció, en rojo.', { vencida: true }],
    ['mis', 'Celular muy pequeño', 'Cada dato cabe en su lugar.', { w: 320 }],
    ['mis', 'Celular muy pequeño, "Mi tarjeta"', 'Los cuatro datos caben sin cortarse.', { w: 320, cara: 1 }]]],
  ['billetera', 'Tarjetas de varios bancos, con Pagar deuda y Ver compras', [
    ['mis', 'Tiene tres tarjetas', 'Montadas en la misma billetera. Cada una dice cuánto debe.', { bancos: true, cerrada: true, baja: true }],
    ['mis', 'Abre la de Davivienda', 'Sale con sus puntas redondas, por detrás de la siguiente.', { bancos: true, abre: 0, baja: true }],
    ['pagar', 'Toca "Pagar deuda"', 'Con varias tarjetas, pregunta cuál. Con una sola, sigue directo.', { bancos: true, cerrada: true }],
    ['compras', 'Toca "Ver compras"', 'Pregunta de cuál. Después abre Movimientos solo con lo de esa tarjeta.', { bancos: true, cerrada: true }],
    ['mis', 'Celular muy pequeño', 'Las tres y la billetera caben sin cortarse.', { bancos: true, cerrada: true, w: 320, baja: true }],
    ['mis', 'Celular muy pequeño, abierta', 'Cada dato cabe en su lugar.', { bancos: true, abre: 1, w: 320, baja: true }]]],
  ['aviso', 'Completar sus datos y saber que está por vencer', [
    ['mis', 'Le faltan datos', 'El botón dice cuántos faltan. Cada dato vacío se toca y se agrega.', { cara: 1, cuota: null, corte: null, vence: false }],
    ['vence', 'Escribe cuándo vence', 'Toca "Agrégalo", si quiere. Nunca se piden los números de la tarjeta.'],
    ['ini', 'Un mes antes', 'Sale en Inicio, en Pendientes. Se ve al abrir Finko: cerrado no puede avisar.'],
    ['nueva', 'Toca "Ya la tengo"', 'Escribe la fecha de la nueva y el aviso se va.'],
    ['mis', 'Dos tarjetas del mismo banco', 'Las distingue el nombre que la persona les puso.', { dos: true, cerrada: true }],
    ['mis', 'Abre una de las dos', 'Los dos botones van en la tarjeta que abrió, con su color.', { dos: true, abre: 1 }]]],
  ['cuentas', 'Abrir una cuenta de ahorros o corriente', [
    ['mis', 'Abre su cuenta de ahorros', 'En "Mi dinero", cuánto tiene y su llave.', { corriente: {}, cuenta: 2, llaves: 1, gmf: true, recibe: 'Tu sueldo' }],
    ['mis', 'Toca "Mi cuenta"', 'Lo que cobra el banco y si ahí le pagan.', { corriente: {}, cuenta: 2, cara: 1, gmf: true, recibe: 'Tu sueldo' }],
    ['mis', 'Falta un dato', 'Lo dice el botón. Toca "¿Es exenta?" y responde. Ya no hay un cuadro aparte.', { corriente: {}, cuenta: 2, cara: 1 }],
    ['mis', 'Una cuenta corriente', 'Suma el sobregiro: lo que el banco le presta si se acaba el dinero.', { corriente: {}, cuenta: 1, cara: 1 }],
    ['mis', 'Está usando el sobregiro', 'Tiene $0 y dice cuánto debe. Es prestado: no suma a su dinero.', { corriente: { saldo: 0, usado: 80000 }, cuenta: 1, llaves: 1 }],
    ['mis', 'Celular muy pequeño', 'Los datos caben sin cortarse.', { corriente: {}, cuenta: 1, cara: 1, w: 320 }]]],
  ['cobra', '¿Qué me cobra esta cuenta?', [
    ['A', 'Toca "¿Qué me cobra?" en "Mi cuenta"', 'Escoge lo que hace. La cuenta corriente suma "Gasto más de lo que tengo".', {}],
    ['A-tener', 'Solo la tiene abierta', 'Lo que cuesta al año, si se la cobran.', {}],
    ['A-cajero', 'Usa el cajero de otro banco', 'Cuánto sale de verdad de su cuenta.', {}],
    ['A-enviar', 'Envía a otro banco', 'Le dice cómo hacerlo gratis.', {}],
    ['A-gmf', 'Sale dinero de su cuenta', 'El 4x1000 y cuándo no se paga.', {}],
    ['A-sobre', 'Gasta más de lo que tiene', 'Solo en la cuenta corriente.', { corriente: {} }]]],
  ['cobra2', '¿Qué me cobra esta cuenta? Saber más y casos extremos', [
    ['A--corriente', 'La lista de una cuenta corriente', 'Las cinco, sin deslizar.', { corriente: {} }],
    ['A-cajero-mas', 'Saber más del cajero', 'Cuándo no le pueden cobrar.', {}],
    ['A-enviar-mas', 'Saber más del envío', 'Cómo no pagarlo.', {}],
    ['A--corriente', 'Celular muy pequeño', 'La lista completa cabe.', { corriente: {}, w: 320, h: 568 }],
    ['A-cajero-mas', 'Celular muy pequeño, saber más', 'El texto más largo.', { w: 320, h: 568 }],
    ['A-enviar', 'Letra al 130 %', 'Nada se corta.', { letra: 130 }]]],
  ['sobre', 'Usar el sobregiro', [
    ['S-usar', 'Gasta más de lo que tiene', 'Finko muestra cuánto le prestaría el banco y si le alcanza en otra cuenta. No guarda nada hasta que escoja.', { corriente: { saldo: 40000 } }],
    ['S-pasa', 'Ni con el sobregiro alcanza', 'Dice cuánto falta y no deja pasar de ese máximo.', { corriente: { saldo: 40000 } }],
    ['S-inicio', 'Lo debe', 'Inicio se lo recuerda. Mira solo el aviso: lo demás es la app de hoy.', { corriente: { saldo: 0, usado: 80000 } }],
    ['S-deudas', 'Abre Deudas', 'El sobregiro sale solo en su lista. Mira solo ese renglón.', { corriente: { saldo: 0, usado: 80000 } }],
    ['S-detalle', 'Toca el sobregiro', 'Cuánto debe, cuánto le queda y cómo pagarlo.', { corriente: { saldo: 0, usado: 80000 } }],
    ['S-entra', 'Le entra dinero a esa cuenta', 'Primero paga el sobregiro. Lo que sobra es suyo.', { corriente: { saldo: 420000 } }]]],
  ['sobre2', 'Usar el sobregiro, en otros celulares', [
    ['S-usar', 'Celular muy pequeño', 'Los dos botones se ven sin deslizar.', { corriente: { saldo: 40000 }, w: 320, h: 568 }],
    ['S-inicio', 'Celular pequeño', 'El aviso no se corta.', { corriente: { saldo: 0, usado: 80000 }, w: 360, h: 740 }],
    ['S-deudas', 'Celular muy pequeño, en Deudas', 'El nombre y el valor caben.', { corriente: { saldo: 0, usado: 80000 }, w: 320, h: 640 }],
    ['S-detalle', 'Letra al 130 %', 'Nada se corta.', { corriente: { saldo: 0, usado: 80000 }, letra: 130 }]]],
  ['llega', 'Le llega el sueldo que esperaba', [
    ['I-ficha', 'Toca "Tu sueldo fijo"', 'Cuánto, cada cuánto y a qué cuenta. Si le llegó antes, lo marca aquí.', { v: 'cuentas', pago: { faltan: 3 } }],
    ['I-hoy', 'Lo toca el día de pago', 'Finko no lo da por hecho: pregunta. Si pasa el día y no contesta, sigue preguntando.', { v: 'cuentas', pago: { faltan: 0 } }],
    ['mis', 'Responde "Sí, completo"', 'Sube su cuenta y el total. La correa pasa al próximo sueldo. Se puede deshacer.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000, aviso: ['Te llegó el sueldo', 'Ahora hay $3.950.000', 'Bancolombia'] }],
    ['I-otro', 'Le llegó otro valor', 'Lo escribe y dice si cambió para siempre.', { v: 'cuentas', pago: { faltan: 0 } }],
    ['mis', 'Le llegó menos', 'Se anota lo que de verdad llegó. El próximo sigue igual.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3800000, aviso: ['Te llegó el sueldo', 'Ahora hay $3.800.000', 'Bancolombia'] }],
    ['I-hoy', 'Celular muy pequeño', 'Las tres respuestas se ven sin deslizar.', { v: 'cuentas', pago: { faltan: 0 }, w: 320, h: 568 }]]],
  ['nuevo', 'Anota un ingreso con el +', [
    ['I-mas', 'Toca el + en Mis cuentas', 'Escoge qué anota. El valor y la cuenta se llenan en Registrar, como en Gasté.', { v: 'cuentas', pago: null }],
    ['I-cada', 'Ya escribió cuánto y a dónde', 'Lo único nuevo: cada cuánto le llega.', { v: 'cuentas', pago: null }],
    ['mis', 'Responde "Solo esta vez"', 'Una venta o un regalo: sube la cuenta y nada más.', { v: 'cuentas', pago: null, nequi: 670000, aviso: ['Te llegaron $250.000', 'Ahora hay $670.000', 'Nequi'] }],
    ['I-dia', 'Responde "Cada mes"', 'Pregunta el día. El que se usó va de primero.', { v: 'cuentas', pago: null }],
    ['mis', 'Queda su sueldo fijo', 'Aparece la correa con el próximo.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000 }],
    ['I-cada', 'Celular muy pequeño', 'Las cinco respuestas caben.', { v: 'cuentas', pago: null, w: 320, h: 568 }]]],
  ['historial', 'Buscar cuándo le pagaron', [
    ['mis', 'Toca "Me llegó"', 'Ve la semana: cada día de pago lleva su billete, y debajo sale quién le pagó. La cámara dice cuáles tienen foto.', { v: 'ingresos' }],
    ['mis', 'Toca la flecha', 'Pasa a la semana anterior. Deslizar hace lo mismo.', { v: 'ingresos', ingresos: 'antes' }],
    ['mis', 'Toca "Esta semana"', 'Se abre el mes completo. Las flechas cambian de mes.', { v: 'ingresos', ingresos: 'mes' }],
    ['mis', 'Toca el 10', 'Vuelve a esa semana y deja solo lo de ese día. Si lo toca otra vez, sale todo.', { v: 'ingresos', ingresos: 'undia' }],
    ['mis', 'Busca "Marta"', 'Todas las veces que le pagó, de cualquier mes, y cuánto suman.', { v: 'ingresos', ingresos: 'busca' }],
    ['mis', 'Busca algo que no está', 'Lo dice y propone otra palabra.', { v: 'ingresos', ingresos: 'nada' }]]],
  ['historial2', 'Abrir un pago y guardar su foto', [
    ['H-sin', 'Toca un pago', 'Su factura. Puede agregar la foto de la consignación, ese día o después.', { v: 'ingresos' }],
    ['H-recibo', 'Ya tiene la foto', 'Queda pegada a su factura.', { v: 'ingresos' }],
    ['H-foto', 'Toca la foto', 'Se ve completa. Se puede descargar o quitar.', { v: 'ingresos' }],
    ['mis', 'Tiene sueldo y un extra', 'Los dos quedan en su día. La correa del sueldo sigue en Cuentas.', { v: 'ingresos', ingresos: 'sueldo' }],
    ['mis', 'Una semana sin pagos', 'Lo dice y muestra lo último que llegó.', { v: 'ingresos', ingresos: 'quieta' }],
    ['mis', 'Su primer ingreso', 'Ahí aparece el bolsillo. Con un solo pago, el buscador no sale.', { v: 'ingresos', ingresos: 'primero', sinTarjetas: true }]]],
  ['historial3', 'Otras personas y otros celulares', [
    ['mis', 'No tiene sueldo ni tarjetas', 'Quedan dos bolsillos. Lo que le llega está en el suyo.', { v: 'cuentas', sinTarjetas: true, pago: null }],
    ['mis', 'Nombres largos y valores altos', 'El nombre baja de renglón y el valor sale completo.', { v: 'ingresos', ingresos: 'largo' }],
    ['mis', 'Un mes de seis semanas', 'También cabe sin deslizar.', { v: 'ingresos', ingresos: 'agosto' }],
    ['mis', 'Celular muy pequeño', 'Los tres bolsillos y los siete días caben.', { v: 'ingresos', w: 320, h: 640 }],
    ['mis', 'Celular muy pequeño, el mes', 'Los días siguen fáciles de tocar.', { v: 'ingresos', ingresos: 'mes', w: 320, h: 700 }],
    ['mis', 'Letra al 130 %', 'Nada se corta.', { v: 'ingresos', letra: 130 }]]],
  ['prueba', 'Abajo', ['linea', 'undiaz', 'papeles'].map((ingresos) => ['mis', '', '', { v: 'ingresos', ingresos, h: 873 }])],
  ['prueba2', 'Billetes', ['b1', 'b2', 'b3'].map((ingresos) => ['mis', '', '', { v: 'ingresos', ingresos, h: 760 }])],
  ['dos', 'Tiene dos ingresos fijos', [
    ['mis', 'Da clases y tiene un sueldo', 'La correa muestra el que llega primero. El otro, en una línea.', { v: 'cuentas', pago: { faltan: 5, fecha: [2027, 0, 5], valor: 700000, cada: 'Cada mes, el día 5', nombre: 'Tus clases', otro: 'También tu sueldo, el 30' } }],
    ['D', 'Toca la correa', 'Ve los dos y cuánto suman al mes. Toca uno para cambiarlo.', { v: 'cuentas', pago: { faltan: 5, fecha: [2027, 0, 5], valor: 700000, cada: 'Cada mes, el día 5', nombre: 'Tus clases', otro: 'También tu sueldo, el 30' } }],
    ['mis', 'Celular muy pequeño', 'Nada se corta.', { v: 'cuentas', pago: { faltan: 5, fecha: [2027, 0, 5], valor: 700000, cada: 'Cada mes, el día 5', nombre: 'Tus clases', otro: 'También tu sueldo, el 30' }, w: 320, h: 900 }]]],
  ['mueve', 'Transferir y retirar', [
    ['T-que', 'Toca "Transferir"', 'Cada respuesta va a su lugar: otra cuenta, un gasto o Me deben. Cuánto y a dónde se escribe en Registrar.', { v: 'cuentas' }],
    ['T-falta', 'No le alcanza', 'Dice cuánto falta y ofrece pasar lo que sí tiene.', { v: 'cuentas' }],
    ['mis', 'Pasó $200.000 a otra cuenta', 'Baja una y sube la otra. El total no cambia.', { v: 'cuentas', nequi: 220000, ahorros: 1550000, aviso: ['Pasaste $200.000', 'De Nequi a Bancolombia'] }],
    ['T-cajero', 'Toca "Retirar"', 'Ya escribió cuánto. Lo único que falta es si le cobraron.', { v: 'cuentas' }],
    ['mis', 'El cajero le cobró $7.000', 'El efectivo sube $100.000 y la cuenta baja $107.000.', { v: 'cuentas', ahorros: 1243000, efectivo: 180000, aviso: ['Sacaste $100.000', 'El cajero cobró $7.000', 'Bancolombia'] }],
    ['T-falta', 'Celular muy pequeño', 'Los dos botones se ven sin deslizar.', { v: 'cuentas', w: 320, h: 568 }]]],
  ['avanzado', 'Lo que suma Avanzado', [
    ['mis', 'Baja hasta el final', 'Dos líneas más. En Principiante e Intermedio no salen.', { v: 'cuentas', nivel: 'avanzado', avanzado: true, fondo: true }],
    ['E-parte', 'Toca la primera', 'Cuánto hay en cada lugar y qué parte es.', { v: 'cuentas', nivel: 'avanzado', avanzado: true }],
    ['E-cobros', 'Toca la segunda', 'Lo que se le fue en cobros, y cuál pesa más.', { v: 'cuentas', nivel: 'avanzado', avanzado: true }],
    ['E-cobros', 'Celular muy pequeño', 'El total y el botón se ven sin deslizar.', { v: 'cuentas', nivel: 'avanzado', avanzado: true, w: 320, h: 568 }]]],
  ['reparte', 'Repartir lo que llegó', [
    ['mis', 'Confirma que le llegó el sueldo', 'El aviso ofrece repartirlo. Si no quiere, lo deja pasar.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000, aviso: ['Te llegó el sueldo', 'Ahora hay $3.950.000', 'Bancolombia', 'Repartirlo'] }],
    ['R-plan', 'Toca "Repartirlo"', 'Ya viene hecho con sus pagos. Acepta o cambia lo que guarda.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000 }],
    ['R-cuanto', 'Quiere guardar otro valor', 'Cuatro valores que sí le alcanzan, u otro.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000 }],
    ['R-para', 'Escoge para qué', 'Lo que ya tiene en Ahorro, con lo que le falta a cada uno.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000 }],
    ['R-falta', 'El sueldo no alcanza', 'No sugiere guardar: ayuda a ordenar los pagos.', { v: 'cuentas', pago: { faltan: 30 }, ahorros: 3950000 }],
    ['R-plan', 'Celular muy pequeño', 'Los dos botones se ven sin deslizar.', { v: 'cuentas', pago: { faltan: 30 }, w: 320, h: 568 }]]],
  ['corrige', 'Lo de Finko no coincide con el banco', [
    ['mis', 'Abre su cuenta', 'El lápiz dice que el valor se puede corregir.', { cuenta: 1, llaves: 1, gmf: true }],
    ['K-saldo', 'Toca el valor', 'Escribe lo que ve en su banco.', { v: 'cuentas' }],
    ['K-menos', 'Hay menos', 'Si sabe qué fue, queda anotado. Si no, se corrige y ya.', { v: 'cuentas' }],
    ['K-mas', 'Hay más', 'Lo mismo, al revés.', { v: 'cuentas' }],
    ['mis', 'Quedó corregido', 'Se puede deshacer.', { v: 'cuentas', ahorros: 1300000, aviso: ['Corregiste Bancolombia', 'Ahora hay $1.300.000', 'Bancolombia'] }],
    ['K-menos', 'Celular muy pequeño', 'Las tres respuestas caben.', { v: 'cuentas', w: 320, h: 568 }]]],
  ['archiva', 'Dejar de usar una cuenta', [
    ['mis', 'Abre "Mi cuenta"', 'Al final, "Ya no la uso".', { cuenta: 1, cara: 1, gmf: true, recibe: 'Tu sueldo' }],
    ['K-archivar', 'La cuenta tiene dinero', 'Pregunta qué pasó con él, para que el total no quede mal.', { v: 'cuentas' }],
    ['K-cero', 'La cuenta está en cero', 'Solo confirma.', { v: 'cuentas', nequi: 0 }],
    ['mis', 'Ya no la usa', 'Sale de la billetera. Abajo dice cuántas hay.', { v: 'cuentas', soloBanco: true, archivadas: 1, aviso: ['Dejaste de usar Nequi', 'Ya no suma a tu dinero', 'Nequi'] }],
    ['K-archivadas', 'Toca esa línea', 'Vuelve a usar la que quiera.', { v: 'cuentas', soloBanco: true, archivadas: 2 }],
    ['K-archivar', 'Celular muy pequeño', 'Las respuestas caben.', { v: 'cuentas', w: 320, h: 568 }]]],
  ['crear', 'Lo que se pregunta al crear una cuenta', [
    ['recibe', '¿Aquí le pagan?', 'Si dice que sí, al guardar Finko le ofrece anotar ese ingreso.', { cerrada: true }],
    ['exenta', 'Si es de ahorros', 'Tres respuestas y ninguna viene puesta. La ayuda sale si dijo que ahí le pagan.', { cerrada: true }],
    ['mis', 'Toca "No sé, lo miro después"', 'Queda "¿Es exenta?" en su cuenta. Mientras tanto, Finko no le descuenta el 4x1000.', { cuenta: 1, cara: 1 }],
    ['tienesobregiro', 'Si es corriente', 'Pregunta por el sobregiro. Si dice que sí, escribe cuánto.', { cerrada: true }]]],
  ['llave', 'Tener la llave de Bre-B a la mano', [
    ['mis', 'Abre su cuenta', 'La llave sale tapada en parte.', { cuenta: 0, llaves: 1 }],
    ['mis', 'Toca "Copiar"', 'Queda lista para pegarla en un mensaje.', { cuenta: 0, llaves: 1, toca: '.tj .zz-copia' }],
    ['mis', 'Toca la llave', 'Se ve completa.', { cuenta: 0, llaves: 1, toca: '.tj .zz-ver' }],
    ['mis', 'Todavía no la ha puesto', 'Toca "Agrégala" si quiere tenerla ahí.', { cuenta: 1 }],
    ['mis', 'Tiene varias llaves', 'Sale la primera. Las demás, al abrir la cuenta.', { cuenta: 1, llaves: 3 }],
    ['mis', 'Celular muy pequeño', 'La llave y "Copiar" caben juntos.', { cuenta: 0, llaves: 1, w: 320 }]]],
  ['signos', 'Los signos de pregunta, según su nivel', [
    ['mis', 'Principiante, "Mi pago"', 'Lleva signo toda palabra que no se usa a diario.', { nivel: 'principiante' }],
    ['mis', 'Principiante, "Mi tarjeta"', 'Fecha de corte y cuota de manejo.', { nivel: 'principiante', cara: 1 }],
    ['mis', 'Principiante, su cuenta', '4x1000 y cuota de manejo. En "Mi dinero", la llave.', { nivel: 'principiante', cuenta: 0, cara: 1 }],
    ['mis', 'Intermedio', 'Solo las que más se confunden: fecha de corte y, en sus cuentas, 4x1000.', { cara: 1 }],
    ['mis', 'Avanzado', 'Ninguno: ya las conoce y no le estorban.', { nivel: 'avanzado', cara: 1 }],
    ['mis', 'Principiante, celular muy pequeño', 'Cada signo cabe al lado de su palabra.', { nivel: 'principiante', cara: 1, w: 320 }]]],
  ['palabras', 'Tocar un signo de pregunta', [
    ['cupo', 'Cupo', 'Qué es, con los números de su tarjeta.', { nivel: 'principiante' }],
    ['sobregiro', 'Sobregiro', 'Es un préstamo, no su dinero.', { nivel: 'principiante' }],
    ['gmf', '4x1000', 'Qué es y cuánto le quitan en un ejemplo.', { nivel: 'principiante' }],
    ['llave', 'Llave de Bre-B', 'Qué es, cuál puede ser y qué nunca debe dar.', { nivel: 'principiante' }],
    ['manejo', 'Cuota de manejo de la cuenta', 'Una frase. La de la tarjeta trae su ejemplo, en el cuadro de abajo.', { nivel: 'principiante' }]]],
  ['cuota', 'Poner la cuota de manejo', [
    ['mis', 'La tarjeta, sin ese dato', 'Laura toca "Agrégala", en Cuota de manejo.', { cuota: null, cara: 1 }],
    ['cual', '¿Cuál tarjeta tienes?', 'Toca Clásica. Si no sabe o es otra, escribe el valor.'],
    ['confirma', 'Finko sugiere y Laura confirma', 'Compara con su extracto. Nada se guarda hasta que ella responda.'],
    ['mis', 'Toca "Sí, me cobran eso"', 'El valor queda en su tarjeta.', { cara: 1 }],
    ['otro', 'Toca "Es otro valor"', 'DISEÑO ANTERIOR: es la ventana de hoy en la app. Ahí escribe el valor.', { cuota: null, cara: 1 }],
    ['mis', 'Toca "No me la cobran"', 'La tarjeta dice "No cobra".', { cuota: 0, cara: 1 }]]],
  ['cobros', 'Entender un cobro', [
    ['C', 'Toca "¿Qué me cobra esta tarjeta?"', 'Está en "Mi tarjeta". Escoge lo que hace, sin saber cómo se llama el cobro.'],
    ['C-manejo', 'No usa la tarjeta', 'Una frase y un ejemplo con la suma.'],
    ['C-interes', 'Paga a cuotas', 'Ve cuánto paga de más.'],
    ['C-moneda', 'Compra en dólares', 'Ve cuánto le suman por pasarla a pesos.'],
    ['C-avance', 'Pasa dinero a su cuenta', 'Ve que es un préstamo, no su dinero.'],
    ['C-seguro', 'Le pasa algo grave', 'Ve qué cubre el seguro y quién recibe el dinero.']]],
  ['mas', 'Toca "Saber más"', [
    ['C-manejo-mas', 'Cuota de manejo', 'El texto completo que aprobó Esteban.'],
    ['C-interes-mas', 'Intereses', 'Cuándo los cobran y qué pasa si se atrasa.'],
    ['C-moneda-mas', 'Comprar en otra moneda', 'También pasa comprando desde Colombia.'],
    ['C-avance-mas', 'Pasar dinero a tu cuenta', 'Qué es un avance y qué preguntar antes.'],
    ['C-seguro-mas', 'Seguro de vida deudor', 'Qué cubre y qué no hace.']]],
  ['otros', 'En Avanzado, y en otros celulares', [
    ['V', 'Avanzado', 'Ve sus valores y cuánto le cuesta la tarjeta en un año.'],
    ['C', 'Celular muy pequeño', 'La lista cabe completa.', { w: 320, h: 568 }],
    ['C-interes', 'Celular muy pequeño, un ejemplo', 'Cabe con sus dos botones.', { w: 320, h: 568 }],
    ['C-seguro-mas', 'Celular muy pequeño, "Saber más"', 'El texto se desliza y el botón siempre se ve.', { w: 320, h: 568 }],
    ['C', 'Letra grande', 'La lista crece y sigue cabiendo.', { letra: 130 }],
    ['C-seguro', 'Letra grande, un ejemplo', 'Ninguna cifra se corta.', { letra: 130 }]]],
];
/* Tres cuadros: el lienzo no dibuja más de 8.000 px de alto. */
const TABLEROS = [
  { archivo: 'Q-orden.dc.html', orden: ['oscuro', 'claro'], titulo: 'Mis cuentas', filas: ['orden', 'sueldo', 'billetes', 'vacia'], encontre: [
    ['Agregar una cuenta sale de aquí.', 'Se crea desde el +, como lo demás. Falta que el + pida el cupo de una tarjeta y el sueldo.'],
    ['El color del billete no avisa nada.', 'Cambia según cuánto efectivo hay. No dice qué billetes lleva.'],
    ['Con varias cuentas, la fecha del sueldo queda abajo.', 'Hay que deslizar un poco para verla.']] },
  /* Oscuro primero: alguien lo dejó así a mano en el lienzo el 2026-12-30. */
  { archivo: 'Q-tarjeta.dc.html', orden: ['oscuro', 'claro'], titulo: 'La tarjeta de crédito', filas: ['fechas', 'billetera', 'aviso', 'signos'], encontre: [
    ['La privacidad debe decirlo.', 'Con cuenta de Finko, la llave y cuándo vence la tarjeta también quedan en la nube. Falta escribirlo en Privacidad.'],
    ['El aviso solo se ve en Inicio.', 'Con la app cerrada, Finko no puede avisar.'], ['Los íconos de Pagar deuda y Ver compras son propuesta.', 'También, que una tarjeta vencida lo diga en rojo sobre blanco.']] },
  { archivo: 'Q-cuentas.dc.html', orden: ['oscuro', 'claro'], titulo: 'Tus cuentas y tu llave', filas: ['cuentas', 'cobra', 'cobra2', 'crear', 'llave'], encontre: [
    ['Los cobros de la cuenta son ejemplos.', 'Las cifras son inventadas. Cada banco cobra distinto y según el plan, así que Finko explica y no pone un valor.']] },
  /* Aparte: el lienzo solo dibuja 8.000 de alto por cuadro. */
  { archivo: 'Q-sobregiro.dc.html', orden: ['oscuro', 'claro'], titulo: 'El sobregiro en las demás pantallas', filas: ['sobre', 'sobre2'], encontre: [
    ['Hoy Finko no deja gastar más de lo que hay.', 'Esto solo cambia en una cuenta corriente con sobregiro. Las demás siguen igual.'],
    ['El botón verde es la otra cuenta.', 'Usar el sobregiro endeuda, así que va de segundo.'],
    ['Finko no dice cuánto cobra.', 'Cada banco pone sus intereses. La persona los anota si se los cobran.']] },
  { archivo: 'Q-llego.dc.html', orden: ['oscuro', 'claro'], titulo: 'El bolsillo "Me llegó"', filas: ['historial', 'historial2', 'historial3'], encontre: [
    ['"Me llegó" solo guarda lo que entra.', 'Lo que entra y lo que sale, junto, sigue en Movimientos. Los dos leen lo mismo: nada se anota dos veces.'],
    ['La foto queda solo en ese celular.', 'No va a la nube ni a la copia de seguridad. Si cambia de celular, no la tendrá.']] },
  { archivo: 'Q-ingreso.dc.html', orden: ['oscuro', 'claro'], titulo: 'Cuando te llega dinero', filas: ['llega', 'nuevo', 'dos'], encontre: [
    ['Finko nunca suma el sueldo solo.', 'Pregunta si llegó. Si lo sumara sin preguntar, el total podría ser mentira.'],
    ['Cuánto y a dónde se escriben en Registrar.', 'Ese dibujo lo lleva la cuenta de Carlos Mario. Aquí solo va lo que falta: cada cuánto y qué día.'],
    ['Repartir va en el cuadro que sigue.', 'Se ofrece en el aviso, al confirmar que el sueldo llegó.']] },
  { archivo: 'Q-manejar.dc.html', orden: ['oscuro', 'claro'], titulo: 'Mover, repartir, corregir y dejar de usar', filas: ['mueve', 'reparte', 'corrige', 'archiva', 'avanzado'], encontre: [
    ['Repartir ya viene hecho.', 'Hoy parece un formulario. Aquí Finko propone con sus pagos y la persona solo cambia lo que guarda.'],
    ['Finko no mueve el dinero del banco.', 'Repartir es un plan. Pagar y pasar el dinero lo hace la persona.'],
    ['"Archivar" pasa a "Ya no la uso".', 'Se entiende mejor. Eliminar para siempre queda adentro de esa lista, con su confirmación.']] },
  { archivo: 'Q-cobros.dc.html', titulo: 'Los cobros de la tarjeta', filas: ['palabras', 'cuota', 'cobros', 'mas', 'otros'], encontre: [
    ['Se sugiere lo que cambia rara vez.', 'La cuota de manejo, con su fecha, y la persona confirma. En los bancos sin valor comprobado, ella la escribe.'],
    ['Los demás valores son inventados.', 'Solo es real la cuota de Bancolombia Clásica. Los de otros bancos esperan tu visto.']] },
];

/* Se corre desde una copia con el PR 309 encima, mientras no esté en la app: de ahí sale el aviso nuevo (ADR 391, D6 a D9). */
const servidor = await levantarServidor();
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/* El tema de noche escogido, "Azul y piedra", mientras no esté en la app: FK_NOCHE es su hoja (styles/oscuro.css, del PR 333, dentro de @layer aspecto). */
const NOCHE = process.env.FK_NOCHE ? await readFile(process.env.FK_NOCHE, 'utf8') : '';

/* Las preguntas que salen sobre las cuentas y no sobre las tarjetas. */
const CUENTAS = ['recibe', 'exenta', 'tienesobregiro', 'llave', 'gmf', 'sobregiro', 'manejo'];
async function foto(tema, [id, , , { cuota = 32900, w = 393, h = 852, letra = 100, dos = false, bancos = false, baja = false, cerrada = false, vencida = false, cuenta = -1, llaves = 0, toca = '', cara = 0, abre = 0, corte = 20, vence = true, corriente = null, gmf, recibe, nivel = 'intermedio', v = '', aCorriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0, sinTarjetas = false, ahorros = 1350000, nequi = 420000, aviso = null, vacia = false, una = false, muchas = false, soloBanco = false, avanzado = false, fondo = false, ingresos = vacia || una ? null : 'dia' } = {}]) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await c.newPage();
  const S = id[0] === 'S' && id !== 'S-entra', deudaS = ['S-inicio', 'S-deudas', 'S-detalle'].includes(id);
  const conLlave = (i) => (i === cuenta && llaves ? { datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }, { tipo: 'Correo', valor: 'laura@ejemplo.com' }, { tipo: 'Alfanumérica', valor: '@laura123' }].slice(0, llaves) } } : {});
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: id === 'V' ? 'avanzado' : nivel, tema },
    cuentas: [...(muchas ? [['Davivienda', 'Ahorros', 640000], ['Banco de Bogotá', 'Ahorros', 210000], ['BBVA', 'Ahorros', 95000], ['Daviplata', 'billetera', 60000], ['Banco de Occidente', 'Ahorros', 480000], ['Banco Popular', 'Ahorros', 35000]].map(([b, t, saldo], i) => ({ id: `m${i}`, nombre: b, banco: b, tipo: t, saldo, activa: true, sinCuotaManejo: true })) : []), ...(una || soloBanco || vacia ? [] : [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: nequi, activa: true, ...conLlave(0) }]), ...(corriente ? [{ id: 'c3', nombre: 'Banco de Bogotá', banco: 'Banco de Bogotá', tipo: 'Corriente', saldo: 860000, activa: true, sinCuotaManejo: true, sobregiro: 500000, ...corriente, ...conLlave(1) }] : []), { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: ahorros, activa: true, sinCuotaManejo: true, exenta4x1000: gmf, recibe, ...conLlave(corriente ? 2 : 1) }],
    compromisos: S ? (deudaS ? [{ id: 'sg', tipo: 'deuda', subtipo: 'entidad', categoria: 'Libre inversión', descripcion: 'Sobregiro Banco de Bogotá', acreedor: 'Banco de Bogotá', montoTotal: 80000, saldoTotal: 80000, valorCuota: 80000, cuotaMensual: 80000, monto: 80000, diaPago: 2, frecuencia: 'Mensual', activo: true, tasa: 0, fechaCreacion: '2026-12-20' }] : []) : sinTarjetas ? [] : [...(bancos ? [['t3', 'Davivienda', 3000000, 85000, 620000], ['t4', 'Banco de Bogotá', 5000000, 310000, 2150000]].map(([i, b, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: b, acreedor: b, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 12, diaCorte: 22, frecuencia: 'Mensual', activo: true, tasa: 2.1, fechaCreacion: '2026-12-20' })) : []), ...(dos ? [{ id: 't2', tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: 'Bancolombia viajes', acreedor: 'Bancolombia', cupoTotal: 2000000, saldoTotal: 350000, valorCuota: 80000, monto: 80000, diaPago: 15, diaCorte: 25, frecuencia: 'Mensual', activo: true, tasa: 2.1 }] : []), { id: 't1', tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', acreedor: 'Bancolombia', cupoTotal: 4000000, saldoTotal: 710000, valorCuota: 162000, cuotaMensual: 162000, monto: 162000, diaPago: id === 'ini' ? 2 : vencida ? 15 : 10, diaCorte: vencida ? 25 : corte, frecuencia: 'Mensual', activo: true, tasa: 2.1, fechaCreacion: '2026-11-25', ...(cuota === null ? {} : { cuotaManejo: cuota }) }],
    gastos: vencida || S ? [] : [{ id: 'pg', compromisoId: 't1', categoria: 'Deudas', descripcion: 'Tarjeta Bancolombia', monto: 162000, fecha: id === 'ini' ? '2026-12-02' : '2026-12-10', cuentaId: 'c2' }] }));
  const ini = id === 'ini' || id === 'S-inicio';
  await p.goto(`${servidor.url}/#${ini ? 'dashboard' : deudaS ? 'deudas' : S ? 'gast' : 'tesoreria'}`);
  await p.waitForSelector(ini ? '.gru-cosa' : deudaS ? '#sec-compromisos.active #lista-compromisos' : S ? '#sec-gast.active' : '#sec-tesoreria.active');
  if (NOCHE && tema === 'dark') await p.addStyleTag({ content: NOCHE });
  if (letra > 100) await p.addStyleTag({ content: `html{font-size:${letra}%!important}` });
  await p.waitForTimeout(900);
  if (S && !deudaS) {
    await p.click('.nav-item--registrar');
    await p.click('.ent [data-action="apunte-escribir"]');
    for (const t of [...(id === 'S-usar' ? '120' : '700'), '000']) await p.click(`#mano-teclas [data-tecla="${t}"]`);
    await p.click('#mano-pie button');
    await p.click('.preg-rejilla [data-valor="Restaurantes"]');
    await p.waitForTimeout(500);
    await p.locator('#modal-mano button:visible', { hasText: 'Banco de Bogotá' }).last().click();
    await p.waitForTimeout(400);
  }
  if (S) await p.evaluate(async (i) => { const m = await import('/docs/relevo/cobros-diseno/pantallas.js'); if (i === 'S-inicio') m.avisarSobregiro(); if (i === 'S-deudas' || i === 'S-detalle') m.enDeudas(); if (i !== 'S-inicio' && i !== 'S-deudas') await m.encima(i); }, id);
  else if (ini) await p.evaluate(async () => (await import('/docs/relevo/cobros-diseno/pantallas.js')).avisar());
  else if (cuenta >= 0) await p.evaluate((i) => { const a = document.querySelectorAll('.cuenta-card:not(.cuenta-card--tarjeta)')[i]; if (!a.classList.contains('cuenta-card--abierta')) a.querySelector('.list-item__detalle').click(); }, cuenta);
  else if (v) await p.evaluate(() => document.querySelectorAll('.cuenta-card--abierta').forEach((x) => x.classList.remove('cuenta-card--abierta')));
  else if (!cerrada) await p.evaluate((i) => document.querySelectorAll('.cuenta-card--tarjeta .list-item__detalle')[i].click(), abre);
  await p.waitForTimeout(600);
  if (!vence) await p.evaluate(() => { document.documentElement.dataset.sinVence = '1'; });
  if (!ini && !S) await p.evaluate(async (i) => (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar(...i), [id === 'otro' ? 'mis' : id, { vista: v || (cuenta >= 0 || id[0] === 'A' || id[0] === 'S' || CUENTAS.includes(id) ? 'cuentas' : 'credito'), corriente: aCorriente || Boolean(corriente && cuenta === 1), efectivo, afuera, pago, archivadas, vacia, avanzado, ingresos }]);
  if (fondo) await p.evaluate(() => { const u = [...document.querySelectorAll('.or-mas')].at(-1); u.style.scrollMarginBottom = '130px'; u.scrollIntoView({ block: 'end', behavior: 'instant' }); });
  if (baja) await p.evaluate(() => { const b = [...document.querySelectorAll('.bols')].at(-1); b.style.scrollMarginBottom = '130px'; b.scrollIntoView({ block: 'end', behavior: 'instant' }); });
  if (cara) await p.evaluate(() => document.querySelector('.tj-bot button:last-child').click());
  if (id === 'otro') await p.evaluate(() => document.querySelector('.tj .cuenta-card__pide').click());
  if (aviso) await p.evaluate(async ([titulo, detalle, banco, enlace]) => (await import('/modules/ui/toast.js')).mostrarToast({ titulo, detalle, lugar: banco ? { banco } : null, accion: { texto: 'Deshacer', alTocar() {} }, enlace: enlace ? { texto: enlace, alTocar() {} } : null }), aviso);
  if (toca) await p.evaluate((s) => document.querySelector(s).click(), toca);
  await p.waitForTimeout(id === 'otro' || toca || aviso ? 1300 : 350);
  const src = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`;
  await c.close();
  return { src, w, h };
}

/* Una tira por fila, de día arriba y de noche abajo: el lienzo admite 512 archivos entre todas las cuentas. */
async function tira([clave, , pasos]) {
  const [dia, noche] = await Promise.all(Object.values(TEMAS).map(([t]) => Promise.all(pasos.map((x) => foto(t, x)))));
  const alto = Math.max(...dia.map((f) => f.h)) + 32, ancho = pasos.length * ANCHO + (pasos.length - 1) * HUECO + 32;
  const p = await nav.newPage({ viewport: { width: ancho, height: alto * 2 }, deviceScaleFactor: 1.5 });
  const banda = (fotos, fondo) => `<div style="box-sizing:border-box;height:${alto}px;padding:12px 16px;background:${fondo};display:flex;align-items:flex-start;gap:${HUECO}px">${fotos.map((f) => `<div style="flex:none;width:${ANCHO}px"><img src="${f.src}" style="display:block;width:${f.w}px;height:${f.h}px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`;
  await p.setContent(`<body style="margin:0">${banda(dia, TEMAS.claro[1])}${banda(noche, TEMAS.oscuro[1])}</body>`);
  await p.screenshot({ path: path.join(sale, 'cobros', `${clave}.jpg`), type: 'jpeg', quality: 80 });
  await p.close();
}

await mkdir(path.join(sale, 'cobros'), { recursive: true });
const medidas = (pasos) => ({ ancho: pasos.length * ANCHO + (pasos.length - 1) * HUECO + 32, alto: Math.max(...pasos.map((x) => x[3]?.h ?? 852)) + 32 });
const SOLO = process.env.FK_SOLO?.split(',');
for (const f of FILAS) if (!SOLO || SOLO.includes(f[0])) await tira(f);

const lado = (tema, { titulo: rotulo, filas: claves, encontre }) => {
  const [, fondo, tinta, apoyo] = TEMAS[tema];
  const col = (l) => `<div style="display: flex; gap: ${HUECO}px">${l.join('')}</div>`;
  const filas = FILAS.filter((f) => claves.includes(f[0])).map(([clave, titulo, pasos]) => {
    const m = medidas(pasos);
    return `<div style="margin-top: 56px; padding-top: 32px; border-top: 3px solid ${apoyo}; font-size: 48px; line-height: 60px; font-weight: 800">${esc(titulo)}</div>
${col(pasos.map((x) => `<div style="width: ${ANCHO}px; min-height: 92px; margin-bottom: 8px; display: flex; align-items: flex-end; font-size: 28px; line-height: 36px; font-weight: 700">${esc(x[1])}</div>`))}
<img src="cobros/${clave}.jpg" width="${m.ancho}" height="${m.alto}" alt="${esc(`${titulo}: ${pasos.map((x) => x[1]).join('; ')}`)}" style="display: block; width: ${m.ancho}px; height: ${m.alto}px; margin-left: -16px; object-fit: cover; object-position: ${tema === 'claro' ? 'top' : 'bottom'}">
${col(pasos.map((x) => `<div style="width: ${ANCHO}px; margin-top: 4px; font-size: 24px; line-height: 33px; color: ${apoyo}">${esc(x[2])}</div>`))}`;
  }).join('\n');
  return `<div style="box-sizing: border-box; width: ${LADO}px; padding: 48px; background: ${fondo}; color: ${tinta}; font-family: Onest, 'Helvetica Neue', Arial, sans-serif">
<div style="font-size: 88px; line-height: 104px; font-weight: 800">${rotulo}</div>
${filas}
<div style="margin-top: 56px; padding-top: 32px; border-top: 3px solid ${apoyo}; font-size: 48px; line-height: 60px; font-weight: 800">Qué encontré, para que decidas</div>
<div style="display: flex; gap: ${HUECO}px; margin-top: 20px">${encontre.map(([a, b]) => `<div style="flex: 1; padding: 24px 28px; border-radius: 24px; background: #F9DE9C; color: #573500; font-size: 28px; line-height: 38px"><b>${esc(a)}</b><br>${esc(b)}</div>`).join('')}</div>
</div>`;
};
for (const tablero of TABLEROS) {
const html = `<div style="display: flex; align-items: stretch; width: ${LADO * 2}px">${(tablero.orden ?? ['claro', 'oscuro']).map((t) => lado(t, tablero)).join('')}</div>`;
const regla = await nav.newPage();
await regla.goto(`${servidor.url}/index.html`);
await regla.setContent(`<base href="${servidor.url}/"><style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:400 800}body{margin:0}</style>${html}`);
await regla.evaluate(() => document.fonts.ready);
const h = await regla.evaluate(() => Math.ceil(document.body.querySelector('div').getBoundingClientRect().height));
await writeFile(path.join(sale, tablero.archivo), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>13 Mis cuentas · ${tablero.titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
@font-face{font-family:Onest;src:url(${LETRA}) format('woff2');font-weight:400 800;font-display:swap}
body{margin:0}
a{color:inherit}a:hover{color:inherit}
</style>
</helmet>
${html}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${LADO * 2},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
console.log(tablero.archivo, JSON.stringify({ w: LADO * 2, h }));
await regla.close();
}
await nav.close();
servidor.cerrar();
