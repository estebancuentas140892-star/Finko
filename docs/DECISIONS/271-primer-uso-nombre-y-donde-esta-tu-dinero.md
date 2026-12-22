# ADR 271 - Primer uso: tu nombre y dónde está tu dinero

**Estado:** Aceptada y aplicada (2026-12-22, SW v1041).
**Fecha:** 2026-12-22
**Autores:** pedido de la persona dueña del proyecto (al empezar, solo el nombre y dónde se tiene el dinero, sin textos cansones ni "siguiente, siguiente"); aprobó el lienzo de Claude Design. Claude Opus 5.6 (revisión del diseño e implementación).
**Relación:** **sustituye** el [ADR 227](227-primera-cuenta-e-ingresos.md) D3 (la primera cuenta al empezar), el [230](230-niveles-de-experiencia.md) D4 en lo de elegir nivel al empezar, el [100](100-el-nino-empieza-solo.md) D1 a D3 (la primera pregunta, las tres pantallas y el paso legal del niño) y el [215](215-orientacion-vacios-y-tino-en-el-telefono.md) D5 en la guía "N de 3" del teléfono. **Cambia** el lugar de Tino del [130](130-tino-en-la-bienvenida-y-las-novedades.md) D1. **Amplía** el [270](270-inicio-por-niveles-en-el-telefono.md). **Conserva** la aceptación expresa de los documentos (LEG.2), el código de la familia (NUBE.3) y que Inicio arranque arriba ([226](226-proteger-y-arrancar-bien.md) D2).

---

## Contexto

1. Antes de ver la app había que pasar por quién la usa, el nombre, los documentos, el nivel y la primera cuenta: cinco pantallas.
2. El nivel se preguntaba a quien todavía no sabe qué cambia entre uno y otro.
3. La primera cuenta llevaba a un formulario completo (tipo, entidad, 4x1000), y casi nadie tiene el dinero en un solo sitio.
4. Al entrar, Inicio mostraba bloques vacíos y una lista de tareas "1 de 3".

## Decisión

### D1. Dos pantallas

**"¿Cómo te llamas?"**: el nombre, una casilla para los documentos y "Continuar". **"¿Dónde tienes tu dinero?"**: lugares para tocar y cuánto hay en cada uno. La segunda se puede dejar para después; la primera no, porque sin aceptar los documentos no se usa Finko. Son las mismas dos en el computador.

El nivel no se pregunta: se empieza en Principiante y se cambia en Ajustes. Tampoco se ofrece anotar el salario: eso se hace en Mis cuentas.

### D2. La casilla va en la primera pantalla, sin marcar

Los tres documentos se abren desde ahí. Si falta el nombre o la casilla, se dice junto a cada uno y el foco va al primero. El botón nunca está apagado: uno gris no explica qué falta.

### D3. Un lugar es una cuenta

Nequi, Daviplata, Bancolombia, Davivienda, Efectivo y "Otro lugar", que pide el nombre y se puede repetir. Tocar uno lo abre ahí mismo con su monto; 0 es una respuesta. Con dos o más, la suma va junto al botón. Los bancos quedan como cuenta de ahorros, que es lo más común, y se corrige en Mis cuentas.

Lo escrito se guarda en cada tecla en `config.primerUso`, opcional y sin migración: quien cierra a mitad de camino vuelve al mismo punto. Si el teléfono no tiene espacio para guardar, no se crea ninguna cuenta a medias, se dice y lo escrito sigue ahí.

### D4. Sin lugares, Inicio los ofrece

A quien eligió "Lo hago después", la pieza de la cifra le muestra los mismos lugares. Tocar uno abre la segunda pantalla con ese lugar abierto. En el teléfono reemplaza a la guía de tres pasos.

### D5. Una cosa por vez al llegar

`llegada()` mira los datos y no guarda marcas. Con cuentas y nada más: la cifra, dónde está y anotar el primer gasto (o lo que llegue, si todo está en $0). Con el primer gasto: ese gasto y cómo corregirlo. Con algo más, el Inicio de siempre. Lo demás no se ve mientras no tenga qué decir.

### D6. El camino del niño

"Es para un niño" cambia la misma pantalla: pregunta el nombre del niño, y **quien lo cuida** acepta por él. Después, una sola pantalla con la piel del niño: su edad y su dibujo. Antes aceptaba el niño con un toque; un consentimiento sobre sus datos le corresponde a quien lo cuida. "Tengo un código de mi familia" abre una hoja encima, sin salir.

### D7. Más detalle, cuando ya sirve

A quien lleva dos semanas y 12 gastos en Principiante, Finko le propone una sola vez ver más detalle. "Probar" pasa a Intermedio.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Aceptar con solo tocar "Continuar" | La ley de datos personales pide una autorización expresa; la casilla es la prueba |
| Preguntar el nivel en una tercera pantalla | Se responde sin saber; D7 lo propone cuando la persona ya vio la app |
| Preguntar de qué tipo es cada cuenta | Es la pregunta que más frena y se puede corregir después |
| Un recorrido que señale cada sección | Son textos que se pasan sin leer; cada sección se explica en su sitio |
| Lista de tareas con avance | Pone deberes antes de dar algo a cambio |

## Consecuencias

- Tocar "Ver mi dinero" crea varias cuentas a la vez con `guardarLugares()` (`ui/lugares.js`), por la misma forma de datos de Mis cuentas.
- La oferta de anotar el salario al crear una cuenta de nómina (227 D3) ya no tiene entrada desde el primer uso; sigue en el código de Mis cuentas.
- El computador conserva su guía de Inicio sin cuentas.
