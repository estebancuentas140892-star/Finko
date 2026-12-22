# ADR 269 - Tu semana con Tino: un motivo para volver cada lunes

**Estado:** Aceptada y aplicada (2026-12-22, SW v1037).
**Fecha:** 2026-12-22
**Autores:** pedido de la persona dueña del proyecto ("que las personas sientan las ganas de estar en Finko, algo como Duolingo"); aprobó la maqueta en una tarjeta de decisión. Claude Opus 5.6 (diseño e implementación).
**Relación:** **Aplica** el [ADR 008](008-mecanicas-de-habito.md) (resumen semanal sí, racha no). **Modifica** el [ADR 087](087-inicio-en-movil-tambien-avisa-y-no-resume.md) D1: el resumen semanal vuelve a Inicio, pero como invitación de tres días y no como panel fijo. **Respeta** el [ADR 101](101-finko-del-adulto-decide-no-ensena.md): hechos, sin puntos ni insignias. **Amplía** el [ADR 127](127-identidad-bosque-y-sol.md) D6: Tino gana lugares.

---

## Contexto

1. Finko avisaba lo urgente, pero no daba un motivo para volver cuando nada urge.
2. El ADR 087 quitó el resumen de Inicio porque ocupaba alto todos los días sin pedir nada. Esa razón sigue en pie.

## Decisión

### D1. Cuándo sale

En el teléfono, de **lunes a miércoles**, una vez por semana (`semanaPendiente()`, `infra/semana.js`). Hace falta una cuenta, algún gasto antes de este lunes y algo que contar. Llegar al último paso o "Ahora no" guarda el lunes en `config.semanaVista`; cerrar a la mitad la deja en Inicio. Espera a "Qué bueno verte" (y no sale el día en que se atendió) y a "Tus primeros pasos". Mientras está, la hamaca espera: un solo Tino.

### D2. Tres pasos

1. **Cómo te fue:** el día a día de lunes a domingo (sin fijos ni deudas), contra la semana anterior y día por día. Si subió, dice qué categoría subió, sin rojo ni regaño.
2. **Lo que hiciste bien:** pagos en su fecha, dinero guardado, días anotados (desde tres) y lo que se cuidó. Sin ningún hecho, el paso no sale.
3. **Lo que sigue:** lo que falta pagar hasta el domingo, con lo vencido primero, y cuánto queda después.

### D3. Con pocos datos no se afirma nada

Con menos de tres gastos la semana no se resume: queda solo "Lo que viene". Si la anterior tiene menos de tres, no se compara: "gastaste menos" sería falso cuando solo se anotó menos.

### D4. "¿Quieres cuidar algo esta semana?"

Hasta dos categorías que no son necesidad (`caracterDeGasto()`), o "Nada por ahora", que viene marcado. Se guarda en `config.semanaCuidar` con lo gastado como punto de partida, sin subir el schema. El lunes siguiente Tino cuenta cómo le fue: si bajó, va en el paso 2; si no, el paso 3 lo dice y ofrece volver a intentarlo. No es un límite: no avisa durante la semana.

## Alternativas descartadas

- **Racha semanal:** la descartó el ADR 008.
- **Panel fijo en Inicio:** es lo que el ADR 087 retiró.
- **Crear un límite al elegir:** un límite es del mes y avisa; esto es una intención de siete días.
- **Notificación el lunes:** sin servidor no llega con la app cerrada.

## Consecuencias

- Quien no abre Finko entre lunes y miércoles no ve esa semana, y lo que eligió cuidar en ella no se comenta.
- El resumen depende de lo anotado: un gasto olvidado no cuenta.
