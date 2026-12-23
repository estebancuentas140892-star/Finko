# ADR 293 - En el teléfono, el + pregunta lo de la sección donde se toca

**Estado:** Aceptada. Aplicada en Día a día, Fijos, Deudas y Límites (MANO.3); en Inicio, en curso (MANO.4).
**Fecha:** 2026-12-23
**Autores:** pedido directo ("si estoy en Fijos, lo que quiero anotar es de Fijos"), con el lienzo de Claude Design ("El + según la sección" y "Apunte rápido"), aprobado por el usuario. Claude Opus 5.6 (implementación).
**Relación:** **supera** la D1 del [288](288-un-solo-formulario-desde-el-mas.md) (el + abría lo mismo en todas partes) y su alternativa rechazada "que el + abra lo de la sección". **Conserva** del 288 el formulario único, el borrador y los avisos. **Precisa** el [275](275-una-sola-pantalla-para-anotar.md) y el [282](282-registrar-es-la-puerta-para-contar.md) (la frase se lee según dónde se dice). **Cierra** de la tabla del [289](289-la-seccion-no-repite-el-mas.md) D3 el límite de una sola parte, que el [290](290-limites-dice-cuanto-queda.md) D7 dejaba en el formulario anterior.

---

## Contexto

El 288 rechazó que el + abriera lo de la sección por dos razones: era impredecible y escondía la voz y la foto. En el uso pasó lo contrario. Quien está en Fijos y toca el + quiere pagar o crear un fijo, y lo que veía era una pregunta general con doce opciones. El diseño aprobado resuelve las dos objeciones: la pantalla tiene la misma forma en las cuatro secciones, y la caja con la voz y la foto sigue arriba.

## Decisión

### D1. Cuatro secciones preguntan lo suyo

| Sección | Pregunta | Debajo de la caja |
|---|---|---|
| Día a día | ¿En qué gastaste? | con qué se pagó y lo que más se anota |
| Fijos | ¿Qué pago fijo es? | pagar el que falta o crear uno por lo que es |
| Deudas | ¿Qué deuda es? | abonar a una o agregar la nueva por a quién se le debe |
| Límites | ¿Cuál es tu límite? | toda la categoría o solo una parte |

La forma no cambia: caja, formas de contarlo, opciones y "Anotar otra cosa", que abre los doce tipos. Las demás secciones siguen con "¿Qué anotamos?".

### D2. Lo que se paga va antes que lo que se crea

Si falta algo por pagar, se abre en pagar. Si no hay nada que pagar, no se pregunta: solo se crea. Crear empieza por lo que es (servicio, arriendo, tarjeta, una persona), porque de eso salen la categoría, las palabras y si el valor cambia.

### D3. La frase se lee según dónde se dice

"Internet 95 mil" es un gasto en Día a día y un pago fijo en Fijos; "Restaurantes 300 mil" es un límite en Límites. Solo se cambia lo que da para las dos cosas. Un almuerzo dicho en Deudas sigue siendo un almuerzo: se avisa "Esto parece un gasto", se guarda en Día a día y la persona se queda en Deudas. "No, es una deuda" conserva lo dicho.

### D4. Dentro de una deuda o de un pago fijo, ya viene elegido

La barra de abajo aparece también en esas dos hojas. Su + pregunta solo cuánto fue: la cuota a un toque u otro valor. La barra es una copia que vive mientras la hoja está abierta (`barra-en-hoja.js`), porque la hoja deja el fondo sin toques.

### D5. Se dice dónde quedó, con las mismas palabras

"Quedó en Fijos", con "Ver" y "Deshacer", igual si se dijo, se escribió o se llenó a mano (`quedo-en.js`). Un ingreso dice "Quedó en Movimientos": es donde se busca.

## Lo que se apartó del lienzo

- La tarjeta de crédito se agrega como hoy. Su diseño nuevo todavía no está aprobado.
- El interés se escribe con la unidad de hoy. "Al mes" y "Al año" se están decidiendo.
- Un límite no sugiere un valor para Ropa: falta aprobarlo.

## Alternativas rechazadas

- **Que el + abra directo el formulario.** Es lo que rechazó el 288, y sigue rechazado: esconde la caja.
- **Leer toda frase como si fuera de la sección.** "Almuerzo 18 mil" en Deudas crearía una deuda.
- **Llevar a la persona a donde quedó lo guardado.** La saca de lo que estaba haciendo; "Ver" la lleva si quiere.

## Consecuencias

- Una sección nueva con su propia pregunta es una entrada en `SECCIONES` (`anotar-seccion.js`).
- El aviso al guardar un gasto cambió de "Anotaste ..." a "Quedó en Día a día" en toda la app del teléfono.
- El computador no cambia.
