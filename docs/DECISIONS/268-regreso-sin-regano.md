# ADR 268 - Regreso sin regaño: ponerse al día en un minuto

**Estado:** Aceptada y aplicada (2026-12-22, SW v1036).
**Fecha:** 2026-12-22
**Autores:** pedido de la persona dueña del proyecto ("que las personas sientan las ganas de estar en Finko, algo como Duolingo", y pensar siempre en quien "casi no visita la app y la deja a medias"); aprobó la maqueta en una tarjeta de decisión. Claude Opus 5.6 (diseño e implementación).
**Relación:** **Respeta** el [ADR 008](008-mecanicas-de-habito.md) (sin rachas, sin medir aperturas) y el [ADR 101](101-finko-del-adulto-decide-no-ensena.md) (sin vitrina de logros). **Usa** el ajuste de saldo del [ADR 143](143-todo-cambio-de-saldo-deja-registro.md) D3, la voz del [ADR 242](242-cuentale-a-finko.md) y el extracto del [ADR 264](264-leer-el-extracto-del-banco.md). **Amplía** el [ADR 127](127-identidad-bosque-y-sol.md) D6: Tino gana dos lugares.

---

## Contexto

1. Quien volvía después de días veía el mismo Inicio, con un saldo que ya no era el suyo y pagos vencidos. Ponerse al día pedía anotar cada gasto olvidado: es el momento en que se deja la app.
2. Finko no guarda cuándo se abre, y no debe empezar a hacerlo (ADR 008).

## Decisión

### D1. Cuándo sale

En el teléfono, tras **5 días** sin anotar nada (`regresoPendiente()`, `infra/regreso.js`), con una cuenta activa y algún gasto o ingreso. El día es el de la creación del último registro, no el de la fecha del gasto. "Ahora no" y "Listo" guardan `config.regresoVisto` (sin subir el schema): los 5 días vuelven a contar desde ahí. La tarjeta nunca dice cuántos días pasaron.

### D2. Finko trae lo que sabe; la persona cambia lo que no esté bien

La hoja "Ponte al día" muestra el saldo de cada cuenta y los pagos vencidos o de hoy, con "Sí" o "Todavía no". Un pago sin contestar sigue pendiente. Nada se guarda hasta "Listo".

### D3. La diferencia se explica sola

Un pago marcado sale de la cuenta que bajó lo suficiente para cubrirlo. Si ninguna bajó, queda sin cuenta: el saldo confirmado ya lo trae descontado. Lo que no se explica queda como "Ajuste de saldo", no como un gasto inventado. No se calcula el 4x1000: la cuenta queda en lo que la persona dijo, y ya está adentro.

### D4. Contar un gasto o leer el extracto no pierde lo escrito

Las dos salidas cierran la hoja, y la tarjeta pasa a "Sigue donde ibas". Lo que se anote por ese camino mueve el saldo y achica la diferencia. El borrador vive en memoria: si se cierra Finko, se empieza de nuevo.

### D5. Tras 30 días se empieza desde hoy

La hoja no pide recordar gastos. Sí pregunta por los pagos pendientes, agrupados por cuenta de cobro: sin eso, Inicio seguiría diciendo que están vencidos.

### D6. Un solo Tino

Mientras la tarjeta está a la vista, "Tus primeros pasos" y la hamaca esperan.

## Alternativas descartadas

- **Racha o contador de días:** castiga justo a quien vuelve (ADR 008).
- **Anotar la diferencia como gasto en "Otros":** ensucia Análisis con algo que no se sabe si fue un gasto.
- **Preguntar de qué cuenta salió cada pago:** otra pregunta para algo que el saldo ya dice.
- **Mostrarla en escritorio:** quien casi no entra usa el teléfono; se puede sumar después.

## Consecuencias

- Los gastos olvidados no aparecen en Análisis: solo su efecto en el saldo.
- Si dos pagos se parecen, la cuenta que Finko elige puede no ser la real; se corrige editando el gasto.
