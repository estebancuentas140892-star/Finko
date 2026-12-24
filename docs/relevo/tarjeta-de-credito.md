# Pedido a Claude Design: la tarjeta de crédito

> Revisado: 2026-12-24. **Estado: por pegar, sin dibujar.** Va después de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), para dibujarla una sola vez con el estilo elegido.
> **Al pegarlo se acepta el punto 6:** las tres soluciones que propuso Claude Design. Nadie las había confirmado.
> **Qué cambió hoy:** el caso de comprar después de pagar el mes (BUG-043, [ADR 295](../DECISIONS/295-errores-pequenos-de-la-revision.md) D2), dónde se crea y dónde se paga ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md)), y dos tarjetas a la vez (BUG-057).
> El texto original se perdió en un chat. Este se rearmó con el pedido anterior y la lista de lo que faltaba.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Escríbeme en español sencillo.

ANTES DE DIBUJAR
- Lee completa la página "Contexto", en Sistema Finko, y revisa Registrar, Día a día, Fijos, Deudas, Límites e Inicio.
- Lo dibujado y aprobado manda: mismo estilo, componentes, textos y datos.
- "Apunte rápido", el + de Inicio, está aprobado. No lo cambies, salvo lo que pida la tarjeta.
- Si algo de la tarjeta ya quedó dibujado, continúa desde ahí.
- Si no puedes editar este lienzo, dímelo y detente.
Trabaja en las mismas pantallas y borra lo que se reemplaza.

A. LA TARJETA DE CRÉDITO
Funciona como en la vida real: es un medio de pago, no una deuda que se agrega a mano. La deuda aparece sola cuando se usa y baja cuando se paga. Agrega esta regla a "Contexto".

1. Crearla
- Una sola vez, desde "Cuenta" en el +, aunque no deba nada: banco, cupo, lo que ya debe, día de corte y día de pago. Solo el banco es obligatorio.
- Lo que ya debía queda en una sola línea: "Lo que ya debías".
- En Deudas, quita "Tarjeta de crédito" de "A una entidad". Quedan banco o préstamo, almacén y otra. Si escribe "tarjeta", Finko le ofrece crearla como medio de pago.

2. Pagar con ella
- En "¿Con qué pagaste?" salen efectivo, cuentas y tarjetas, con el cupo disponible.
- Al elegirla pregunta "¿A cuántas cuotas?", con 1 ya marcada.
- Al guardar, el gasto cuenta en su categoría, la cuenta del banco no baja, el cupo baja y la deuda sube. Lo dice en una línea: "Quedó en tu tarjeta. Ahora debes $218.000".
- También sirve para pagar un fijo.
- Con dos tarjetas o más, si no dijo cuál, Finko pregunta. No escoge por la persona ni usa una cuenta.
- Si no tiene tarjeta, la agrega ahí mismo sin perder el gasto. Si supera el cupo, avisa y deja guardar.
- El día de corte define si la compra se paga este mes o el siguiente. Dilo en palabras simples.

3. En Deudas
- Una fila por tarjeta, solo si debe algo: cuánto debe, cuánto pagar este mes y hasta cuándo. Al tocarla se ven sus compras.
- En cero, sale de Deudas y sigue disponible para pagar. En Mis cuentas siempre se ve, con lo usado y lo disponible.

4. Pagar la tarjeta
- Se paga desde Deudas o desde Inicio, si está por resolver. El + no ofrece pagarla.
- Pago total, pago mínimo u otro valor, y de qué cuenta sale.
- Bajan la cuenta y la deuda, y se libera cupo. No cuenta otra vez como gasto.
- El pago del mes también baja al pagar una compra a una cuota.
- El pago mínimo incluye cuota de manejo y seguros.

5. Otros casos
- Comprar después de haber pagado el mes: el mes sigue pagado. Esa compra suma a lo que debe y queda para el siguiente. Dilo en una línea: "Diciembre ya está pagado. Esta compra va en el pago de enero".
- Avance: en "Transferencia", la tarjeta aparece en "Sale de". Suben la deuda y el efectivo. No es un gasto.
- Devolución: un botón "Me lo devolvieron" dentro del gasto. La deuda baja.
- Intereses y cuota de manejo suben la deuda y cuentan como gasto.
- El cupo nunca se suma al dinero disponible.

6. Los tres choques que encontraste: usa lo que propusiste
- "Debes $710.000 en compras, más $12.000 de intereses", y se puede pagar hasta $722.000.
- Los intereses cuentan como gasto solo desde ahora. Los gastos de diciembre siguen en $1.286.700.
- La regla es solo para la tarjeta. La cuota de Davivienda sigue igual.

7. Muéstrame
Un gasto con tarjeta de principio a fin, hasta verlo en Deudas; un fijo pagado con ella; pagarla; la tarjeta en cero; un avance; una devolución; una compra antes y otra después del corte; una compra después de haber pagado el mes; elegir entre dos tarjetas; y crearla en medio de un gasto.

B. DOS CORRECCIONES PENDIENTES
1. Límite sugerido para Ropa: cambia $200.000 y $210.000 por $240.000 en "Registrar · Llenar a mano, paso a paso" y en "Límites · Acciones". En toda sugerencia, lo gastado debe quedar por debajo del 80 %.
2. Interés de una deuda con una entidad: agrega "Al mes", ya marcada, y "Al año", porque hay extractos en E.A.

C. ESPACIOS Y TEXTOS, EN LO QUE TOQUES
- Las fichas llenan el renglón, sin huecos a la derecha y sin achicar la letra ni lo que se toca.
- Los textos van de corrido, como "Win+ Fútbol". Solo bajan de línea si no caben.

AL TERMINAR
- Revisa claro y oscuro, en 320, 360, 393 y 430 px, y letra al 130 %. Las cuentas deben cuadrar en todas las pantallas.
- Actualiza las versiones para tocar y "Contexto".
- Dime qué decidiste, qué choca, qué falta y qué otras pantallas se afectan, sin cambiarlas. Detente y espera mi visto bueno. No empieces Ahorro ni otra sección.
```
