# ADR 221 - Mostrar centavos, una opción de Configuración

**Estado:** Aceptada. Aplicada en CEN.1 (2026-12-16).
**Fecha:** 2026-12-16
**Autores:** el pedido del usuario (2026-12-16: "poner los valores con dos decimales o redondeados, por ejemplo $5.000 o $5.000,60"); Claude Opus 5.5 (implementación).
**Relación:** **Extiende** el [ADR 120](120-separador-de-miles-en-todos-los-campos-de-dinero.md) (el separador de miles de los campos de dinero) y el [ADR 142](142-formularios-por-tarea.md) D3 (el teclado de Finko). **Respeta** el [ADR 003](003-tono-neutral-profesional.md) (lenguaje) y el [ADR 218](218-un-teclado-para-cada-dato.md) D5 (la coma del porcentaje). Sin migración.

---

## Contexto

Finko maneja pesos enteros: `f()` redondea ("$5.001"), `miles()` y `desdeMiles()` solo conocen dígitos (una coma escrita se perdía y "5.000,60" se leía 500.060) y el teclado de Finko trae "000" en lugar de la coma. Hay cobros, rendimientos y extractos con centavos (y los fijos en dólares, USD.2, dan pesos con decimales al convertir). La mayoría de las personas no los quiere ver: en Colombia los precios se dicen redondos.

## Decisión

### D1. Una opción, apagada por defecto

"Mostrar centavos" en Configuración (`S.config.centavos`, grupo "La app"; en el teléfono, la fila "Centavos"). Apagada, nada cambia. Se guarda con la configuración y viaja con la nube como el resto de `config`.

### D2. Los centavos se dicen solo si los hay

Con la opción encendida, `f()` escribe "$5.000,60" cuando el monto trae centavos y "$5.000" cuando es redondo. Así una lista de valores redondos se ve igual que antes y lo que trae centavos no se esconde. La lectura en palabras dice "cinco mil pesos con sesenta centavos".

### D3. Los campos de dinero leen la coma

`miles()` conserva la coma y hasta dos decimales ("5.000,6"); `desdeMiles()` lee el campo ("5.000,60") y lo que entrega el formulario ("5000.6"). Un punto seguido de tres dígitos sigue siendo de miles. Los montos se guardan como número con hasta dos decimales; `monto` sigue siendo un número y nada más cambia de forma.

### D4. El teclado de Finko cambia "000" por la coma

Como el modo decimal de las tasas (ADR 218): la coma va una vez y después caben dos dígitos. Con el teclado del teléfono, el campo pide `inputmode="decimal"`.

## Alternativas rechazadas

- **Siempre dos decimales ("$5.000,00")**: alarga todas las cifras de la app para un caso minoritario.
- **Centavos siempre, sin opción**: cambia la cara de la app para todos y quita el "000", la tecla más usada del teclado.
- **Una opción por formulario**: el mismo valor se vería distinto según dónde se mire.

## Consecuencias

- **Positivas:** quien lo necesita registra el valor exacto; quien no, no ve diferencia.
- **Negativas:** con la opción encendida no hay "000" en el teclado de Finko. La mesada de los niños (`infra/mesada.js`, `nino/logic.js`) sigue pidiendo pesos enteros: con centavos escritos, su formulario avisa "Escribe cuánto". Apagar la opción con montos con centavos guardados los muestra redondeados; los datos no cambian.
