# Qué está aprobado y dónde seguir

> **Una sola pregunta: qué aprobó el usuario en cada ventana, en qué va y qué sigue.** Es lo que se habló en los chats de las cuatro cuentas: nadie ve los de las demás.
> Se escribe **en el momento en que lo dice** ([METODO](METODO.md), sección 6). Lo que todavía no está en `main` lo muestra `pnpm run relevo`.
> NO contiene: las reglas de diseño ([DISENO](DISENO.md)), lo descartado para toda la app ([OBJETIVO](OBJETIVO.md), sección 4), quién trabaja en qué ([RELEVO](RELEVO.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 14 KB.
> Revisado: 2026-12-29.

**Cómo se lee.** El estado es uno de estos, en orden:

| Estado | Qué significa | Qué se hace |
|---|---|---|
| `sin dibujo` | Funciona, pero con un diseño anterior | No se copia su forma. Espera su turno |
| `en diseño` | Hay muestra y falta que escoja algo | Seguir desde "Falta escoger" |
| `aprobado` | Escogió, y no está en la app | Montarlo de una vez, como quedó ([METODO](METODO.md), 3) |
| `en la app` | Publicado | Falta que diga que quedó satisfecho |
| `lista` | Dijo que quedó satisfecho | No se toca sin que lo pida |

**Cómo se escribe.** Cada aprobación es una viñeta con fecha, en su ventana. Lo que cambia se corrige, no se apila. La imagen de lo que escogió se copia en [`aprobado/`](aprobado/), con datos inventados: los enlaces y archivos de un chat no abren desde otra cuenta. Al quedar `lista`, el bloque baja a dos líneas y se borra su imagen.

---

## Toda la app

- **Estado:** en la app
- **Aprobado:**
  - 2026-12-24. Un solo estilo ([301](DECISIONS/301-el-estilo-nuevo.md)). Se ve en [`capturas/`](capturas/README.md).
  - 2026-12-23. Qué espera de cada nivel. Principiante: guía y consejos. Intermedio: cosas como pagar en otra moneda. Avanzado: estadísticas, análisis e inversión.
  - 2026-12-28. Volver va arriba a la izquierda y cerrar, arriba a la derecha ([381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D16).
  - 2026-12-29. Las secciones no llevan flecha: la barra, Más y Buscar llegan a todo. Solo en ventanas y formularios ([385](DECISIONS/385-la-primera-vez-para-todos.md)).
  - 2026-12-29. El aviso de Deshacer, del color de su lugar ([imagen](aprobado/aviso-del-lugar.jpg), [391](DECISIONS/391-el-aviso-del-color-del-lugar.md)).
  - 2026-12-29. El teclado hace cuentas ([imagen](aprobado/teclado.jpg), [387](DECISIONS/387-el-teclado-hace-cuentas.md)).
- **Falta escoger:** las [frases que parecen decir que Finko movió dinero](https://github.com/estebancuentas140892-star/Finko/blob/9d9189519108e73e0ddc3be78fa7cad8fc0f8d72/docs/relevo/frases-que-confunden.md). También, contar hasta el próximo sueldo, y Metas y Reservas como el Fondo ([295](DECISIONS/295-errores-pequenos-de-la-revision.md)).
- **Sigue:** una ventana a la vez.

## Tino

- **Estado:** en diseño
- **Aprobado, 2026-12-28:**
  - Nunca está por estar: en cada ventana tiene una razón que se dice en una línea.
  - Grande o no sale: cerca del 80 % del ancho, sin tapar texto ([imagen](aprobado/registrar-1.jpg)). En un celular bajito no va.
  - Se apoya en algo real: el borde de la ventana o el del celular. La línea dorada pasa por delante del cuerpo, completa; solo la mano y el carriel completo pasan por delante de ella. En "¿Qué quieres anotar?" el carriel va hacia atrás (2026-12-29). La mano puede apoyarse en una casilla sin tapar ícono ni texto. Ninguna casilla se mueve por él.
  - Claude nunca lo dibuja. Entrega un boceto (la silueta con números) y un prompt con la ventana vacía. El usuario lo dibuja, uno a la vez, en dos imágenes: limpio y cómo se ve en la app.
  - 2026-12-29. Primero, entrañable. Actúa según el lugar, también con la cara; las escenas graciosas, solo cuando hagan falta, sin burlarse de nadie. En la app: Gasté ([imagen](aprobado/tino-gaste.jpg)) y Retiré ([imagen](aprobado/tino-retire.jpg)). Aprobada también la escena de Me llegó: feliz, ataja monedas con el carriel ([escenas](relevo/dibujos-de-tino.md)).
  - Es siempre el mismo Tino: cabeza, hocico, cuello y cuerpo del original. Cada dibujo se mide al llegar; si se aleja más de 10 %, no se pone ni se ajusta: se le dice qué cambió, con el prompt corregido ([medidas](relevo/dibujos-de-tino.md), regla 6).
- **Descartado:** encogerlo, cortarlo en el aire, el título a su lado, el tablero en el dibujo del carro, la palma estirada en Me llegó, y otra pose en "¿Qué quieres anotar?": es la de hoy, corregida.
- **Sigue:** de a uno, sin adelantarse. Ahora, Me llegó; después Presté y Transferí (falta el visto de las dos escenas, ya sin chiste). **Se empieza por** [`dibujos-de-tino.md`](relevo/dibujos-de-tino.md).

---

## 1. Primera impresión

- **Estado:** en la app
- **Aprobado:**
  - 2026-12-28. "En total tienes" es el primer renglón, y "Otro lugar" va encima de "Ver mi dinero" ([imagen](aprobado/primera-impresion-total.jpg), [383](DECISIONS/383-el-total-es-el-primer-renglon.md)).
  - 2026-12-29. La segunda ronda completa ([385](DECISIONS/385-la-primera-vez-para-todos.md)), en la app: con lugares puestos, todo baja y Tino espera arriba ([imagen](aprobado/primera-impresion-tres.jpg)); "¿Dónde más?" ([imagen](aprobado/primera-impresion-cerrar.jpg)) y sin "Borrador".
  - 2026-12-29. Casillas sin línea dorada: se hunden, y en ámbar al corregir; "Son $50.000" y "Son $50", iguales; los seis cuadros encajan con "Lo hago después"; la línea dorada sube en las esquinas ([imagen](aprobado/primera-impresion-casillas.jpg)).
  - 2026-12-29. Un conjunto lo cierra su última pieza; quitar es una caneca en la esquina; los avisos, con sello ámbar solo en el grande ([imagen](aprobado/primera-impresion-avisos.jpg)).
  - 2026-12-28. Volver es la punta de la pantalla ([imagen](aprobado/primera-impresion-volver.jpg)).
  - Tino ([imagen](aprobado/primera-impresion-tino.jpg)), también grande [en los pequeños](aprobado/primera-impresion-tino-pequenos.jpg) (386).
  - 2026-12-29, "¿Cómo te llamas?" ([imagen](aprobado/como-te-llamas.jpg), [388](DECISIONS/388-tino-saluda-de-cerca.md)): Tino de cerca, con una mano en la línea; dice "¡Hola! Soy Tino". La pregunta, dentro del nombre.
  - 2026-12-29, "Dime cuánto hay" ([imagen](aprobado/dime-cuanto-hay.jpg), ADR 390): Tino anota; con las teclas, el saludo.
  - 2026-12-29. "Entra con tu familia", en la app ([imagen](aprobado/primera-impresion-codigo.jpg), [390](DECISIONS/390-tino-escribe-y-el-codigo-con-numeros.md) D4 a D8).
- **Descartado:** Volver en barra o sin botón, la línea dorada en las casillas, el código en un renglón, el total sobre el verde, los lugares de a dos.
- **Faltan dibujos:** "¿Dónde tienes tu dinero?" ([boceto](relevo/tino/boceto-donde.webp)) y, después, en las de niños, su hijo con la mamá.
- **Falta su visto en el lienzo,** 2026-12-29: "¿Dónde tienes tu dinero?" con casillas claras, oscuras de noche ([imagen](aprobado/primera-impresion-donde.jpg), 381 D35).
- **Falta su visto:** [el nombre con paisaje](relevo/primera-impresion.md).
- **Sigue:** que apruebe por número en el lienzo, del 1 al 9. Lo legal, abogado.

## 2. Inicio

- **Estado:** en la app
- **Aprobado, falta en la app** ([imagen](aprobado/inicio-dos-casos.jpg)). Ya están programados y probados en el commit `feda4f04`; sus reglas: `git show feda4f04:docs/DECISIONS/377-los-tres-casos-de-inicio.md`, D2 y D3.
  - "¿Todavía tienes eso?", desde el quinto día sin anotar: "Sí, sigue igual" o "No, cambió". Las dos se deshacen.
  - "Estás al día" y "¿Gastaste algo hoy?", para quien no tiene fijos ni deudas.
- **Sigue:** cuando Primera impresión quede `lista`, traer esos dos casos y probar la ventana completa.

## 3. Registrar (el +)

- **Estado:** en la app
- **Ya está:** cómo empieza y Gasté.
- **Aprobado, 2026-12-28** ([empezar](aprobado/registrar-1.jpg), [llenar y factura](aprobado/registrar-2.jpg)). Todo el detalle: [381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md).
  - El + de Inicio va por pasos: qué se anota, cómo y el formulario. En una sección, directo a cómo.
  - La respuesta va en grande. Al final sale la factura con el sello "Anotado", la misma que abre después el registro.
  - 2026-12-29. "¿Qué quieres anotar?", aceptada en el chat: Gasté abajo, en café ([imagen](aprobado/registrar-que.jpg), 381 D25 y D26). "¿En qué te lo gastaste?": Hablar en coral, Leer documento en mostaza, Mensaje en morado y A mano en gris azulado ([imagen](aprobado/registrar-como.jpg), D27). Las dos, con las casillas y el título de "¡Mucho gusto, Laura!" (2026-12-30, D39). Los nueve íconos, escogidos (D38), y "Transporte" (D30). El panel de abajo y el café, con los colores de esa misma pantalla (D40). Las puntas, hacia afuera (D41). Falta su visto.
  - El papel no lleva íconos, y cada dato va en su casilla, sin saltos de línea.
  - Cada cuadro lleva una frase: "Sueldo, una venta".
  - 2026-12-29. Volver y cerrar, con la forma de la caneca de Nequi: llegan a los bordes y su curva dorada se une a una línea ([imagen](aprobado/registrar-volver.jpg), 381 D21).
  - 2026-12-29. Un chat entre Tino y la persona ([imagen](aprobado/registrar-conversacion.jpg), 381 D1), en los cinco. "¿Qué fue?", al final. "¿Cuándo fue?", aceptada en el chat: fondo en relieve con dibujos de acá, de noche con luna, y sus íconos ([imagen](aprobado/registrar-cuando.jpg), D34). Todo Gasté toma ese aspecto ([imagen](aprobado/registrar-gaste-aspecto.jpg), D36); falta su visto. "¿Quieres agregar algo más?", escogida el 2026-12-30 ([imagen](aprobado/registrar-algo-mas.jpg), D42), con un solo verde (D43) y el recibo con flecha; falta su visto. "Escribir qué fue", como un mensaje a Tino, escogida el 2026-12-29 ([imagen](aprobado/registrar-que-fue.jpg), D46); ya escrito, la casilla lleva su chulito ([imagen](aprobado/registrar-ya-escrito.jpg)). "Cambiar una respuesta": se toca el globo que se quiere cambiar ([imagen](aprobado/registrar-cambiar.jpg), D47). La factura, escogida ese día: sale sin sello, "Anotar gasto" la arranca y la sella; el papel es la tirilla, con el valor al centro y lo que lleva ese mes ([imagen](aprobado/registrar-factura.jpg), D44); al abrirla después, se toca el dato para corregirlo ([imagen](aprobado/registrar-factura-despues.jpg), D48). Hablar, como un audio para Tino, y cambiar los datos tocando la factura, escogidas ese día ([imagen](aprobado/registrar-hablar.jpg), D45): falta su visto. Si no alcanza en la cuenta, Tino pregunta qué pasó, escogida el 2026-12-30 ([imagen](relevo/factura-al-final/para-seguir/pantallas/11-no-alcanza.webp), D49). Al leer un documento o pegar un mensaje sale la misma factura, para corregirla tocándola (2026-12-30, D50). El micrófono lo enciende siempre la persona (D12). En Hablar todo pasa en él: lo toca, habla y se vuelve "Enviar a Tino" (2026-12-30, D52). Ese micrófono, en tres piezas que encajan (2026-12-30, D54), con la Tira de Tino encima (D55). Sin textos de relleno (D53). Aprobada la barra con logo (D23); falta [todo](relevo/factura-al-final/imagenes/por-aprobar-sello.webp).
- **Descartado:** casillas arriba para ir escogiendo (2026-12-29), tres tonos de azul, otros siete papeles para la factura, la mochila para guardar el recibo, el dibujo en una moneda blanca, llenar sobre el papel, qué y cómo en la misma pantalla, casillas de color, y volver o cerrar abajo.
- **Sigue:** que pruebe Gasté; después, los otros cuatro, de a uno ([el plan](relevo/factura-al-final/README.md)). [Lo que falta en el +](https://github.com/estebancuentas140892-star/Finko/pull/243) (ADR 376) se une después.

## 4. Gastos: Día a día

- **Estado:** en la app
- **Aprobado:** los dos cuadros, Historial y En qué se va ([317](DECISIONS/317-dia-a-dia-en-dos-cuadros.md)), sobre el borde de la portada ([327](DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
- **Falta su visto,** 2026-12-29: esos cuadros, más bajitos: el nombre y, debajo, el ícono con la cantidad. También los tres de Inicio ([imagen](aprobado/dia-a-dia-cuadros.jpg)).
- **Sigue:** su turno, con el formulario de Registrar.

## 5. Gastos: Fijos

- **Estado:** aprobado
- **Aprobado:**
  - 2026-12-25. El logo se escoge y el nombre queda puesto; las empresas, por grupos ([imagen](aprobado/fijos.jpg)). El pedido: [`fijos.md`](https://github.com/estebancuentas140892-star/Finko/blob/9d9189519108e73e0ddc3be78fa7cad8fc0f8d72/docs/relevo/fijos.md).
  - 2026-12-27, y manda sobre la imagen: cada pago en su ficha, los cuadros "Por pagar", "Pagados" y "En espera" sobre el borde, la barra de metal y "¿Usas todos estos?" ([detalle](relevo/fijos-correcciones.md)).
  - 2026-12-27. Una compra a cuotas va en Deudas, nunca en Fijos: la nevera de la imagen ya no va.
- **Descartado:** cuadros sueltos con la fecha, carpetas, pestañas, monedas y "Una sola pieza".
- **Sigue:** en su turno, continuar el PR 150 (ADR 312), que ya lo tiene programado, y ajustarlo a lo del 2026-12-27.

## 6. Gastos: Deudas

- **Estado:** sin dibujo
- **Aprobado:**
  - Una lista en el orden en que conviene pagarlas ([283](DECISIONS/283-deudas-dice-por-cual-empezar.md)).
  - 2026-12-25. "¿A quién le debes?": Banco, Almacén (da crédito), Tienda (fía) y Otra, más la persona.
  - 2026-12-27. La tarjeta de crédito no se agrega acá: su deuda sale sola al usarla ([334](DECISIONS/334-la-tarjeta-no-se-agrega-en-deudas.md)).
- **Sigue:** su turno. El pedido está escrito, sin pegar: [`deudas.md`](https://github.com/estebancuentas140892-star/Finko/blob/9d9189519108e73e0ddc3be78fa7cad8fc0f8d72/docs/relevo/deudas.md).

## 7. Gastos: Límites

- **Estado:** sin dibujo
- **Aprobado:** dice cuánto queda ([290](DECISIONS/290-limites-dice-cuanto-queda.md)), y un límite pasado va en ámbar, no en rojo.
- **Sigue:** su turno.

## 8 a 11. Ahorro: Fondo, Reservas, Metas y Guardado

- **Estado:** sin dibujo
- **Aprobado:** guardar para una emergencia, con el valor en grande y su línea ([374](DECISIONS/374-guardar-para-una-emergencia-con-su-linea.md)); la meta de un viaje, con su avión ([369](DECISIONS/369-la-meta-de-un-viaje-con-avion.md)). Los dos, en la app.
  - 2026-12-28. La cuarta parte, hoy Inversión, se llama **Guardado:** lo que se ahorra sin un plan. Intermedio ve además CDT y fondos ([propuesta](relevo/ahorro-sin-meta.md)).
- **Sigue:** su turno. El pedido: [`ahorro.md`](relevo/ahorro.md).

## 12. Más y el buscador

- **Estado:** sin dibujo
- **Aprobado:** los dibujos propios en Más ([320](DECISIONS/320-los-dibujos-propios-en-mas.md)), en la app.
- **Sigue:** su turno.

## 13. Mis cuentas

- **Estado:** sin dibujo
- **Aprobado:**
  - 2026-12-27. Cada cuenta y tarjeta, con los colores de su banco, montadas como en una billetera ([372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)). Falta su visto.
  - 2026-12-29. Efectivo, adelante y como un billete con el vueltiao: cerrado asoma igual; abierto, completo ([imagen](aprobado/mis-cuentas-billete.jpg), [dibujo](relevo/billete/colombiano.mjs)).
  - 2026-12-23. La tarjeta de crédito es un medio de pago, como en la vida real ([pedido](relevo/tarjeta-de-credito.md)).
- **Sigue:** su turno. El pedido: [`mis-cuentas.md`](relevo/mis-cuentas.md).

## 14. Movimientos

- **Estado:** sin dibujo
- **Aprobado:** 2026-12-28. Al tocar un registro se abre su factura, ya sellada. En la app, los gastos del día a día.
- **Sigue:** su turno. El pedido: [`movimientos.md`](relevo/movimientos.md).

## 15. Me deben

- **Estado:** sin dibujo
- **Sigue:** su turno. El pedido: [`me-deben.md`](relevo/me-deben.md).

## 16. Calendario

- **Estado:** sin dibujo
- **Sigue:** su turno. El pedido: [`calendario.md`](relevo/calendario.md).

## 17. Análisis

- **Estado:** sin dibujo
- **Aprobado:** 2026-12-24. Avanzado tendrá estadísticas detalladas, sin quitarle nada a Intermedio ([la lista](relevo/estadisticas-avanzado.md)).
- **Sigue:** su turno. El pedido: [`analisis.md`](relevo/analisis.md).

## 18. Ajustes

- **Estado:** sin dibujo
- **Aprobado:**
  - El tema claro y oscuro se escoge en "Tu perfil" ([370](DECISIONS/370-el-tema-en-tu-perfil.md)), en la app.
  - 2026-12-28. El nivel también se escoge en "Tu perfil", con tres teclas ([384](DECISIONS/384-el-nivel-en-tu-perfil.md)), en la app.
- **Sigue:** su turno. Más adelante cambia el apartado del nivel: él dice cuándo y qué. El pedido: [`ajustes.md`](relevo/ajustes.md).
