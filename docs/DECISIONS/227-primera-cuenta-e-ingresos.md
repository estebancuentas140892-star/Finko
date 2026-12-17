# ADR 227 - Primera cuenta e ingresos (Etapa 2 de la nueva etapa de mejoras)

**Estado:** Aceptada y aplicada (2026-12-17, SW v949).
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido: el "+" de Mis cuentas con ingresos, la primera cuenta al empezar, tipos de ingreso de Colombia sin duplicados y poder archivar una cuenta; aprobó en una tarjeta de decisión que el "+" abra una hoja con Ingreso, Cuenta e Ingreso que se repite); Claude Opus 5.5 (implementación).
**Relación:** **Acota** el [ADR 080](080-mis-cuentas-un-primario-y-lo-informativo-al-pie.md) D2 (el primario de Mis cuentas deja de ser solo "Nueva cuenta" en el teléfono). **Amplía** el [ADR 182](182-gastos-cada-cosa-con-su-forma-y-su-color.md) D8 (la hoja "Agregar" suma un grupo) y la guía de primeros pasos del [ADR 215](215-orientacion-vacios-y-tino-en-el-telefono.md) D5 (la primera cuenta se puede crear antes de entrar). Usa la regla de una sola cuenta exenta del [ADR 165](165-el-4x1000-segun-la-cuenta.md) y el `ingresoId` del [ADR 052](052-pagos-automaticos.md) D2. No toca el ADN ni el schema (sigue en v60): `activa` e `ingresoId` ya existían. Sin servicios nuevos ni costos.

---

## Contexto

La auditoría de la nueva etapa encontró cuatro fricciones alrededor del dinero que entra:

1. **El "+" de Mis cuentas solo agregaba cuentas.** "Ingreso fijo" y "De una vez" vivían al final de la pantalla, fuera de la vista en un teléfono de 360 px.
2. **La primera cuenta se pedía después de entrar**, con la guía "0 de 3" de Inicio. Quien no la veía empezaba a registrar gastos sin cuenta.
3. **Doce tipos de ingreso, sin agrupar**, y faltaban los de Colombia: prima de servicios, horas extras, cesantías, trabajo independiente y servicios prestados.
4. **Un salario anotado a mano como "de una vez" no quedaba unido a su ingreso fijo** (`ingresoId` solo lo ponían el crédito automático y "Distribuir"), así que Finko lo seguía esperando y podía volver a proponerlo.

Y no había forma de **dejar de usar una cuenta** sin borrarla: eliminar no se deshace y deja sus movimientos sin cuenta.

## Decisión

### D1. El "+" de Mis cuentas también agrega ingresos (teléfono)

La hoja "Agregar" (ADR 182 D8) suma un tercer grupo, **"Dinero que entra"**, con dos filas: **"Un ingreso"** (el ingreso de una vez, `nuevo-ingreso-puntual`) y **"Un ingreso que se repite"** (el ingreso fijo, `nuevo-ingreso`). Cada fila cierra la hoja y abre el formulario de siempre con `registrar-abrir`: no hay formularios nuevos.

- Sin cuentas activas el grupo no aparece: un ingreso necesita una cuenta donde entrar, y Tino ya sugiere empezar por la cuenta.
- El grupo va al final: la hoja sigue siendo, primero, la de las cuentas.
- **Escritorio no cambia:** "Nueva cuenta" abre el formulario de la cuenta y los ingresos siguen a la vista en su columna.

**Por qué se acota el ADR 080 D2.** Esa decisión dejó un solo primario ("Nueva cuenta") porque el ingreso de una vez era un atajo de Registrar. En el teléfono, el "+" de la sección es lo primero que se toca para "agregar algo aquí", y la gente esperaba encontrar el ingreso. Esteban lo aprobó en la tarjeta de decisión del informe. La regla R87 del ADR 080 sigue: el formulario del ingreso de una vez es el mismo de Registrar.

### D2. El botón se nombra con lo que abre

