# ADR 267 - Ajustes con el diseño nuevo, en el teléfono

**Estado:** Aceptada y aplicada (2026-12-21, SW v1031).
**Fecha:** 2026-12-21
**Autores:** diseño en Claude Design aprobado por la persona dueña del proyecto ("realiza los cambios sugeridos"); Claude Opus 5.5 (implementación).
**Relación:** **Cambia** el [ADR 250](250-ajustes-mas-simple.md) y el [ADR 265](265-ajustes-solo-lo-que-sirve.md) en el teléfono: grupos, orden y forma de las filas. **Conserva** el [ADR 112](112-ajustes-como-indice-en-el-telefono.md) D2 (la fila que tiene más adentro se despliega en su sitio) y el [ADR 142](142-formularios-por-tarea.md) D7 (el nombre se cambia en su mini-hoja). El computador (desde 1024 px) no cambia.

---

## Contexto

Para quien no sabe de finanzas, Ajustes era una lista de 11 filas iguales que había que abrir para saber qué hacía cada una. El diseño pidió: tres o cuatro grupos con título corto, cada fila con ícono, nombre de dos o tres palabras y una línea de para qué sirve; arriba una tarjeta con el nombre y el nivel que se cambia con un toque; "Valores al día" para leer; "Borrar todo" al final, aparte y en rojo; toques de 44 px como mínimo y todo en una o dos pantallas.

## Decisión

### D1. Cuatro grupos y "Borrar todo" aparte

`_renderTelefono()` (config/view.js) pinta **Tú** (la tarjeta, Mostrar centavos, Impuestos, Tus categorías, Familia), **Valores al día**, **Tu información** (Guardar una copia, Recuperar tus datos, Copia en la nube, Proteger tus datos) y **Finko** (Recordatorios, Instalar app, Compartir Finko, Centro Legal, Buscar actualización). "Borrar todo" va después, fuera de los grupos, con borde y título rojos; abre la misma hoja de siempre (ADR 226 D1).

### D2. La tarjeta de tu nombre y tu nivel

Inicial, nombre y un lápiz que abre la mini-hoja del nombre (la misma de `#form-perfil`). Los tres niveles son botones con `aria-pressed`: un toque elige (acción `config-nivel`, igual que el radio del computador). Debajo, una frase corta por nivel (`corta` en `NIVELES`, infra/nivel.js).

### D3. Lo que se hace de una vez es una fila que lo hace

Guardar una copia (`exportar-datos`), Recuperar tus datos (`importar-datos`), Impuestos (`abrir-perfil-fiscal`), Compartir Finko (`compartir-finko`), Buscar actualización (`buscar-actualizacion`) y Mostrar centavos (interruptor en la fila) ya no se despliegan. Guardar una copia avisa en ámbar si nunca se guardó o va atrasada. "Reparar la app" sale debajo de Buscar actualización solo después de buscar.

### D4. Valores al día para leer

Tarjeta sin filas tocables: dólar (TRM), salario mínimo y tasa de usura como "Interés máximo", cada uno con una línea en palabras simples. La inflación ya no se muestra en el teléfono. El interruptor de consultar en internet (ADR 223 D4) queda en el pie, con su estado dicho.

### D5. Lo que el diseño no traía se conserva

El diseño partió de una lista sin Familia, Candado, Copia en la nube, Recordatorios, Instalar ni Centro Legal. No se quitan funciones: entran como filas con la misma forma. El candado, la contraseña de la copia y el borrado del navegador se unen en **Proteger tus datos**. "Instalar app" sale solo si Finko no está instalada. "Acerca de Finko" sale: su versión va en la línea de Buscar actualización.

## Alternativas rechazadas

- **Quitar lo que el diseño no traía.** Dejaba sin candado, nube ni recordatorios a quien ya los usa.
- **Aplicarlo también al computador.** Allá el panel se pinta abierto (ADR 112 D6) y no tiene el problema de las filas cerradas.
- **El nombre en un campo dentro de la tarjeta.** En el teléfono todos los datos de Ajustes se cambian en su mini-hoja (ADR 142 D7); el lápiz la abre directo.

## Consecuencias

- `config-fila` con `data-fila="perfil"`, `"datos"`, `"impuestos"`, `"compartir"` y `"acerca"` ya no existe en el teléfono; la hoja del avatar lleva al título `#config-perfil-title`, que ahora es el nombre de la tarjeta.
- Los estilos viven en `styles/identidad.css` (sin capa), porque las reglas del teléfono del ADR 136 ya están allí y ganan a la capa `components`.
- Con Intermedio, el panel mide unos 1.650 px a 390 px de ancho (prueba en `movil-mv2.test.js`).
