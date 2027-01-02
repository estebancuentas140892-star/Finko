# ADR 265 - Ajustes, solo lo que sirve

**Estado:** Aceptada y aplicada (2026-12-21, SW v1028).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto (revisión de Ajustes punto por punto); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Retira** el [ADR 229](229-tu-letra-y-tus-categorias.md) D1 y D2 (tamaño de la letra). **Cambia** el [ADR 250](250-ajustes-mas-simple.md) en qué bloques se unen, el [ADR 226](226-proteger-y-arrancar-bien.md) D4 (Comparte Finko), el [ADR 136](136-ajustes-del-adulto-en-el-telefono.md) D3 ("Más opciones" del respaldo) y el [ADR 112](112-ajustes-como-indice-en-el-telefono.md) D4 (dónde se apagan los atajos). **Extiende** el [ADR 230](230-niveles-de-experiencia.md) con dos piezas: `impuestos` y `centavos`. "Valores al día" (dólar y salario mínimo) no se toca aquí.

---

## Contexto

La persona revisó Ajustes y encontró relleno: cosas que ya están en otro lado (el tema tiene su botón arriba, el informe vive en Análisis, las categorías se crean en cada formulario), cosas que no usa nadie de su público (atajos de teclado, exportar e importar CSV) y cosas de experto que le salen a Principiante (perfil fiscal, centavos). Preguntó además por qué "Tamaño de la letra" muestra "Tu dinero disponible hoy" y pidió que la versión se pueda actualizar desde "Acerca de Finko".

## Decisión

### D1. Sale "Apariencia" entera

- **Tema:** el botón de la barra de arriba lo cambia en un toque en todas las secciones; el interruptor de Ajustes era un segundo camino.
- **Tamaño de la letra:** cada pantalla está diseñada y medida con la letra del teléfono (de 320 a 430 px y hasta el 130 %). Un tamaño propio de Finko obligaba a medir cada sección otra vez. Con él se va la muestra "Tu dinero disponible hoy", que es lo que la persona veía como repetido de Inicio.
- Quien había elegido un tamaño lo tenía en `fk_letra`: `initLetra()` ahora borra esa clave al arrancar, para que nadie quede con una letra que ya no puede cambiar.

### D2. Centavos va con el nivel, y no es de Principiante

Pieza `centavos` (Intermedio y Avanzado). El interruptor pasa al bloque Tu perfil, debajo de "Cómo ves Finko". `centavosActivos()` (infra/nivel.js) es la única pregunta: interruptor encendido **y** nivel que los ve. `f()`, `miles()` y el teclado de Finko la usan. En Principiante todo va redondeado aunque el interruptor esté encendido; el dato guardado no cambia y vuelve a valer al subir de nivel.

### D3. Impuestos no es de Principiante

Pieza `impuestos` (Intermedio y Avanzado). Su lectura, la renta de Análisis, ya era de `analisis-completo`. Lo guardado se conserva.

### D4. Respaldo: guardar, restaurar y borrar

"Respaldo y exportación" pasa a "Respaldo de tus datos". En "Más opciones" queda **Restaurar desde un respaldo** (sin él, el respaldo no sirve para nada al cambiar de teléfono) y el borrado automático del navegador. Salen "Descargar un informe" (vive en Análisis para todos los niveles, ADR 233), "Exportar gastos en CSV" (el respaldo ya lleva todo) e "Importar gastos desde un CSV" (el lector ya lee el extracto del banco, ADR 264). El código del CSV y sus pruebas se quedan hasta decidir si se borran.

### D5. "Tus categorías" solo con alguna tuya

Las categorías se crean en los formularios. La fila sale solo cuando la persona ya tiene alguna propia, porque es el único lugar para cambiarle el nombre, archivarla o borrarla pasando sus registros.

### D6. Atajos de teclado: el interruptor va a su lista

Sale el bloque de Ajustes. El interruptor (WCAG 2.1.4) pasa a la lista de atajos que abre "?", y "?" la abre siempre para poder volver a encenderlos; N y G se apagan con él.

### D7. Comparte Finko: un botón

Solo "Compartir": la hoja del sistema deja elegir dónde (WhatsApp, correo, lo que tenga). Sin esa hoja, el mismo botón copia el enlace y lo dice. Salen los botones WhatsApp, Telegram, Correo y Copiar enlace. "Compartir" de la hoja del perfil hace lo mismo.

### D8. Actualizar va en "Acerca de Finko"

"Acerca de Finko" dice la versión con su número de publicación (`1.0.0 (1028)`), también en la fila cerrada, y debajo "Buscar actualización" y "Reparar la app". La fila "Actualizar e instalar" queda como "Instalar app".

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Quitar "Tus categorías" del todo | se pierde la única forma de corregir el nombre de una categoría propia o borrarla sin perder sus registros |
| Quitar también "Restaurar desde un respaldo" | sin restaurar, el respaldo es un archivo que no se puede usar |
| Apagar `S.config.centavos` al pasar a Principiante | cambiar de nivel no debe cambiar datos (ADR 230 D1); al volver, la persona perdería su elección |
| Quitar los atajos sin interruptor | WCAG 2.1.4 pide poder apagar un atajo de una sola tecla |
| Dejar la letra guardada aplicándose sin el control | quien tenía "Muy grande" quedaría sin forma de volver |

## Consecuencias

- Ajustes en el teléfono pasa de 13 a 11 filas (10 en Principiante, 12 con categorías propias).
- El código de importar y exportar CSV (`dominio/import`, `exportar-gastos-csv`) y el de categorías quedan sin entrada en Ajustes para lo primero; si se decide borrar el CSV, es un cambio aparte. **Se borró el 2026-12-29** (LIM.1): el respaldo lleva todo y el lector lee el extracto. Los gastos que alguien importó antes se conservan y siguen sin tocar el saldo.
