# ADR 324 - Registrar y la primera vez, con el estilo de Inicio

**Estado:** Aceptada y en la app (2026-12-27, SW v1102). El usuario la aprobó sobre tres muestras hechas con la app; D9 se decidió al programar.
**Fecha:** 2026-12-27
**Autores:** Linay (pidió, corrigió cada muestra y escogió). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **cambia** el [293](293-el-mas-pregunta-lo-de-la-seccion.md) (el + de Día a día, el orden de los tipos y dónde se pregunta qué se anota), las pantallas del [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) y, en el computador, el [079](079-armazon-de-escritorio-una-identidad-un-primario-una-navegacion.md) D2. **Conserva** el [298](298-el-mas-solo-registra.md): el + solo registra.

---

## Contexto

El usuario vio que Registrar y la primera impresión "parecen apps totalmente diferentes" a lo demás. Además:

- Hablar y leer un documento son lo que ahorra trabajo, y pesaban menos que escribir. A la vez, a algunas personas les costó encontrar cómo escribir a mano.
- Los botones estaban arriba, lejos del dedo. Foto y mensaje pedían un paso más.
- Los bancos de la primera vez salían pequeños y de un color plano, distintos a como se ven en el resto de Finko.
- El título del nombre se partía en tres renglones y Tino estaba "puesto allí por ponerlo".

## Decisión

### El +

- **D1. Hablar y Leer documento pesan igual:** mismo tamaño y mismo dorado, abajo, al alcance del pulgar. Leer documento trae Foto y Archivo, a un toque. Debajo, en plata, Mensaje y Escribir. Son las mismas en Inicio recién llegado (`ui/formas.js`).
- **D2. Arriba, "Puedes decir":** frases de ejemplo de lo que se está anotando. Finko entiende todas las que propone (lo revisa una prueba).
- **D3. En medio, los campos a la vista,** para que se vea qué se puede llenar. Al tocar uno, los ejemplos y las formas dejan su lugar a Guardar y al teclado.
- **D4. Cinco tipos:** Gasto, Ingreso y Préstamo arriba; Transferencia y Retiro abajo. Un retiro es una transferencia a Efectivo, y antes estaba escondido dentro de ella.
- **D5. La categoría va junto a "¿En qué fue?",** en los tres niveles. Se escoge sin escribir y se llena sola al escribir. Un gasto sin nombre se llama como su categoría.
- **D6. Qué se va a anotar solo se pregunta en Inicio.** Día a día usa la misma pantalla, solo para gastos. Fondo, Reservas, Metas, Inversión y Me deben preguntan lo suyo, como ya hacían Fijos, Deudas y Límites. Donde no se anota nada propio (Movimientos, Calendario, Análisis, Más, Ajustes) el + es el de Inicio; en Mis cuentas, con Transferencia puesta.

### La primera vez

- **D7. El nombre:** Tino grande saluda por el nombre mientras se escribe ("¡Hola, Ana!"). Todo lo que se toca va en el cuadro de abajo.
- **D8. Los lugares,** grandes, con el metal vivo de cada entidad y las puntas de los cuadros: el primero, como el logo; el segundo, su espejo; los del medio, redondos.
- **D10. "¿Dónde tienes tu dinero?" se compone como el nombre** (2026-12-27, a pedido del usuario): Tino con la libreta dice "Toca un lugar y dime cuánto hay", y debajo va el cuadro con la pregunta y los lugares, de a tres. Igual en Inicio sin cuentas. Antes eran un título suelto y, en Inicio, Tino a un lado.

### El computador

- **D9. Una sección que trae su botón ("Registrar gasto") ya no muestra además "Registrar".** En las demás, sigue. La tecla N abre las tejas en todas.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Hablar grande y el documento como un botón más | "ese es tan importante como hablar" |
| Botones arriba y campos abajo | no se alcanzan con una mano |
| Abrir el + con el teclado puesto, como antes | tapa las formas de contarlo |
| Una lista aparte de categorías debajo de los campos | alarga la pantalla; junto al nombre es la misma pregunta |
| El nombre sin Tino, o Tino pequeño al lado | no convenció: el usuario pidió el cuadro de una versión con el saludo de la otra |

## Consecuencias

- En el + de Inicio se puede empezar a escribir con un toque más que antes; a cambio, hablar y el documento se ven siempre.
- "¿En qué gastaste?" con las tejas de "¿Con qué pagaste?" ya no se abre desde el +. La caja de texto sigue, detrás de "Mensaje".
- Fijos, Deudas, Límites, Ahorro y Me deben conservan el dibujo anterior del + hasta su turno: solo cambia lo que preguntan.

## Verificación

- `tests/unit/apunte.test.js`, `anotar-seccion.test.js`, `primeros-pasos.test.js` y `shell-nav.test.js`.
- `tests/e2e/apunte.test.js`, `boton-central.test.js` y `primer-uso.test.js`: cada sección, los tres niveles, 320 a 430 px, claro, oscuro y accesibilidad.
- Falta un iPhone y un Android reales.
