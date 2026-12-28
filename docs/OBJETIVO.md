# Qué buscamos con Finko

> Este archivo responde **una sola pregunta: qué quiere lograr el usuario, y qué ya decidió.** Es la síntesis de todo lo que pidió en las cuentas, en el chat y en Claude Design. **Quien lo lee no le pide que lo repita.**
> NO contiene: las reglas de diseño ([DISENO](DISENO.md)), cómo trabajamos ([METODO](METODO.md)) ni qué se hace hoy ([RELEVO](RELEVO.md)). Techo: 9 KB.
> Revisado: 2026-12-28.

**Contenido:** 1. Para qué existe. 2. Cómo sabemos que va bien. 3. Para qué sirve cada sección. 4. Lo que ya se descartó. 5. Qué está aprobado y qué falta. 6. Cómo leer lo que pide.

---

## 1. Para qué existe

**Finko ayuda a las personas en Colombia a decidir mejor con su dinero.** No es un sitio para hacer apuntes: mira lo que la persona tiene, le dice qué le conviene con sus propios números y le explica por qué.

- **Para cualquier persona,** sobre todo quien no sabe de finanzas y quien entra poco y lo deja a medias.
- **Todo en un solo espacio:** cuentas, gastos, deudas, ahorro y lo que le deben se hablan entre sí. Esa es la ventaja de Finko.
- **Gratis, sin internet, sin cuenta y sin conectarse al banco.** Solo servicios gratuitos y que se sostengan; pagar por algo lo aprueba el usuario.
- **Primero el teléfono,** iPhone y Android. El computador va después.

---

## 2. Cómo sabemos que va bien

Una pantalla o una función está lista cuando cumple esto:

1. Se entiende en tres segundos, con una sola idea protagonista.
2. Todo se encuentra en dos toques, sin instrucciones ni tutoriales.
3. Empezar toma menos de un minuto; anotar algo, tres pasos.
4. La persona corrige, no llena: Finko entiende lo que dijo, la foto o el mensaje del banco.
5. El mismo número da igual en todas las secciones, y las sumas cuadran.
6. Se porta como en la vida real y no inventa nada.
7. Quien vuelve después de días encuentra algo útil, sin regaños.
8. Se ve moderna y abre rápido, también en un Android económico.
9. Sirve a tres personas: quien se desanima, quien anota todo y quien sabe mucho.
10. Parece la misma app: usa las piezas que ya existen y no repite una función.

---

## 3. Para qué sirve cada sección

**La regla de todas** ([DISENO](DISENO.md), sección 4): Inicio alerta, la sección guarda su historial y ahí se paga o se corrige, y el + anota lo nuevo.

*En cursiva, lo que propone Claude y el usuario no ha confirmado.* Lo demás lo dijo él. No se le pregunta aparte: el pedido de cada sección lleva su línea, y al aprobar ese diseño queda confirmada y sin cursiva.

| Lugar | Qué responde | Qué va | Qué no va |
|---|---|---|---|
| **Inicio** | ¿Dónde debo actuar? | Solo alertas, avisos y un vistazo rápido, cada uno con el toque que lleva a resolverlo | Historial, gastos del mes, estadísticas |
| **Primer uso** | ¿Cómo empiezo? | Nombre y primera cuenta, en dos pantallas cortas | Preguntar el nivel, tutoriales |
| **Barra, Más y Buscar** | ¿Dónde está lo que busco? | Llegar a todo en dos toques | Instrucciones |
| **El +** | ¿Qué quiero anotar? | Un registro nuevo: a mano, por voz, con foto o con el mensaje del banco. En Inicio, "Apunte rápido" para lo inesperado | Pagar, abonar, aportar, cobrar |
| **Gastos: Día a día** | *¿Cuánto llevo y en qué?* | Lo que se compra cuando se necesita | Lo que vuelve con fecha |
| **Gastos: Fijos** | *¿Qué me falta pagar?* | Lo que vuelve con fecha: arriendo, servicios, suscripciones | Mercado o restaurantes, aunque se repitan. Compras a cuotas: en Deudas |
| **Gastos: Deudas** | ¿Cuánto debo, qué pago ahora y cuándo termino? | Entidades y personas, numeradas por cuál pagar primero, y lo ya pagado | Agregar una tarjeta de crédito a mano: su deuda sale sola al usarla |
| **Gastos: Límites** | ¿Cuánto me queda para gastar? | Lo máximo que quiere gastar por categoría en el mes | Avisos: van en Inicio |
| **Ahorro: Fondo** | *¿Cuántos meses aguanto si pasa algo?* | Dinero para emergencias. Sigue en sus cuentas | *Compras que ya se esperan* |
| **Ahorro: Reservas** | *¿Qué viene y cuánto tengo listo?* | Compras que se olvidan y pesan: aseo, ropa, regalos, SOAT | *Emergencias* |
| **Ahorro: Metas** | *¿Cuánto me falta para lo que quiero?* | Lo reunido, el avance y aportar | *Lo que se paga cada mes* |
| **Ahorro: Guardado** (hoy, Inversión) | ¿Qué guardo sin un plan, y cuánto crece? | Natillera, alcancía y dinero en casa; desde Intermedio, CDT y fondos; en Avanzado, acciones y Bitcoin ([más](relevo/ahorro-sin-meta.md)) | *Recomendar dónde invertir* |
| **Movimientos** | *¿Qué entró, qué salió y cuándo?* | El historial completo: buscar, filtrar y descargar. Se llena solo | *Anotar* |
| **Calendario** | *¿Qué sigue y cuándo?* | Pagos, ingresos y recordatorios por fecha | *Crear pagos.* Prometer avisos |
| **Análisis** | *¿En qué se va mi dinero y cómo voy?* | Comparaciones, consejos y, en Avanzado, estadísticas | *Lo urgente: va en Inicio* |
| **Mis cuentas** | *¿Cuánto tengo y dónde está?* | Bancos, billeteras, efectivo, tarjetas e ingresos; transferir y retirar | *Sumar lo propio con lo prestado* |
| **Me deben** | ¿Quién me debe, cuánto y desde cuándo? | Lo que prestó, y marcar lo que le pagan | Lo que él debe: va en Deudas |
| **Ajustes** | *¿Cómo quiero mi Finko?* | Nombre, nivel, valores al día, su información y la app | *Nada del día a día* |

