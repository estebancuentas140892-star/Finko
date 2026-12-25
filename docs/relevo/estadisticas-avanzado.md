# Propuesta: las estadísticas de Avanzado

> Revisado: 2026-12-24.

**Para qué sirve este archivo**

- Propone qué estadísticas tendrá el nivel Avanzado y dónde. **Estado: aprobada por Esteban el 2026-12-24.** El total de cada mes ya se guarda; falta el diseño.
- Es la tarjeta NIV.3 y NIV.4 ([ADR 230](../DECISIONS/230-niveles-de-experiencia.md) D8, D9 y D11).
- El pedido para Claude Design está en [`analisis.md`](analisis.md), con la sección completa.

---

## 1. Dónde

**En Análisis, una tercera pestaña: "Tus gastos", "Tu situación" y "Estadísticas".** Solo la ve Avanzado.

- Intermedio no pierde nada: sus dos pestañas quedan igual.
- En Inicio no va: es solo lo importante, sin estadísticas ([ADR 287](../DECISIONS/287-inicio-es-un-cartel.md)). Esto cambia el enlace desde Inicio que pedía el ADR 230 D9.
- En el computador, lo mismo va como un bloque más de Análisis.

---

## 2. Qué muestra, en este orden

| # | Pregunta | Qué se ve | ¿Ya hay datos? |
|---|---|---|---|
| 1 | ¿Me queda dinero cada mes? | Seis meses: lo que entró, lo que salió y qué parte quedó, en pesos y en porcentaje | Sí, si anota sus ingresos |
| 2 | ¿Cuánto de lo que gano ya está comprometido? | Fijos y cuotas de deudas frente al ingreso de un mes | Sí |
| 3 | ¿Cuánto me cuestan mis deudas? | Los intereses de un mes, en pesos, y cuál deuda cobra más | Sí, en las deudas con su interés |
| 4 | ¿En qué estoy gastando distinto? | Cada categoría frente a su promedio de los últimos meses | Sí |
| 5 | ¿Crece lo que tengo? | Lo que tienes menos lo que debes, mes a mes | Desde diciembre de 2026, que Finko empezó a guardarlo ([ADR 299](../DECISIONS/299-el-total-de-cada-fin-de-mes.md)) |

La inversión no se repite: su rendimiento, su reparto y su comparación con la inflación ya están en Ahorro, y Estadísticas lleva allá.

---

## 3. Reglas

- **Solo meses terminados.** El mes en curso va aparte, como "va en". Así el día 2 no dice que todo mejoró (el error que tenía la salud del dinero, [ADR 303](../DECISIONS/303-la-salud-se-mide-con-meses-completos.md)).
- **Nada inventado.** Con menos de dos meses, dice cuánto falta para poder comparar. Un mes sin ingresos anotados lo dice y no cuenta como cero.
- **Términos con su explicación en una línea** (ADR 230 D8): "Flujo de caja: lo que entró menos lo que salió".
- Con los montos ocultos, tampoco se ven los porcentajes.
- Usa las mismas cuentas de Gastos, Deudas y Ahorro: una cifra no puede dar distinto en dos secciones.

---

## 4. Los meses ya se están guardando

Desde el 2026-12-24 Finko guarda, sin mostrarlo y en los tres niveles, el total de cada fin de mes: lo que tienes, por partes, y lo que debes ([ADR 299](../DECISIONS/299-el-total-de-cada-fin-de-mes.md)). Para el diseño importa que:

- **Al principio hay uno o dos meses.** La gráfica necesita verse bien con pocos.
- **Puede faltar un mes** si la persona no abrió Finko. Se muestra el hueco, no se inventa.
- **Se puede explicar por qué subió o bajó:** cuentas, metas, reservas, inversión, lo que te deben y deudas van por separado.

---

## 5. Orden

1. Guardar el total de cada mes (sección 4). **Hecho.**
2. Claude Design dibuja Análisis completo, con esta pestaña, cuando le toque en la fila del [relevo](../RELEVO.md).
3. Se programan de la 1 a la 4, una por una, y al final la 5.
