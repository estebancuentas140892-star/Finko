# ADR 395 - Los colores de Finko no se confunden

**Estado:** Escogida por Astrid en el chat (2026-12-29). En la app, desde la SW v1186, solo D4, en el aviso del nombre. D3 sale con "Entra con tu familia". D1 y el color de Ajustes esperan su visto en el lienzo: están listos en [`por-aprobar.patch`](../relevo/colores/por-aprobar.patch).
**Fecha:** 2026-12-29
**Autores:** Astrid pidió mirar qué color lleva cada cosa y que no se confundan. Claude Opus 5.6 (análisis e implementación).
**Relación:** **ajusta** los tonos del [ADR 272](272-un-color-para-cada-parte.md) y **completa** el [ADR 365](365-un-color-una-sola-idea.md). Cambia el color de los íconos del [ADR 394](394-la-primera-vez-con-paisaje.md) D7 y D8.

---

## Contexto

Las catorce partes tenían nombres de color distintos, pero arriba, en la portada, varias se veían casi iguales: Límites y Reservas, Día a día y Movimientos, Fijos y Análisis, Mis cuentas y Calendario. Para quien confunde colores era peor. Además, el triángulo de aviso usaba el dorado de Registrar.

## Decisión

### D1. Cada parte conserva su familia, con un tono propio

Cambian la portada (`--fk-portada-<id>-1/-2`) y el sello (`--fk-sello-<id>`):

| Parte | Tono | Parte | Tono |
|---|---|---|---|
| Día a día | teja `#8e2900` | Guardado | turquesa `#007174` |
| Fijos | azul cielo `#006eaa` | Mis cuentas | azul rey `#1d2fac` |
| Deudas | vino `#7b093a` | Movimientos | café oscuro `#461f00` |
| Límites | amarillo oliva `#6e6d00` | Me deben | fucsia `#871389` |
| Fondo | verde `#007d3f` | Calendario | lila `#5b4ba8` |
| Reservas | oliva oscuro `#395005` | Análisis | gris azul `#3f4c63` |
| Metas | morado oscuro `#4c1a71` | Ajustes | piedra `#655c4a` |

En oscuro, el mismo tono al 85 %. La segunda punta del degradado es la misma, más honda.

**Cambian todas a la vez:** se separan entre ellas, y una sola en su turno volvería a chocar.

### D2. Familia tiene su color: orquídea `#b04375`

Es la parte quince. Hoy lo lleva su ícono en "Entra con tu familia"; Ajustes lo recibe en su turno.

### D3. Los tres pasos llevan el color de lo que nombran

Ajustes, piedra; Familia, orquídea; Su teléfono, celeste, porque no es una parte de Finko. Antes: esmeralda (casi el de "Entrar" y el Fondo), vino (casi Deudas) y petróleo (casi Fijos).

### D4. El dorado nunca avisa

El dorado es del + y de dónde estás. El triángulo de "falta algo" va en naranja vivo (`--fk-aviso-1` a `-5`).

### D5. No cambian

- Los fondos suaves y los fuertes de las gráficas (`--fk-parte-*`): medidos, ya se distinguen.
  - **Cambia el 2026-12-30, sin publicar** ([396](396-una-sola-familia-de-iconos.md) D8, PR 298): los fondos suaves se aclaran de día y se oscurecen de noche, para que el ícono nuevo se separe de su botón. De noche, Fijos pasa a un azul más puro y Día a día, a un teja más rojizo: al oscurecerlos se acercaban a Inversión y a Movimientos. Los fuertes no cambian. Valores: `tokens.css` y `themes.css`.
- Los `--fk-dom-*` del computador y de las secciones sin rediseñar. Por eso la tarjeta de adentro de Metas y la de Me deben siguen con su color de antes hasta su turno.

## Cómo se midió

Diferencia de color OKLab entre cada pareja de portadas, en claro; más alto, más distinto.

| | Antes | Ahora |
|---|---|---|
| La pareja más parecida | 2,9 | 9,1 |
| Para quien confunde el rojo y el verde | 0,8 | 4,4 |

El color nunca va solo: siempre con el nombre o el ícono.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| La 2 tal como se mostró (esmeralda, vino, petróleo) | Repetía el color de "Entrar", Deudas y Fijos |
| Día a día más anaranjado (`#a34400`) | Para quien confunde colores, igual a Límites |
| El aviso en cobre | En claro se ve café y se acerca al rojo |

## Cómo se verifica

`tests/unit/portadas.test.js` y `tests/unit/tokens-partes.test.js`: el texto y los íconos se leen sobre cada color, en claro y en oscuro.