El botón del encabezado de Mis cuentas se llama **"Agregar una cuenta o un ingreso"** (`aria-label`), y el botón central de la barra lo copia. La barra de arriba de escritorio, que abre el formulario de la cuenta, se nombra con su texto visible (`data-barra`, "Nueva cuenta"): con `data-barra`, `_syncPrimarioTopbar` ya no copia el `aria-label` del encabezado. Así lo que se lee coincide con lo que se ve (WCAG 2.5.3) en las cuatro secciones que usan `data-barra`.

### D3. La primera cuenta al empezar, opcional

Aceptados los documentos, y solo si no hay cuentas, el onboarding agrega un paso con Tino: **"¡Listo, {nombre}! Empecemos organizando tu dinero. ¿Dónde lo recibes o lo manejas principalmente?"**, con cinco opciones y **"Lo hago después"** pegado al pie (se ve aunque las opciones no quepan).

| Opción | Qué abre |
|---|---|
| Cuenta de nómina | "Agregar" en su entidad, nombrada "Cuenta de nómina"; al guardarla, ofrece anotar el salario |
| Cuenta de ahorros | "Agregar" en su entidad |
| Cuenta corriente | "Agregar" en su entidad |
| Efectivo | El formulario del efectivo (una pregunta) |
| Otra | "Agregar" en su primer paso (incluye la tarjeta de crédito) |

- El onboarding queda guardado al aceptar los documentos, como antes: cerrar este paso no lo repite.
- Cada opción emite `cuenta:crear` con `{ tipo, nomina }`; Mis cuentas lo recibe (`_crearCuenta`) y abre "Agregar" ya en ese tipo. En escritorio abre el formulario de siempre. Sin datos, `cuenta:crear` hace lo de antes.
- **La cuenta de nómina ofrece el salario.** Al guardarla, Tino pregunta "¿Anotamos tu salario?" en vez del aviso de siempre. "Anotar mi salario" abre el ingreso fijo con el tipo Salario, el nombre y la cuenta puestos, y empieza en "¿Cuánto recibes?" (solo faltan cuánto y cada cuánto). Esto responde "¿Aquí recibes tu salario?" sin preguntarlo: elegir "Cuenta de nómina" ya lo dijo.
- **"¿Es tu cuenta principal?" no se pregunta:** la primera cuenta ya es la principal, y preguntarlo sería un toque de más.

### D4. Los tipos de ingreso en tres grupos

`GRUPOS_INGRESO` (`core/constants.js`) y `CATEGORIAS_INGRESO` sale de él:

| Grupo | Frase | Tipos |
|---|---|---|
| Fijos | Llegan cada mes, casi iguales | Salario, Salario mínimo, Pensión, Arriendo, Subsidio, Cuota |
| Variables | Cambian según lo que trabajes o vendas | Trabajo independiente, Honorarios, Servicios prestados, Comisión, Venta, Rendimientos |
| Adicionales | Llegan de vez en cuando. Las cesantías, anótalas cuando las retires | Prima de servicios, Bonificación, Horas extras, Cesantías, Otro |

- **Los doce nombres de antes se conservan tal cual:** cada ingreso guarda el nombre, así que ningún dato cambia ni hace falta migración. Se suman cinco, cada uno con su ícono del sprite.
- En escritorio, el selector va con `<optgroup>`; en el teléfono, las tejas llevan el rótulo y la frase de cada grupo a todo el ancho de la grilla.
- **Las cesantías** casi siempre llegan al fondo de cesantías, no a la cuenta: la frase del grupo lo dice, sin una regla aparte.
- Un solo "Otro", al final de Adicionales, en vez de un "otro" por grupo: menos vocabulario y el mismo dato de siempre.

### D5. El ingreso de una vez que parece un fijo pregunta si es ese

Al guardar un ingreso de una vez, `ingresoFijoParecido()` (`tesoreria/logic/ingresos.js`, pura) busca un ingreso fijo que:

- esté activo y se cobre como mucho una vez en la cuenta del mes (quincenal, mensual o más espaciado; diario y semanal no),
- **aún no se haya recibido en ese mes** (ningún ingreso de una vez de ese mes lo lleva en `ingresoId`),
- tenga un tipo que no choque (igual, o alguno de los dos sin tipo),
- y un valor a un **15 % o menos** (`TOLERANCIA_INGRESO_PARECIDO`). De varios, el más cercano.

