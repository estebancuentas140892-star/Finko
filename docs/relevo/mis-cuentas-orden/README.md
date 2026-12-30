# El orden de Mis cuentas

> **Para qué sirve este archivo:** cómo se ordena la sección con las tarjetas nuevas, según lo que dijo Esteban el 2026-12-30. Sin programar y sin aprobar.

**Escogido:**

- Dos cuadros en el borde de la portada: **"Lo tuyo"** (cuentas, efectivo e ingreso) y **"Crédito"** (las tarjetas). "Prestado" se cambió por "Crédito", que es la palabra escrita en la tarjeta. Adentro sigue diciendo "Es dinero prestado: no suma arriba".
- En la billetera, el ícono de la derecha va en su borde derecho: "Ver compras" y "Retirar".
- El billete va completo y entra detrás del cuero, sin corte ni franja vacía.
- El fondo claro de la app le gusta: es suave y no molesta a la vista. Es el de hoy (ADR 360).

**Falta que escoja:**

1. El billete de Efectivo, más parecido a uno de verdad: el valle del Cocora (recomendada), el vueltiao o la orquídea. Reemplaza al del 2026-12-29. No copia ninguno real.
2. Cómo se distingue la corriente de la de ahorros: dibujo y palabra (recomendada), chequera o colores al revés.

**Propuesto por Claude, sin respuesta:**

- "Agregar cuenta" e "Ingreso fijo" salen: se crean desde el + (ADR 289 D3), cuando el + ya pida el cupo de una tarjeta y un ingreso que todavía no llega.
- "Solo informativo", que hoy sale vacío (BUG-069), se quita.
- "Repartir mi ingreso" queda adentro, al tocar el sueldo.

Se rehace con [`opciones.mjs`](opciones.mjs) (`FK_SOLO=billete`, `tipo` o `credito`) y [`billetes.mjs`](../billete/billetes.mjs).
