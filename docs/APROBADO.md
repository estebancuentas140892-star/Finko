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
| `aprobado` | Ya escogió, y no está en la app | Programarlo como quedó, sin rediseñar |
| `en la app` | Publicado | Falta que diga que quedó satisfecho |
| `lista` | Dijo que quedó satisfecho | No se toca sin que lo pida |

**Cómo se escribe.** Cada aprobación es una viñeta con fecha, en su ventana. Lo que cambia se corrige, no se apila. La imagen de lo que escogió se copia en [`aprobado/`](aprobado/), con datos inventados: los enlaces y archivos de un chat no abren desde otra cuenta. Al quedar `lista`, el bloque baja a dos líneas y se borra su imagen.

---

## Toda la app

- **Estado:** en la app
- **Aprobado:**
  - 2026-12-24. Un solo estilo ([301](DECISIONS/301-el-estilo-nuevo.md)). Se ve en [`capturas/`](capturas/README.md).
  - 2026-12-23. Qué espera de cada nivel. Principiante: guía y consejos. Intermedio: cosas como pagar en otra moneda (en Principiante, solo a quien ya la usa). Avanzado: estadísticas, análisis e inversión.
  - 2026-12-28. Volver va arriba a la izquierda y cerrar, arriba a la derecha ([381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D16).
  - 2026-12-28. Una mano: se toca abajo.
  - 2026-12-28. Un diseño se muestra en imágenes cortas: hoy y tres opciones, la recomendada marcada y una muestra.
  - 2026-12-28. La barra de arriba de cada formulario lleva el color de la sección donde queda lo anotado.
- **Falta su visto,** PR 253: las secciones no llevan flecha de volver, porque la barra, Más y Buscar llegan a todo. Solo va donde hace falta: ventanas y formularios.
- **Falta escoger:** las [frases que parecen decir que Finko movió dinero](https://github.com/estebancuentas140892-star/Finko/blob/9d9189519108e73e0ddc3be78fa7cad8fc0f8d72/docs/relevo/frases-que-confunden.md). También, contar hasta el próximo sueldo, y Metas y Reservas como el Fondo ([295](DECISIONS/295-errores-pequenos-de-la-revision.md)).
- **Sigue:** una ventana a la vez, en el orden de esta página.

## Tino

- **Estado:** en diseño
- **Aprobado, 2026-12-28:**
  - Nunca está por estar: en cada ventana tiene una razón que se dice en una línea.
  - Grande o no sale. La medida es "¿Qué quieres anotar?": cerca del 80 % del ancho, sin tapar texto ([imagen](aprobado/registrar-1.jpg)). En un celular bajito no va, y las casillas toman su lugar.
  - Se apoya en algo real: el borde de la ventana o el del celular. La línea dorada pasa por delante del cuerpo, completa. Solo el carriel y la mano que señala pasan por delante de ella, sin tocar las casillas; el carriel no se corta. Primero la información: ninguna casilla se mueve por él.
  - Claude nunca lo dibuja. Entrega un boceto, que es solo la silueta con números, y un prompt con la ventana vacía. El usuario lo dibuja, uno a la vez, en dos imágenes: limpio y cómo se ve en la app.
  - Actúa según el lugar, también con la cara, y en escenas graciosas, sin burlarse de nadie. Gasté ya tiene su dibujo aprobado ([imagen](aprobado/tino-gaste.jpg)). Aprobadas también las escenas de Retiré (el billete no quiere salir), Me llegó (ataja monedas con el carriel) y Presté (le cuesta soltarlas) ([escenas](relevo/dibujos-de-tino.md)).
  - Es siempre el mismo Tino: cabeza, hocico, cuello y cuerpo del original. Cada dibujo se mide al llegar; si se aleja más de 10 %, no se pone ni se ajusta: se le dice al usuario qué cambió y se le da el prompt corregido ([medidas](relevo/dibujos-de-tino.md), regla 6).
- **Descartado:** encogerlo, cortarlo en el aire, el título a su lado, el tablero en el dibujo del carro, y la palma estirada en Me llegó.
- **En Primera impresión** ya está en la app, con dos dibujos (`saluda` y `anota`): qué se aprobó y qué falta, en la ventana 1.
- **Sigue:** de a uno, sin adelantarse. Ahora, Retiré; después Me llegó, Presté y Transferí (falta el visto de su escena). **Se empieza a leer en** [`dibujos-de-tino.md`](relevo/dibujos-de-tino.md): cómo trabajamos, en qué va cada ventana y cómo pasa a la app.

---

## 1. Primera impresión

- **Estado:** en la app
- **Aprobado:**
  - Los arreglos de la primera vez ([378](DECISIONS/378-la-primera-vez-sin-tropiezos.md) y [382](DECISIONS/382-la-primera-vez-a-prueba-de-todo.md)).
  - 2026-12-28. "En total tienes" es el primer renglón de la lista, y "Otro lugar" se lee completo encima de "Ver mi dinero" ([imagen](aprobado/primera-impresion-total.jpg)). El ícono es el de Mis cuentas. Los que faltan van en una fila, cuadrados, y "Ver mi dinero" cierra el conjunto ([383](DECISIONS/383-el-total-es-el-primer-renglon.md)). Un solo lugar lleva todo el color de su banco y el logo sin caja; con dos o más, renglones claros.
  - 2026-12-28. "Borrador" y el número de versión son solo para nosotros: la persona ve cuándo se actualizó el documento. Sin publicar: PR 253.
  - 2026-12-28. Cuadros del lienzo aprobados: 1, 2 y 3. Salen al publicarse, menos los niños del 3.
  - 2026-12-28. "Entra con tu familia": un cuadro por letra, en dos grupos de cuatro, sin línea alrededor ([imagen](aprobado/primera-impresion-codigo.jpg)). Y Volver es la punta de la pantalla, con su curva dorada, como en Registrar ([imagen](aprobado/primera-impresion-volver.jpg)). Sin publicar: PR 253.
  - 2026-12-27, Tino ([imagen](aprobado/primera-impresion-tino.jpg)), en la app. En "¿Cómo te llamas?" saluda, y mientras se escribe dice el nombre ([324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md) D7). En "¿Dónde tienes tu dinero?" espera con la libreta (D10). El saludo va suelto, sin cuadro ([348](DECISIONS/348-tino-saluda-sin-cuadro.md)).
  - 2026-12-28, Tino en los celulares pequeños ([imagen](aprobado/primera-impresion-tino-pequenos.jpg)): grande. El saludo sube y Tino crece. Donde ni así cabe grande, no sale y las casillas toman su lugar. En la app ([386](DECISIONS/386-tino-grande-o-no-sale-en-los-pequenos.md)).
- **Descartado:** Volver en una barra o sin botón, el código con Tino o en un renglón, el total sobre el verde, los lugares de a dos, la flecha junto a la pregunta, una casilla estirada de lado a lado y todos los renglones de color.
- **Falta su visto,** PR 253: con lugares puestos, todo baja y Tino espera arriba ([imagen](aprobado/primera-impresion-tres.jpg)); en "¿Dónde más?", las puntas iguales y "Cerrar" sin botón verde ([imagen](aprobado/primera-impresion-cerrar.jpg)); los logos de la lista, con la forma de Finko (cambia el 383 D4).
- **Sigue:** que el usuario la pruebe en su celular y diga si quedó satisfecho. Los textos legales los revisa un abogado.

## 2. Inicio

- **Estado:** en la app
- **Aprobado, falta en la app** ([imagen](aprobado/inicio-dos-casos.jpg)). Ya están programados y probados en el commit `feda4f04`; sus reglas: `git show feda4f04:docs/DECISIONS/377-los-tres-casos-de-inicio.md`, D2 y D3.
  - "¿Todavía tienes eso?", desde el quinto día sin anotar: "Sí, sigue igual" o "No, cambió". Las dos se deshacen.
  - "Estás al día" y "¿Gastaste algo hoy?", para quien no tiene fijos ni deudas.
- **Sigue:** cuando Primera impresión quede `lista`, traer esos dos casos y probar la ventana completa.

## 3. Registrar (el +)

- **Estado:** en diseño
- **Aprobado, 2026-12-28** ([empezar](aprobado/registrar-1.jpg), [llenar y factura](aprobado/registrar-2.jpg)). Todo el detalle: [381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md). Se toca abriendo [`muestra.html`](relevo/factura-al-final/muestra.html) en el navegador.
  - El + de Inicio va por pasos: qué se anota, cómo y el formulario. En una sección, directo a cómo.
  - Tres preguntas con la respuesta en grande. Al aprobar sale la factura con el sello "Anotado", y es la que se abre después al tocar el registro.
  - Las casillas, en color profundo. Hablar y Leer documento, del color de lo que se anota: el dorado es solo del +.
  - Gasté va en la cuadrícula y Transferí, en el renglón largo.
  - El papel no lleva íconos, y cada dato va en su casilla, sin saltos de línea.
  - El nombre va en la barra de arriba, y la pregunta, debajo.
  - Me llegó, Retiré y Transferí comparten el azul. Cada cuadro lleva su dibujo y una frase: "Sueldo, una venta", "Del banco a efectivo", "Entre tus cuentas" ([imagen](relevo/factura-al-final/imagenes/aprobado-dibujo-y-frase.webp)).
  - Volver y cerrar son la punta redondeada de la barra, de su mismo color y con una curva dorada ([imagen](aprobado/registrar-volver.jpg), 381 D21).
  - La parte verde también termina curva a los lados, con su línea dorada (381 D22).
- **Descartado:** tres tonos de azul, el dibujo en una moneda blanca, llenar sobre el papel, qué y cómo en la misma pantalla, casillas blancas, de color vivo o suave, y volver o cerrar abajo.
- **Falta escoger:** si el micrófono se enciende solo después de tres usos (381 D12), y si "¿Cómo lo anotas?" pasa a decir "Cuéntame tu gasto", y así con cada uno. Ya se ve en la muestra.
- **Sigue:** poner en la muestra los Tinos que falten, a medida que lleguen. Se programa en su turno, por partes: [el plan](relevo/factura-al-final/README.md). Antes se une [lo que falta en el +](https://github.com/estebancuentas140892-star/Finko/pull/243) (ADR 376), aprobado y programado: le faltan pruebas.

## 4. Gastos: Día a día

- **Estado:** en la app
- **Aprobado:** los dos cuadros, Historial y En qué se va ([317](DECISIONS/317-dia-a-dia-en-dos-cuadros.md)), sobre el borde de la portada ([327](DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
- **Falta su visto,** 2026-12-29: esos cuadros, más bajitos: el nombre y, debajo, el ícono con la cantidad. También los tres de Inicio ([imagen](aprobado/dia-a-dia-cuadros.jpg)).
- **Sigue:** su turno. Se prueba completa y toma el formulario de Registrar.

## 5. Gastos: Fijos

- **Estado:** aprobado
- **Aprobado:**
  - 2026-12-25. El logo se escoge y el nombre queda puesto; las empresas, por grupos, con las más usadas primero ([imagen](aprobado/fijos.jpg)). El pedido completo: [`fijos.md`](https://github.com/estebancuentas140892-star/Finko/blob/9d9189519108e73e0ddc3be78fa7cad8fc0f8d72/docs/relevo/fijos.md).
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
  - 2026-12-27. Cada cuenta y tarjeta, con los colores de su banco, montadas como en una billetera ([372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)). En la app; falta su visto.
  - 2026-12-23. La tarjeta de crédito es un medio de pago, como en la vida real ([pedido](relevo/tarjeta-de-credito.md)).
- **Sigue:** su turno. El pedido: [`mis-cuentas.md`](relevo/mis-cuentas.md).

## 14. Movimientos

- **Estado:** sin dibujo
- **Aprobado:** 2026-12-28. Al tocar un registro se abre su factura, ya sellada. Llega con Registrar.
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
- **Sigue:** su turno. El usuario quiere cambiar más adelante el apartado del nivel: él dice cuándo y qué. El pedido: [`ajustes.md`](relevo/ajustes.md).