Si lo encuentra, pregunta **"¿Es tu Salario de diciembre?"**: con "Sí, es ese", el ingreso queda unido (`ingresoId`) y Finko lo da por recibido ese mes: no lo vuelve a pedir ni a proponer, y Análisis no lo cuenta dos veces (BUG-039). Con "No, es otro" se guarda suelto, como antes.

### D6. Archivar una cuenta

Archivar es la salida que se puede deshacer; eliminar sigue, como segunda opción.

- **Qué hace:** `activa: false`. La cuenta sale de tu dinero en cuentas, de la lista y de los formularios (todo filtra con `activa !== false` desde antes). **Sus movimientos se conservan.** Su cuota de manejo se apaga con ella (`_sincronizarCuotaManejo` ya seguía a `activa`) y vuelve al reactivarla.
- **Dónde:** "Archivar la cuenta" en la ficha del teléfono, bajo "Ver sus movimientos"; en escritorio, un botón con el ícono `i-archive` antes de la papelera. La confirmación de eliminar ahora dice "Si solo dejaste de usarla, mejor archívala".
- **La confirmación cuenta lo que cambia:** el saldo que sale, que los movimientos quedan, la cuota de manejo que se apaga y **lo que sigue unido a ella** (`unidosACuenta()`: ingresos fijos que llegan ahí y débitos automáticos que salen de ahí), para cambiarlos después. No se cambian solos: Finko no adivina a qué cuenta pasarlos.
- **Deshacer y reactivar:** el aviso trae "Deshacer". Al pie de la lista, **"N cuentas archivadas"** abre una hoja con cada una, su saldo y "Reactivar". Se ve también si todas están archivadas.
- **Al reactivar**, si la cuenta era la exenta del 4x1000 y otra lo es ahora, esta deja de serlo (una sola, ADR 165).

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Un formulario nuevo de ingreso dentro de la hoja "Agregar" | Duplica el de Registrar (R87 del ADR 080): mismo dato, dos puertas distintas |
| Preguntar "¿Aquí recibes tu salario?" en cada cuenta | Un toque de más en todas para el caso de una; elegir "Cuenta de nómina" ya lo dice |
| Paso de la primera cuenta obligatorio | Alarga el onboarding; quien no la sabe de memoria se va. La guía de Inicio sigue para después |
| Renombrar los tipos de antes ("Cuota" a "Cuota alimentaria", un "Otro" por grupo) | Los ingresos guardados dejarían de encontrar su tipo: obligaría a migrar datos sin ganar nada |
| Unir solo el ingreso de una vez sin preguntar | Una venta puede costar lo mismo que el salario; adivinar mal esconde un ingreso fijo que sí falta |
| Pasar solos los ingresos y débitos de una cuenta archivada a otra | Finko no sabe cuál: la persona lo decide (ADN 11, no inventar datos) |
| Archivar desde la hoja de eliminar con un botón "Mejor archivar" | `confirmar()` solo tiene una salida además de cancelar; la ficha ya tiene espacio para las dos |

## Consecuencias

- **Pruebas:** unitarias en `primera-cuenta-e-ingresos.test.js` (hoja con ingresos, paso de la primera cuenta, grupos, `ingresoFijoParecido`, archivadas), `shell-nav.test.js` (nombre de la barra con `data-barra`), `tesoreria.test.js` y `detalle-fila.test.js` (acciones de la cuenta); E2E en `primera-cuenta-e-ingresos.test.js` (los seis D, con 320 px y letra al 130 %), `smoke.test.js` (onboarding con "Lo hago después") y `captura-guiada.test.js` (17 tejas).
- **Límites:** la tolerancia del 15 % no distingue un aumento de sueldo grande; en ese caso Finko no pregunta y el ingreso queda suelto, como antes. Un ingreso fijo unido a una cuenta archivada sigue apuntando a ella hasta que la persona lo cambie: la confirmación lo dice.
