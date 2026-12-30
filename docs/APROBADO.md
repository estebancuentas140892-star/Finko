# Qué está aprobado y dónde seguir

> **Qué aprobó el usuario en cada ventana, en qué va y qué sigue.**
> Va **cuando lo dice** ([METODO](METODO.md), 6).
> NO contiene: las reglas de diseño ([DISENO](DISENO.md)), lo descartado para toda la app ([OBJETIVO](OBJETIVO.md), sección 4), quién trabaja en qué ([RELEVO](RELEVO.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 14 KB.
> Revisado: 2026-12-30.

**Cómo se lee.** El estado, en orden:

| Estado | Qué significa | Qué se hace |
|---|---|---|
| `sin dibujo` | Funciona, pero con un diseño anterior | No se copia su forma. Espera su turno |
| `en diseño` | Hay muestra y falta que escoja algo | Seguir desde "Falta escoger" |
| `aprobado` | Ya escogió, y no está en la app | Lienzo, su visto, pruebas y app ([METODO](METODO.md), 3) |
| `en la app` | Publicado | Falta que diga que quedó satisfecho |
| `lista` | Dijo que quedó satisfecho | No se toca sin que lo pida |

**Cómo se escribe.** Cada aprobación es una viñeta con fecha, en su ventana. Lo que cambia se corrige, no se apila. Su imagen se copia en [`aprobado/`](aprobado/), con datos inventados. Al quedar `lista`, baja a dos líneas y se borra su imagen.

---

## Toda la app

- **Estado:** en la app
- **Aprobado:**
  - 2026-12-29. Los [62 íconos](aprobado/iconos.jpg), en la app ([396](DECISIONS/396-una-sola-familia-de-iconos.md)). Casillas en cuadrícula, con [curvas y puntas](aprobado/forma-de-casillas.jpg) ([397](DECISIONS/397-las-puntas-en-cuadricula.md)); falta en la app.
  - 2026-12-24. Un solo estilo ([301](DECISIONS/301-el-estilo-nuevo.md)).
  - 2026-12-23. Principiante: guía y consejos. Intermedio: pagar en otra moneda. Avanzado: estadísticas e inversión.
  - 2026-12-28. Volver va arriba a la izquierda y cerrar, arriba a la derecha ([381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D16).
  - 2026-12-29. Flecha, solo en ventanas y formularios ([385](DECISIONS/385-la-primera-vez-para-todos.md)).
  - 2026-12-29. Deshacer, del color de su lugar ([imagen](aprobado/aviso-del-lugar.jpg), [391](DECISIONS/391-el-aviso-del-color-del-lugar.md)).
  - 2026-12-29. [Los colores no se confunden](aprobado/colores.jpg) ([395](DECISIONS/395-los-colores-no-se-confunden.md)). Falta su visto.
  - 2026-12-29. El teclado hace cuentas ([imagen](aprobado/teclado.jpg), [387](DECISIONS/387-el-teclado-hace-cuentas.md)). El de letras se quita.
  - 2026-12-30. [Cómo va el texto](aprobado/como-va-el-texto.jpg) ([400](DECISIONS/400-como-se-distribuye-el-texto.md)); falta en la app.
- **Falta escoger:** las [frases que confunden](https://github.com/estebancuentas140892-star/Finko/blob/9d918951/docs/relevo/frases-que-confunden.md). También, contar hasta el sueldo, y Metas y Reservas como el Fondo ([295](DECISIONS/295-errores-pequenos-de-la-revision.md)).
- **Sigue:** una a la vez

## Tino

- **Estado:** en diseño
- **Aprobado, 2026-12-28:**
  - Nunca está por estar: en cada ventana tiene una razón que se dice en una línea.
  - Grande o no sale: cerca del 80 % del ancho, sin tapar texto ([imagen](aprobado/registrar-1.jpg)). En un celular bajito no va.
  - Se apoya en algo real: el borde de la ventana o el del celular. La línea dorada pasa por delante del cuerpo, completa; solo la mano y el carriel completo pasan por delante de ella. En "¿Qué quieres anotar?" el carriel va hacia atrás (2026-12-29). La mano puede apoyarse en una casilla sin tapar ícono ni texto. Ninguna casilla se mueve por él.
  - Claude nunca lo dibuja: entrega boceto y prompt. El usuario lo dibuja, uno a la vez.
  - 2026-12-29. Primero, entrañable. Actúa según el lugar, también con la cara; lo gracioso, solo cuando haga falta, sin burlarse de nadie. En la app: Gasté ([imagen](aprobado/tino-gaste.jpg)) y Retiré ([imagen](aprobado/tino-retire.jpg)). Aprobada la escena de Me llegó: ataja monedas con el carriel ([escenas](relevo/dibujos-de-tino.md)).
  - Es siempre el mismo Tino: cabeza, hocico, cuello y cuerpo del original. Cada dibujo se mide al llegar; si se aleja más de 10 %, no se pone ni se ajusta: se le dice qué cambió, con el prompt corregido ([medidas](relevo/dibujos-de-tino.md), regla 6).
- **Descartado:** encogerlo, cortarlo en el aire, el título a su lado, el tablero en el dibujo del carro, la palma estirada en Me llegó, y otra pose en "¿Qué quieres anotar?": es la de hoy, corregida.
- **Sigue:** lo último de cada ventana (2026-12-30): primero la información; después se ve si cabe y dónde. De a uno: Me llegó, Presté y Transferí (falta su visto de esas). El de "¡Mucho gusto, Laura!" no la convence: al final. **Se empieza por** [`dibujos-de-tino.md`](relevo/dibujos-de-tino.md).

---

## 1. Primera impresión

- **Estado:** en la app
- **Aprobado:**
  - 2026-12-28. "En total tienes" es el primer renglón, y "Otro lugar" va encima de "Ver mi dinero" ([imagen](aprobado/primera-impresion-total.jpg), [383](DECISIONS/383-el-total-es-el-primer-renglon.md)).
  - 2026-12-29. La segunda ronda ([385](DECISIONS/385-la-primera-vez-para-todos.md)), en la app: con lugares, todo baja y Tino espera arriba ([imagen](aprobado/primera-impresion-tres.jpg)); "Otro lugar" ([imagen](aprobado/primera-impresion-cerrar.jpg)) y sin "Borrador".
  - 2026-12-29. Casillas sin línea dorada: se hunden, y en ámbar al corregir; los seis cuadros encajan con "Lo hago después"; la línea dorada sube en las esquinas ([imagen](aprobado/primera-impresion-casillas.jpg)).
  - 2026-12-29. Un conjunto lo cierra su última pieza; quitar es una caneca en la esquina; sello ámbar, solo en el aviso grande ([imagen](aprobado/primera-impresion-avisos.jpg)).
  - Volver es la punta, y enfrente, [el sol o la luna](aprobado/sol-y-luna.jpg) ([cómo](relevo/sol-y-luna/README.md)).
  - Tino ([imagen](aprobado/primera-impresion-tino.jpg)) y [en pequeños](aprobado/primera-impresion-tino-pequenos.jpg) (386).
  - 2026-12-29. **"Decir tu nombre", completa**, en la app ([imagen](aprobado/como-te-llamas-paisaje.jpg), [392](DECISIONS/392-como-te-llamas-con-paisaje.md), [394](DECISIONS/394-la-primera-vez-con-paisaje.md) D21 a D23).
  - "Dime cuánto hay" ([imagen](aprobado/dime-cuanto-hay.jpg), ADR 390): Tino anota.
  - 2026-12-30. El triángulo de los avisos, del tamaño de la letra, en la app (394 D8). **"Entrar con tu familia"**, en la app ([imagen](aprobado/primera-impresion-codigo.jpg), [íconos](aprobado/primera-impresion-iconos.jpg)), con las teclas sobre el verde de los botones.
  - Espera su visto: dónde está tu dinero, [ejemplo para toda la app](aprobado/la-referencia.jpg).
- **Descartado:** Volver en barra, el código en un renglón, el total sobre el verde, los lugares de a dos.
- **Dónde está tu dinero:** la letra no crece; Inicio, con paisaje ([ver](relevo/lugares-que-se-acomodan/README.md)); [franja clara, verde lomas](relevo/para-astrid.md).
- **Falta su visto:** las otras cuatro funciones, el sol, los colores (395) y el triángulo en rojo. **Falta dibujo:** el hijo con su mamá.
- **Sigue:** [lo que falta](relevo/primera-impresion.md).

## 2. Inicio

- **Estado:** en la app
- **Aprobado, falta en la app** ([imagen](aprobado/inicio-dos-casos.jpg)). Ya están programados y probados en el commit `feda4f04`; sus reglas: `git show feda4f04:docs/DECISIONS/377-los-tres-casos-de-inicio.md`, D2 y D3.
  - "¿Todavía tienes eso?", desde el quinto día sin anotar: "Sí, sigue igual" o "No, cambió". Las dos se deshacen.
  - "Estás al día" y "¿Gastaste algo hoy?", para quien no tiene fijos ni deudas.
- **Sigue:** cuando Primera impresión quede `lista`, traer esos dos casos y probar la ventana completa.

## 3. Registrar (el +)

- **Estado:** en la app
- **Va por partes:** ya están cómo empieza y Gasté completo, de las tres preguntas a la factura con su sello.
- **Aprobado, 2026-12-28** ([empezar](aprobado/registrar-1.jpg), [llenar y factura](aprobado/registrar-2.jpg)). Detalle: [381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md). Se toca en [`muestra.html`](relevo/factura-al-final/muestra.html).
  - El + de Inicio va por pasos: qué se anota, cómo y el formulario. En una sección, directo a cómo.
  - Tres preguntas con la respuesta en grande. Al aprobar sale la factura con el sello "Anotado", la misma que abre después el registro.
  - Las casillas, en color profundo. Hablar y Leer documento, del color de lo que se anota: el dorado es solo del +.
  - El papel no lleva íconos, y cada dato va en su casilla, sin saltos de línea.
  - Me llegó, Retiré y Transferí comparten el azul. Cada cuadro lleva su dibujo y una frase: "Sueldo, una venta", "Del banco a efectivo", "Entre tus cuentas" ([imagen](relevo/factura-al-final/imagenes/aprobado-dibujo-y-frase.webp)).
  - 2026-12-29. Volver y cerrar, como la caneca de Nequi, hundidos y sin línea dorada en la barra ([imagen](aprobado/registrar-volver.jpg), [cómo](relevo/factura-al-final/barra-sin-linea.md)).
  - La parte verde también termina curva a los lados, con su línea dorada (381 D22).
- **Descartado:** tres tonos de azul, el dibujo en una moneda blanca, llenar sobre el papel, qué y cómo en la misma pantalla, casillas blancas, de color vivo o suave, que el micrófono se encienda solo (381 D12), y volver o cerrar abajo.
- **Falta escoger:** si "¿Cómo lo anotas?" pasa a decir "Cuéntame tu gasto", y así con cada uno.
- **Sigue:** que pruebe Gasté; después, los otros cuatro ([el plan](relevo/factura-al-final/README.md)). Cada Tino que llegue va primero al lienzo. [Lo que falta en el +](https://github.com/estebancuentas140892-star/Finko/pull/243) (ADR 376) se une después.

## 4. Gastos: Día a día

- **Estado:** en la app
- **Aprobado:** los dos cuadros, Historial y En qué se va ([317](DECISIONS/317-dia-a-dia-en-dos-cuadros.md)), sobre el borde de la portada ([327](DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
- **Falta su visto,** 2026-12-29: esos cuadros, más bajitos: el nombre y, debajo, el ícono con la cantidad. También los tres de Inicio ([imagen](aprobado/dia-a-dia-cuadros.jpg)).
- **Sigue:** su turno, con el formulario de Registrar.

## 5. Gastos: Fijos

- **Estado:** aprobado
- **Aprobado:**
  - 2026-12-25. El logo se escoge y el nombre queda puesto; las empresas, por grupos ([imagen](aprobado/fijos.jpg)). El pedido: [`fijos.md`](https://github.com/estebancuentas140892-star/Finko/blob/9d918951/docs/relevo/fijos.md).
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
- **Sigue:** su turno. El pedido: [`deudas.md`](https://github.com/estebancuentas140892-star/Finko/blob/9d918951/docs/relevo/deudas.md).

## 7. Gastos: Límites

- **Estado:** sin dibujo
- **Aprobado:** dice cuánto queda ([290](DECISIONS/290-limites-dice-cuanto-queda.md)), y un límite pasado va en ámbar, no en rojo.
- **Sigue:** su turno.

## 8 a 11. Ahorro: Fondo, Reservas, Metas y Guardado

- **Estado:** sin dibujo
- **Aprobado:** guardar para una emergencia, con el valor en grande y su línea ([374](DECISIONS/374-guardar-para-una-emergencia-con-su-linea.md)); la meta de un viaje, con su avión ([369](DECISIONS/369-la-meta-de-un-viaje-con-avion.md)). En la app.
  - 2026-12-28. La cuarta parte, hoy Inversión, se llama **Guardado:** lo que se ahorra sin un plan. Intermedio ve además CDT y fondos ([propuesta](relevo/ahorro-sin-meta.md)).
- **Sigue:** su turno. El pedido: [`ahorro.md`](relevo/ahorro.md).

## 12. Más y el buscador

- **Estado:** sin dibujo
- **Aprobado:** los dibujos de Más.
- **Sigue:** su turno.

## 13. Mis cuentas

- **Estado:** sin dibujo
- **Aprobado:**
  - 2026-12-27. Cada cuenta y tarjeta, con los colores de su banco, montadas como en una billetera ([372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)). Falta su visto.
  - 2026-12-30. Tarjeta mate, logo en metal, por renglones, y billetera con Transferir y Retirar, o Pagar deuda y Ver compras. Ahorros y corriente, con [dos caras](aprobado/mis-cuentas-ahorros-y-corriente.jpg). Lo que no responda al crearla queda en ella ([imagen](aprobado/mis-cuentas-tarjeta.jpg), [detalle](relevo/tarjetas-ideas/README.md)). Falta su visto en el lienzo.
  - 2026-12-29. Efectivo, adelante y como un billete con el vueltiao: cerrado asoma igual; abierto, completo ([imagen](aprobado/mis-cuentas-billete.jpg), [dibujo](relevo/billete/colombiano.mjs)).
  - 2026-12-23. La tarjeta de crédito es un medio de pago ([pedido](relevo/tarjeta-de-credito.md)).
  - 2026-12-30. La cuota de manejo se sugiere y la persona confirma. Textos de los cinco cobros; falta dibujo ([detalle](relevo/cobros-de-la-tarjeta.md)).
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
  - El tema, en "Tu perfil"; sin escoger, como el celular ([399](DECISIONS/399-finko-abre-como-el-celular.md)), en la app.
  - 2026-12-28. El nivel también se escoge en "Tu perfil", con tres teclas ([384](DECISIONS/384-el-nivel-en-tu-perfil.md)), en la app.
- **Sigue:** su turno. El apartado del nivel cambiará: él dice qué. El pedido: [`ajustes.md`](relevo/ajustes.md).
