# ADR 229 - Tu letra y tus categorías (Etapa 3 de la nueva etapa de mejoras)

**Estado:** Aceptada y aplicada (2026-12-17, SW v957).
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido: un tamaño de letra propio en Ajustes y administrar las categorías, puntos 12 y 13 del pedido del 2026-12-17); Claude Opus 5.5 (implementación).
**Relación:** **Completa** el [ADR 058](058-categorias-personalizadas-globales.md), que dejó "renombrar y eliminar una categoría personalizada" fuera de su alcance. **Usa** la escala de letra del sistema del [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) (la letra al 100, 115 y 130 % que ya miden las pruebas) y la regla de retiro seguro de CAT.1c (el selector conserva la categoría retirada cuando el registro ya la tenía). Guarda la letra igual que el tema (`fk_theme`, [ADR 136](136-ajustes-del-adulto-en-el-telefono.md) D1): en este teléfono.

---

## Contexto

1. **Finko ya sigue la letra del sistema.** `<meta name="text-scale" content="scale">` hace que la raíz tome el tamaño del teléfono, y todos los tamaños salen de `rem`. Las pruebas de teléfonos miden cinco anchos con la raíz al 100, 115 y 130 %. Faltaba un control propio para quien no sabe cambiar la letra del teléfono o la quiere distinta solo en Finko.
2. **Una categoría propia era para siempre.** Se crea desde el formulario del gasto o del fijo y después no se puede corregir, cambiar de ícono ni quitar (ADR 058, "Lo que queda fuera"). Un error de escritura queda fijo y bloquea el nombre correcto.
3. **Los registros guardan el nombre de la categoría, no un id** (`Gasto.categoria`, `Compromiso.categoria`, `Presupuesto.categoria`). Cambiar el nombre obliga a cambiar cada registro que lo usa.

## Decisión

### D1. Tamaño de la letra, en este teléfono

En Ajustes ("La app en este teléfono"; en el escritorio, "La app"), una fila **"Tamaño de la letra"** con cuatro opciones: **Pequeño (90 %)**, **Normal (100 %)**, **Grande (115 %)** y **Muy grande (130 %)**, y una muestra con una cifra y una frase de Finko.

- Se aplica en el acto y a toda la app: cambia el tamaño de la raíz, igual que la letra del sistema, así que todo lo que se mide en `rem` crece junto.
- **Se multiplica con la del sistema, con un tope:** la letra crece como mucho hasta el 130 % de la letra normal (20,8 px), el tamaño que ya miden las pruebas en los cinco anchos. Si el teléfono ya está en ese tamaño o más, Grande y Muy grande no agregan nada y Finko nunca achica la letra del sistema. Pequeño siempre aplica.
- **Se guarda en este teléfono** (`fk_letra`, junto a `fk_theme`), no en `fk_v1` ni en la nube: la letra cómoda en el celular no es la del computador.
- Las cifras grandes siguen ajustándose para caber (`cifra-que-cabe`, ADR 199 D9).

### D2. Lo que se queda en píxeles

La auditoría contó 34 tamaños en píxeles. Revisados uno por uno, **casi todos son del modo niño** (su propia escala) o **iniciales de un logo dentro de una caja de tamaño fijo** y rótulos de gráficas que deben caber doce en una fila: esos se quedan en píxeles, porque crecer los sacaría de su caja. Se pasan a `rem` los que son texto para leer y viven en cajas que crecen:

- Los campos de texto del teléfono pasan de 16 px a `max(16px, 1rem)`: siguen sin provocar el zoom de iOS y ahora crecen con la letra.
- Las iniciales de las tejas de 2,75 rem (cuenta y deuda) pasan a rem, como su caja.

### D3. Tus categorías, en Ajustes

En Ajustes ("Tus datos"), una fila **"Tus categorías"**:

- **Las tuyas**, cada una con su ícono, dónde se ofrece (Gastos o Gastos fijos) y cuántos registros la usan ("12 gastos y 1 gasto fijo").
- **Nueva categoría:** nombre, ícono y dónde se ofrece, con las mismas reglas que al crearla desde un formulario (el validador del ADR 058 D4, que pasa a `infra/` para que Ajustes lo use sin importar el dominio de Gastos).
- **Cambiar nombre e ícono.** El nombre nuevo se escribe en una sola operación en cada gasto, gasto fijo y límite que usaba el viejo, y se guarda una vez. Con la nube activa, cada registro cambiado viaja en la siguiente sincronización, sin trabajo extra (la huella por registro del ADR 096 D4 lo detecta).
- **Las de Finko están protegidas:** no se renombran ni se borran. La fila lo dice en una línea.

### D4. Archivar una categoría

"Archivar" la saca de los formularios (Gastos, Gastos fijos y Límites) y deja todo lo guardado como está: sus gastos conservan nombre, ícono y color, y siguen en Movimientos, Análisis y los filtros. En la lista queda con "Archivada" y **"Reactivar"**.

- Si se edita un registro que tiene una categoría archivada, el formulario la sigue mostrando elegida (la regla de CAT.1c): corregir el monto no le cambia la categoría.

### D5. Borrar una categoría, sin perder ningún registro

- **Sin registros:** se borra, con Deshacer.
- **Con registros**, la hoja ofrece dos salidas: **"Pasar sus N registros a otra categoría"** (una de Finko o tuya, de la misma sección) o **"Archivarla"**. Nunca se borra un registro.
- Si tenía un límite: pasa a la categoría elegida si esa no tenía uno; si ya tenía, se queda el de la categoría elegida y la hoja lo dice antes de confirmar.

## Alternativas descartadas

- **Guardar en cada registro el id de la categoría.** Haría el renombre gratuito, pero exige migrar cada gasto, fijo y límite, cambia el formato de exportación e importación y toca todas las vistas que leen `categoria`. El renombre en bloque cuesta una pasada y no cambia el schema.
- **Ocultar también las categorías de Finko.** El plan lo proponía; queda fuera de esta etapa porque el pedido fue administrar las propias y proteger las del sistema. Se puede sumar después sin cambiar esta decisión.
- **Un deslizador continuo de letra.** Cuatro pasos con nombre se entienden sin explicación y son los que las pruebas pueden medir.
- **Guardar la letra en `fk_v1` y sincronizarla.** El teléfono y el computador tienen pantallas distintas; la misma letra no sirve para los dos.
- **`zoom` en vez del tamaño de la raíz.** Escala también los bordes, los íconos y los toques, y no se combina con la letra del sistema.

## Consecuencias

- Las pruebas de teléfonos con la raíz al 115 y 130 % cubren también la letra propia, porque el mecanismo es el mismo; el tope evita combinaciones que nadie midió.
- Un nombre renombrado que coincide con el de otra propia o una de Finko se rechaza, igual que al crearla.
- Exportar e importar sigue igual: el gasto lleva el nombre de su categoría, y una categoría propia importada sigue sin recrearse en el catálogo (limitación conocida del ADR 058).
