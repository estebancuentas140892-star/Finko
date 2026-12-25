# ADR 304 - La parte de arriba de Inicio: verde noche, con todo lo del dinero junto, y los logos con el color de su marca

**Estado:** Aceptada. El usuario la vio en una copia de prueba y aprobó publicarla el 2026-12-25.
**Fecha:** 2026-12-25
**Autores:** Esteban (escogió el verde noche, pidió subir "Dónde está tu dinero" y puso los casos extremos). Claude Opus 5.6 (propuesta e implementación).
**Relación:** en el teléfono **cambia** la portada de Inicio del [285](285-el-aspecto-del-telefono.md) D1 y el [301](301-el-estilo-nuevo.md); el lugar de las cuentas del [270](270-inicio-por-niveles-en-el-telefono.md) D4 y el orden del [287](287-inicio-es-un-cartel.md) D3; el ojo del [106](106-un-encabezado-tres-niveles.md) D3 y el [126](126-inicio-del-adulto-en-el-telefono.md) D1, solo en Inicio; los lugares del [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) D3. **Sustituye** el desplegable de cuentas del [034](034-inicio-v2.md) D4, [153](153-inicio-control-del-pago-y-desplegable-de-cuentas.md) D2 y D3, [181](181-inicio-bancos-y-efectivo-y-la-hamaca-que-cabe.md) D1, [184](184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md) D1 y [201](201-inicio-el-desplegable-de-bancos-no-corre-la-banda.md). **Conserva** todas las cuentas del dinero (270 D1 y D9, [302](302-lo-que-falta-cuenta-lo-que-llega-antes.md)), el computador y el perfil niño.

---

## Contexto

- La portada de Inicio llevaba unas hojas claras sobre el verde. Al usuario no lo convencían.
- El dinero estaba partido en dos: el total arriba y, varias pantallas más abajo, "Dónde está tu dinero".
- El ojo estaba en la fila del nombre, lejos de la cifra que esconde.
- Los logos de los bancos iban en un cuadro blanco, y seis se perdían sobre una tarjeta blanca.

## Decisión

### D1. Verde noche, sin figuras

Un degradado más oscuro que el de las demás portadas, con una luz suave arriba a la derecha y nada dibujado encima. Es solo de Inicio: el verde de los botones y de las otras secciones no cambia. Tokens `--fk-portada-inicio-luz`, `-1` y `-2`.

### D2. El saludo, junto al logo

"Buenas noches, **Laura**" va de corrido al lado del logo. Si el nombre no cabe, baja entero al siguiente renglón.

### D3. El ojo, al lado de la cifra

Un solo ojo, junto a lo que esconde. Tapa también los bancos, el efectivo y el fondo. Las demás secciones lo conservan en su encabezado.

### D4. El dinero, en una sola figura

Debajo de la cifra: **Bancos**, con sus logos, **Efectivo** y, a todo el ancho, **"De ese dinero, en tu fondo"**. Sale "Dónde está tu dinero".

- **Siempre suma.** Bancos más Efectivo es el dinero disponible. El fondo no se suma: es una parte de ese mismo dinero, y por eso dice "de ese dinero".
- **Cuando arriba va "Puedes gastar",** una línea dice cuánto hay en total: "Tienes $6.307.500 en total".
- **Con un solo banco,** la ficha lleva su nombre. Con más de tres, dos logos y cuántos más hay: "+3".
- **Un fondo que no está a la mano** no se repite acá: sigue en su propio renglón (270 D9).
- **Tocar lleva a donde se maneja:** Mis cuentas o el Fondo. Inicio ya no abre la lista de cuentas: esa lista vive en Mis cuentas.
- **"Libre" y su barra ya no se muestran.** La cuenta sigue en el código, porque de ella sale "Puedes gastar" y el aviso de pagar con el fondo.

### D5. Los logos, sobre el color de su marca

- El cuadro del logo lleva el degradado de su marca, en toda la app. Un fondo casi blanco lleva un borde fino en claro; uno casi negro, en oscuro.
- El cuadro toma la forma de su lugar en la lista, como los íconos (301 D2). La marca de adentro no se voltea ni se recorta.
- En el primer uso, cada lugar es una ficha del color del banco con el logo en grande.
- **"Otro lugar" abre una hoja con ocho bancos más** y, al final, "Otro: escribe el nombre". Escogido de la lista, el banco llega con su logo y su tipo de cuenta.

### D6. Los casos extremos se prueban siempre

Regla del usuario (2026-12-25), en [DISENO](../DISENO.md), sección 6. En esta parte:

| Caso | Qué pasa |
|---|---|
| Nombre larguísimo | Baja de renglón. Solo se parte una palabra que sola no cabe |
| Sin nombre | "Buenas noches", sin coma |
| Un valor de billones | La cifra se achica hasta 22 px y el ojo no se mueve |
| Dos montos largos | Una ficha por renglón |
| Saldo en cero o negativo | Se ve igual, con su signo |
| Oculto | Puntos en todas las cifras; el lector de pantalla dice "Oculto" |
| Letra al 130 % | Las fichas pasan a una columna y las iniciales no tocan su círculo |

Se revisaron 384 combinaciones de caso, ancho (320, 360, 393 y 430 px), letra (100, 115 y 130 %) y tema, sin fallas.

## Lo que se apartó del lienzo

La parte de arriba se programó antes de dibujarla: el usuario pidió verla en su teléfono. El lienzo la copia de la app, no al revés ([DISENO](../DISENO.md), sección 1).

## Lo que falta

- **Las casillas de marcar y los logos en cuadrícula por grupos,** y **el teclado que hace cuentas:** esperan que el usuario apruebe Día a día en el lienzo.
- **Verlo en un iPhone y un Android reales.**
- **Los nombres larguísimos en las demás secciones:** esta regla solo se cumplió acá.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Otras formas sobre el verde: ondas, colinas, círculos | El usuario las vio y prefirió el fondo limpio |
| Dejar "Dónde está tu dinero" abajo | Obliga a bajar para saber de dónde sale la cifra de arriba |
| Bancos, Efectivo y Fondo como tres fichas iguales | Parecen tres montos que se suman, y daría más dinero del que hay |
| Que las fichas sigan abriendo la lista de cuentas | La portada crece y empuja lo que hay que resolver. Mis cuentas ya la tiene, a un toque |
| El ojo en la fila del nombre | Queda lejos de lo que esconde, y con un nombre largo le quita espacio |

## Consecuencias

- `updSaldo()` (`infra/render.js`) pinta `#saldo-partes` y `#saldo-en-total` con las mismas cuentas de `dineroDeInicio()`. Se retiraron la acción `saldo-detalle`, sus funciones, sus estilos y sus pruebas, que se cambiaron por las de la figura nueva.
- Un banco nuevo lleva su `fondo` en `BANCOS_CO`, y su logo se entrega sin fondo propio.