- **¿Reserva o meta?** Reserva es una compra que llega sola y se olvida; *meta, algo que la persona quiere lograr.*
- En el código y en algunas fichas, Reservas se llama `apartados`, y Límites, `presupuesto`.

---

## 4. Lo que ya se descartó

No se vuelve a proponer. Si parece buena idea otra vez, se dice y decide él.

| Antes | Hoy manda |
|---|---|
| "Puedes gastar $0", "Tu dinero disponible" o el total en grande | "Puedes gastar" o "Te faltan" y, debajo, "En total tienes" ([314](DECISIONS/314-puedes-gastar-en-grande.md)) |
| Inicio con gastos del mes, patrimonio e indicadores | Un cartel de lo importante ([287](DECISIONS/287-inicio-es-un-cartel.md)) |
| "Dónde está tu dinero" abajo en Inicio, y hojas claras sobre el verde | Todo junto a la cifra, sobre el verde de la barra ([304](DECISIONS/304-la-portada-de-inicio-verde-noche.md)) |
| Alertas dentro de cada sección, o todas juntas en Inicio | En Inicio, tres grupos y una a la vez ([309](DECISIONS/309-inicio-por-grupos.md)) |
| Cajas de voz y foto, o "Agregar", en las secciones | Todo desde el + ([289](DECISIONS/289-la-seccion-no-repite-el-mas.md)) |
| El mismo + en todas partes, o que ofrezca pagar | El + pregunta lo de cada sección ([293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)) y solo registra ([298](DECISIONS/298-el-mas-solo-registra.md)) |
| Colores repetidos y planos | Un color por parte ([272](DECISIONS/272-un-color-para-cada-parte.md)), portada con degradado y hoja curva ([285](DECISIONS/285-el-aspecto-del-telefono.md)) |
| Tema claro con blanco liso, blanco con luces azuladas o gris oscuro, y ventanas verdes oscuras en claro | Verde muy claro y parejo ([360](DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)) |
| "Ver opciones", el dinero y los grupos de Inicio como figuras aparte | Una sola figura, y el color dice qué es cada cosa ([361](DECISIONS/361-la-parte-de-arriba-de-inicio-una-sola-figura.md)) |
| Las cuentas en filas iguales | Cada una con los colores de su banco ([372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)) |
| Papel en toda la app, y contornos en botones y ventanas | El papel, solo en la factura; lo demás flota, con relieve y sombra ([360](DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)) |
| Llenar sobre la factura de papel | Tres preguntas; la factura sale al aprobar, con sello ([381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md)) |
| "Carro o moto" juntas | Separadas: muchos andan en moto ([319](DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md)) |
| Límite pasado en rojo | En ámbar. Rojo solo para lo vencido |
| Deudas separadas por tipo | Una lista en el orden en que conviene pagarlas ([283](DECISIONS/283-deudas-dice-por-cual-empezar.md)) |
| Preguntar el nivel al empezar | Todos empiezan en Principiante ([271](DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md)) |
| Tino en la hamaca, guía de tres pasos, rachas, puntos | Fuera |
| Cifras del dólar o la usura puestas a mano | De una fuente oficial que se actualice sola, o no van ([225](DECISIONS/225-inflacion-y-usura-al-dia.md)) |

---

## 5. Qué está aprobado y qué falta

- **Un solo estilo para todo Finko,** aprobado el 2026-12-24 y en el teléfono ([ADR 301](DECISIONS/301-el-estilo-nuevo.md)). Todo lo usa. Se ve en [`capturas/`](capturas/README.md) y [`estilo/`](relevo/estilo/README.md).
- **Completos en la app:** Inicio, Primera impresión, Registrar y Día a día ([ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md)).
- **Aprobado, falta en la app:** Fijos, en espera del visto a los cuatro de arriba, y la factura al final.
- **Con el estilo nuevo y el orden de antes, esperan su dibujo:** Deudas, Límites, Más y Buscar.
- **Sin diseño propio:** Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes. Lo nuevo va sobre un diseño anterior: **no se copia su forma**, diga lo que diga el tablero.
- **Qué sigue:** [RELEVO](RELEVO.md), sección 3. Rige lo que el usuario aprueba.

---

## 6. Cómo leer lo que pide

| Si dice... | Significa |
|---|---|
| "Continuemos", "apruebo", "queda aprobado" | Queda como está, y se sigue con lo próximo |
| "Va muy bien, corrige esto" | Solo eso. Lo demás no se toca |
| "Muéstrame solo esto" | Se entrega y se espera |
| "Haz lo que consideres mejor" | Claude decide, lo hace y cuenta qué escogió |
| Algo que contradice lo anterior | Vale lo último. Se corrige acá y se le dice qué más cambia |

- Un diseño lo escoge viendo tres opciones, con la recomendada marcada.
- Prefiere rehacer un dibujo a quedarse con una solución regular.
- Quiere una muestra primero, no todo de una vez.

**Este archivo se corrige el mismo día** en que el usuario decide algo que lo cambia. Se escribe la síntesis, nunca su mensaje copiado.
