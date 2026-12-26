# ADR 308 - Arriba en Inicio: cuánto tienes en total y cuánto puedes gastar

**Estado:** Aceptada. Qué va en grande (D1) y la casilla dorada (D2) los cambia el [314](314-puedes-gastar-en-grande.md).
**Fecha:** 2026-12-25
**Autores:** Esteban (lo escogió y lo corrigió en los bocetos). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **sustituye** qué cifra va primero (D2) y el fondo que sale del disponible (D9, solo el lugar donde se muestra) del [270](270-inicio-por-niveles-en-el-telefono.md); el fondo (D1) y la figura (D4) del [304](304-la-portada-de-inicio-verde-noche.md); la caja de "Te faltan" del [301](301-el-estilo-nuevo.md) D3; la hoja curva del [285](285-el-aspecto-del-telefono.md) D1, solo en Inicio; y "En Nequi" del [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) D5. **Conserva** la cuenta del dinero (270 D1, [302](302-lo-que-falta-cuenta-lo-que-llega-antes.md)), las opciones y el plan (270 D8), y el ojo y el saludo (304 D2 y D3). El computador y el perfil niño no cambian.

---

## Contexto

- El usuario preguntó por qué decía "Tu dinero disponible" si todavía tenía cuentas por pagar: ese dinero no está tan disponible.
- Lo que sí podía gastar iba en una frase debajo, fácil de pasar por alto. En Principiante era la cifra grande, así que los tres niveles se leían distinto.
- La ficha de Bancos, cuando estaba sola, repetía el mismo total de arriba.
- La barra de abajo cambió ([307](307-la-barra-con-la-moneda-dorada.md)) y la parte de arriba se veía de otra app.

## Decisión

### D1. En grande, el total

"Tienes en total" y lo que suman las cuentas, igual en los tres niveles. Es el mismo número de Mis cuentas.

### D2. Debajo, una casilla dorada

Una sola, a lo ancho, con lo que de verdad importa ahora. La decide `casillaDeInicio()`:

| Situación | Qué dice |
|---|---|
| Queda dinero después de los pagos del mes | **Puedes gastar** y el valor. "Después de tus pagos"; con fondo, "Después de tus pagos, sin tu fondo" |
| No alcanza, ni con lo que llega antes | **Te faltan** y el valor, para qué pagos, y "Ver opciones" |
| Hay un plan guardado | El plan, con "Cambiar" |
| Alcanza con un ingreso que llega | **Te alcanza para tus pagos.** "Con tu ingreso del 30" |
| Alcanza y no sobra nada | **Te alcanza justo.** "Para tus pagos hasta el 31" |
| No hay pagos por descontar | No sale: repetiría el total |

- Nunca se lee "Puedes gastar $0".
- **Principiante** lee además cuánto es para cada día. Los cuadros de los días salen.
- Con los montos ocultos la casilla se queda y tapa su cifra, para que nada salte.

### D3. Pegadas a ella, dónde está el dinero

Todo forma una sola figura, con 4 px entre fichas. Sus partes suman el total.

| Lo que tiene | Qué se ve |
|---|---|
| Bancos y efectivo | Bancos, con sus logos, y Efectivo, cada uno con su valor |
| Dos bancos | Una ficha por banco, con su logo y su valor |
| Un solo banco, o solo efectivo | "Todo está en Bancolombia", sin repetir el total |
| Tres bancos o más, sin efectivo | Sus logos y "Todo está en tus 3 bancos" |
| Fondo | Al final, a lo ancho: "De ese dinero, en tu fondo" |

- Dos cuentas en el mismo banco son un solo lugar.
- **El fondo que no está a la mano ahora cuenta en el total,** porque la cifra dice "en total". Su ficha dice dónde está ("En un CDT hasta el 15 de marzo") y al tocarla se cambia la respuesta. Nunca cuenta en lo que se puede gastar.
- Quien acaba de empezar ve esta misma figura.

### D4. El mismo verde y el mismo metal de la barra

- El fondo es el degradado de la barra de abajo, igual en claro y en oscuro. Sus dos puntas de abajo llevan la misma curva de la barra (28 px, `--barra-curva`), con su línea clara y una sombra: las dos partes verdes abrazan la pantalla. En Inicio ya no sube la hoja clara; las demás secciones la conservan.
- La lupa y el ojo son de plata, sin círculo; la inicial es una moneda. Siguen midiendo 44 px para el dedo.
- Usa los tokens `--fk-barra-*`, más `--fk-ini-casilla`, `-capa`, `-apoyo-portada`, `-cifra-2` y `-sombra`.

## Lo que se apartó del dibujo

El dibujo mide 340 px de ancho. Las medidas crecen con el teléfono y estos son los cambios:

| En el dibujo | En la app | Por qué |
|---|---|---|
| Apoyos de 12,5 px | 15 px | El mínimo es 13 ([DISENO](../DISENO.md), sección 6) |
| Sin fondo, sin "Te faltan" y sin plan | Van como dicen D2 y D3 | El dibujo no traía esos casos |
| "Después de tus pagos", igual para todos | En Principiante, una línea más con lo de cada día | Es la guía que ese nivel ya tenía |

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| "Puedes gastar" en grande y el total en una frase | Los bancos suman el total, no lo que se puede gastar: las cuentas no cuadraban a la vista |
| Seguir con "Tu dinero disponible" | Cuenta como disponible lo que ya tiene dueño |
| Dejar la ficha de Bancos sola | Repite el número de arriba y desarma la figura |
| Mostrar la casilla aunque no haya pagos | Diría el mismo total dos veces |

## Consecuencias

- `primeraCifra()` y el campo `disponible` de `dineroDeInicio()` ya no existen: los reemplaza `casillaDeInicio()`. "Ya está descontado de lo que puedes gastar", en Por resolver, sigue solo en Principiante.
- `#panel-falta` vive dentro del saldo y lo pinta `ui/atencion-hoy.js`; `#saldo-partes`, `updSaldo()`. Salen `#saldo-en-total` y `#hero-en-donde`.
- `porBanco()` (`tesoreria/logic/cuentas.js`) junta las cuentas de un mismo banco.
