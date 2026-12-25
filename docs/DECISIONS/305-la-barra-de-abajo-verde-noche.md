# ADR 305 - La barra de abajo, en verde noche y de borde a borde

**Estado:** Aceptada. El usuario la escogió en un boceto, la vio en una copia de prueba y aprobó publicarla el 2026-12-25. **Cómo se ve, sustituido por el [307](307-la-barra-con-la-moneda-dorada.md)** el mismo día: siguen la palabra solo en Principiante, lo que se marca en cada ventana y D4.
**Fecha:** 2026-12-25
**Autores:** Esteban (la escogió entre varios bocetos). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **cambia** la barra que flota del [301](301-el-estilo-nuevo.md) D1; el + amarillo que sobresale del [270](270-inicio-por-niveles-en-el-telefono.md) D7, y el color de cada sección en la barra del [272](272-un-color-para-cada-parte.md). **Sustituye** la ficha detrás del ícono del [126](126-inicio-del-adulto-en-el-telefono.md) D8. **Conserva** los cinco puestos y lo que se marca en cada ventana, lo que hace el + ([293](293-el-mas-pregunta-lo-de-la-seccion.md), [298](298-el-mas-solo-registra.md)), el amarillo de "Apunte rápido", el computador y el perfil niño.

---

## Contexto

- La portada de Inicio pasó a verde noche ([304](304-la-portada-de-inicio-verde-noche.md)). Debajo quedaba una barra blanca que flotaba, sin nada en común con ella.
- La barra que flota deja ver la lista por los lados y por debajo, y el + le sumaba 22 px por encima.
- Había tres recetas de la barra, una encima de otra, en tres archivos de estilo.

## Decisión

### D1. De borde a borde, en verde noche

Pegada abajo, con las esquinas de arriba redondas (28) y el mismo degradado de la portada de Inicio, con la luz en la esquina de abajo a la izquierda. Es igual en claro y en oscuro. El verde llega hasta el final de la pantalla, debajo de la franja de gestos.

Mide 76 px más esa franja, en los tres niveles y con cualquier tamaño de letra.

### D2. El dorado dice dónde está la persona

- La ventana abierta lleva el ícono y el nombre en dorado. Las demás, en gris verdoso.
- Los dos tonos tienen casi la misma luz: por eso el nombre abierto va además en negrilla y su ícono con el trazo más grueso.
- La barra ya no toma el color de cada sección. Ese color sigue en la portada.
- Lo que se abre desde Más marca Más.

### D3. El +, en crema y dentro de la barra

- Un círculo crema de 46 px, a la altura de los demás. Todo su puesto se puede tocar.
- **Solo en Principiante lleva escrito "Registrar",** y ahí el círculo baja a 40 para que el nombre quede en la línea de los otros. Intermedio y Avanzado ven el + solo.
- El lector de pantalla dice "Registrar" en los tres.

### D4. Lo que va encima deja aire

- Las listas terminan 16 px antes de la barra.
- Los avisos (con "Deshacer", versión nueva, instalar) quedan 12 px por encima.
- La barra que va dentro del detalle de una deuda o de un pago fijo es la misma.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| La hoja que baja hasta la barra, como una pestaña | Al usuario le llamó la atención, pero no lo convenció |
| Dejar "Registrar" en los tres niveles | Quien ya usa Finko sabe qué hace el +, y solo queda más limpio |
| Quitar "Registrar" también en Principiante | A quien empieza le dice qué hace el botón más importante |
| Un color por sección sobre el verde | Varios no se leen sobre verde noche, y el dorado se entiende igual en todas |

## Consecuencias

- Una sola receta: `styles/aspecto.css`, sección 4. Se borraron las dos anteriores.
- `--barra-alto` mueve el final de las listas y la altura de los avisos. `--barra-mas` y `--barra-mas-abajo` dicen el tamaño y la altura del +.
- Tokens nuevos: `--fk-barra-tinta`, `--fk-barra-aqui` y `--fk-barra-mas`. Salieron los cuatro de la barra anterior.
- La palabra depende de la pieza `nombre-registrar` (`modules/infra/nivel.js`).
- En Intermedio y Avanzado, en un teléfono lento, "Registrar" se alcanza a ver un instante mientras Finko abre.

## Verificación

- Medida en 16 ventanas, a 320, 360, 393, 430 y 768 px, con letra al 100 y al 130 %, con y sin franja de gestos, en los tres niveles, con datos y vacía, sin nada tapado.
- `tests/unit/portadas.test.js`: los nombres y el dorado sobre los tres tonos del degradado.
- `tests/e2e/boton-central.test.js` y `tests/e2e/telefonos.test.js`: los bordes, el +, la palabra por nivel y el final de las listas.
- Falta verla en un iPhone y un Android reales.
