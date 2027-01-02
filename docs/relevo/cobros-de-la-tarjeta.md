# Lo que cobra el banco por la tarjeta de crédito

> **Para qué sirve este archivo:** lo que decidió Esteban el 2026-12-30 sobre la cuota de manejo, el seguro y el aviso de valores aproximados, con lo comprobado en cada banco. **Estado:** Esteban escogió la opción 1 el 2026-12-30 y está en el lienzo; falta su visto. Sin programar.
> Se cruza con [`tarjeta-de-credito.md`](tarjeta-de-credito.md) y con el [ADR 372](../DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md) D5. Al programarlo lleva su propio ADR.

## Lo que decidió

- Finko **sugiere** la cuota de manejo oficial, con el banco y la fecha, y **la persona la confirma**.
- Todo dato tiene que ser verídico. Sin fuente oficial, el campo queda vacío.
- **Se ponen los datos que cambian rara vez, una o dos veces al año** (Esteban, 2026-12-30). Los demás llegan por una API o los escribe la persona.
- La app avisa que sus valores son aproximados: el dólar, la cuota de manejo y otros cambian.
- **Es regla permanente,** para las cuatro cuentas: [METODO](../METODO.md), sección 3.
- Los detalles los decide Claude.

## Lo que propone Claude, falta su visto

- Preguntar cuál tarjeta es (Clásica, Oro, Platinum): hoy Finko no lo guarda y el valor depende de eso.
- "¿Es lo que te cobran?": "Sí", "Es otro valor" o "No me cobran".
- Sin valor oficial, solo se pide en Avanzado. En los otros dos niveles, un consejo en Inicio dice que ese cobro existe.
- No va en las cuentas de ahorro: ahí la cuota crea un gasto fijo.
- **Solo en Avanzado:** seguro de vida deudor, comisión por comprar en otra moneda, si cobra interés desde la primera cuota y, calculado, cuánto cuesta al año tener la tarjeta.
- El aviso, en Ajustes con los valores al día. En los términos, dentro del PR 303.

## El diseño escogido, falta su visto

**"¿Qué me cobran si...?"** (Esteban, 2026-12-30). Está en el lienzo, en "Otras ventanas, por publicar", porque la ventana 13 se abre en su turno. Datos inventados, salvo la cuota de Bancolombia Clásica.

- **La cuota:** "¿Cuál tarjeta tienes?", "¿Te cobran esta cuota de manejo?" y tres respuestas: sí, es otro valor, no me la cobran.
- **Los cobros:** dentro de "Mi tarjeta", la línea "¿Qué me cobra esta tarjeta?" (Esteban, 2026-12-30: no va como fila debajo de la tarjeta). Se escoge lo que se hace; sale una frase, un ejemplo con la suma y "Saber más". Quien empieza no conoce los nombres de los cobros.
- **Avanzado:** los valores de su tarjeta y cuánto cuesta al año.
- **La tarjeta** (pedido de Esteban, 2026-12-30): "Vence la tarjeta 10/28" es el mes y el año del plástico, opcional. El pago dice "Paga hasta el 10 de enero" y, tarde, "Debías pagar el". Al tocar "Fecha de corte" se explican las dos fechas ([Bancolombia](https://blog.bancolombia.com/educacion-financiera/como-dar-buen-uso-tarjetas-credito/), [Banco de Bogotá](https://www.bancodebogota.com/personas/extractos/extracto-tarjeta-de-credito)). **Quitado el mismo día por Esteban:** los últimos 4 números, para que nadie pueda sacar datos de la tarjeta. El vencimiento sí queda. Finko no pide ningún número ni el código de seguridad. Dos tarjetas del mismo banco se distinguen por su nombre.
- **Cómo se acomoda** (la escogió Esteban, 2026-12-30): la tarjeta mate por renglones, montadas en su billetera ([aspecto](tarjetas-ideas/README.md)), con dos botones **adentro, abajo.** "Mi pago" (abre así): cuánto y hasta cuándo, cuánto debe y cuánto cupo queda. "Mi tarjeta": cupo total, corte, cuota de manejo y vencimiento. No cambia de alto y ningún dato se repite. **Descartado:** los botones encima, que la tarjeta se voltee, todo en una sola cara y un tercer botón "Lo que me cobran" (Esteban dejó escoger a Claude: en 320 px quedan apretados y los cinco cobros no caben sin alargar la tarjeta).
- **Lo que falta por llenar** (Esteban, 2026-12-30): cada dato vacío se ve en su lugar, con "Agrégala" o "Agrégalo", y el botón "Mi tarjeta" dice "Faltan 3 datos". Completos, el botón no dice nada. Ninguno es obligatorio.
- **Cuando la tarjeta está por vencer** (Esteban, 2026-12-30): Finko lo avisa en Inicio, en Pendientes, desde un mes antes. Vence el último día del mes impreso. "Ya la tengo" pide la fecha nueva; "Ahora no" lo deja para después. Con la app cerrada no avisa.
- **Los signos de pregunta** (Esteban, 2026-12-30), según el nivel: [la regla](../contexto/niveles.md). Fuentes: [4x1000](https://www.bancodebogota.com/atencion-al-cliente/preguntas-frecuentes/cuatro-por-mil) y llaves, [qué son](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes/que-es-la-llave-en-bre-b-y-para-que-se-necesita) y [cuáles hay](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes/cuales-tipos-de-llaves-puedo-tener).
- **El 4x1000, revisado el 2026-12-30** (corrige lo que se dijo ese día):
  - **Una sola cuenta exenta: la app está bien.** La ley permite varias desde el 13 de diciembre de 2024, pero falta el sistema que une a los bancos, y se sigue marcando una. Lo dicen [la DIAN en abril de 2026](https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_6727_2026.htm), [Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/como-desmarcar-cuenta-ahorros-del-4-por-mil), [BBVA](https://www.bbva.com.co/personas/blog/educacion-financiera/cuentas/4xmil.html) y [AV Villas](https://www.avvillas.com.co/blog/4x1000). Solo [Banco de Bogotá](https://www.bancodebogota.com/atencion-al-cliente/preguntas-frecuentes/cuatro-por-mil) dice que ya es automático. El Consejo de Estado [suspendió](https://legalytributarioenlinea.co.pwc.com/Repositorio%20PwC/PDF/Jurisprudencia/Consejo%20de%20Estado/Autos/2026/AUTO-029421-26.pdf) la respuesta de la DIAN que decía que ya no hacía falta marcar una. Sin página oficial leída: Davivienda, Nu, Lulo, Occidente, Popular.
  - **Lo que sí cambia en 2027:** entre cuentas propias ya no se paga. Ya está en la app (ADR 403).
  - **La renta** (Esteban pidió que esos traslados sigan sumando): el [artículo 594-3](https://normograma.dian.gov.co/dian/compilacion/docs/estatuto_tributario.htm) cuenta el total de consignaciones, tope de 1.400 UVT. La DIAN dijo en 2006, para otro tope con las mismas palabras, que los traslados entre cuentas propias [no se suman](https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_76452_2006.htm). No se encontró un concepto para la renta. Hoy Finko no los suma: la persona escribe sus consignaciones en Ajustes. Se le dijo; se espera que decida. El tope nuevo, 1.040 UVT desde 2027, ya está en la app (ADR 404).
- **La llave de Bre-B,** en la cuenta abierta: tapada en parte, se ve al tocarla y se copia. La app ya la guarda ([ADR 170](../DECISIONS/170-tus-llaves-a-un-toque.md)), escondida en la hoja de la cuenta. No va en la tarjeta de crédito: el Banco de la República solo lista [cuentas y depósitos](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes/que-medios-de-pagos-participan-en-bre-b).
- **Descartado:** los cobros por su nombre en tres pasos, y una sola lista que se abre (obliga a deslizar).
- **Para rehacerlo:** [`pantallas.js`](cobros-diseno/pantallas.js) lo dibuja sobre la app y [`tablero.mjs`](cobros-diseno/tablero.mjs) arma los tres cuadros del lienzo.
- **Al programarlo:** en Inicio, Deudas y Calendario "vence" se usa para el pago de una deuda; para la tarjeta se cambia por "paga hasta". El vencimiento va en la deuda de la tarjeta: viaja en la copia de seguridad y, con cuenta de Finko, a la nube.
- **Privacidad** (para el [PR 303](https://github.com/estebancuentas140892-star/Finko/pull/303), de Astrid): "Lo que anotas" no nombra las llaves de Bre-B ni el número de cuenta, que hoy ya se guardan y se sincronizan. Propuesta: "Si los escribes: tus llaves de Bre-B y tu número de cuenta. Nunca te pedimos claves, los números de tus tarjetas ni el código de seguridad". Al publicar esto se suma cuándo vence la tarjeta.
- **Escogido por Esteban, 2026-12-31:** el ícono del seguro es la sombrilla, como en Seguros. Su trazo: `SOMBRILLA`, en `cobros-diseno/pantallas.js`. Descartados: el escudo y la hoja con corazón.

## La explicación de cada cobro

Pedida por Esteban el 2026-12-30, para Principiante e Intermedio: de qué trata, cómo se consulta y por qué se cobra. El lugar es propuesta de Claude: **falta su visto.**

- **Dónde:** en Mis cuentas, dentro de la tarjeta de crédito, una fila "Qué te puede cobrar". Abre una lista; al tocar un cobro sale su explicación con Tino (la mini-hoja del [ADR 219](../DECISIONS/219-captura-guiada.md) D9).
- La misma explicación se abre con la ⓘ junto a la cuota de manejo y desde "Ver por qué" del consejo de Inicio. Un solo texto para los tres lugares.
- En Avanzado queda solo la ⓘ junto a cada dato.

**2026-12-30: Esteban no aprobó los primeros textos.** El del seguro confundía: hablaba de la muerte y enseguida decía "usa un seguro que ya tengas". **Aprobó los nuevos ese mismo día,** con dos condiciones: todo verídico, y no aplicar lo que afecte el diseño. Después de su visto se revisó frase por frase y se corrigieron tres, que se le contaron. Las cifras de los ejemplos son inventadas.

### Cuota de manejo

- **Qué es:** lo que el banco te cobra por tener la tarjeta. En muchos bancos la pagas cada mes, aunque ese mes no compres nada.
- **Quién recibe el dinero:** el banco. No baja tu deuda ni sirve para comprar.
- **Ejemplo:** si es de $30.000 al mes, en un año pagas $360.000 solo por tener la tarjeta.
- **Ten en cuenta:** algunas tarjetas no la cobran, y algunos bancos la quitan si compras cierta cantidad al mes. Las condiciones te las dice tu banco.

*Qué se podía entender mal:* que es la cuota de una compra, que abona a la deuda o que sin usar la tarjeta no se cobra.

### Seguro de vida deudor

- **Qué es:** un seguro que cubre lo que debes en la tarjeta. Si tu banco lo cobra, lo pagas cada mes junto con la tarjeta.
- **Cuándo sirve:** si mueres, o si una enfermedad o un accidente te deja con una incapacidad total y permanente, ya certificada.
- **Quién recibe el dinero:** el banco. La aseguradora le paga lo que debías, según las condiciones del seguro.
- **Ejemplo:** Marta debe $2.000.000 y muere. Si el seguro aprueba el caso, la aseguradora le paga esa deuda al banco. Así no se cobra de lo que Marta le dejó a su familia.
- **Qué no hace:** no es dinero para ti. Tampoco paga tus cuotas si te quedas sin trabajo.
- **Ten en cuenta:** responde con la verdad lo que te pregunten sobre tu salud. Si no, la aseguradora puede negarse a pagar.

*Qué se podía entender mal:* que la persona lo puede usar en vida, que es un ahorro o que cubre quedarse sin trabajo.

**Aparte, solo al tocar "Ya pago otro seguro de vida":** "Algunos bancos aceptan que el seguro de vida que ya pagas cubra también la deuda de la tarjeta, en lugar del seguro del banco. No es cobrar tu seguro: es cambiar cuál de los dos cubre la deuda. Tu banco te dice si lo acepta y qué debe cubrir. No canceles ninguno antes de que te lo confirme."

### Intereses

- **Qué son:** lo que pagas de más porque el banco te prestó el dinero de la compra.
- **Cuándo te los cobran:** casi siempre, al pagar una compra en dos cuotas o más. En la mayoría de las tarjetas, una compra a una sola cuota, pagada a tiempo, no los tiene. Hay tarjetas que los cobran desde la primera.
- **Quién recibe el dinero:** el banco.
- **Ejemplo:** compras algo de $300.000 a tres cuotas, con un interés del 2 % cada mes. Pagas $300.000 de la compra y $12.000 de intereses: $312.000 en total.
- **Ten en cuenta:** si te atrasas en un pago, se suman otros intereses, llamados "de mora".

*Qué se podía entender mal:* que toda compra los tiene, que son lo mismo que la cuota de manejo o que "una cuota" es pagar una parte.

### Comprar en otra moneda

- **Qué es:** lo que algunos bancos cobran por pasar a pesos una compra hecha en dólares o en otra moneda.
- **Cuándo te lo cobran:** al comprar en otro país o en una página que cobra en otra moneda, aunque estés en Colombia.
- **Quién recibe el dinero:** el banco o la marca de la tarjeta, como Visa o Mastercard. No es parte del precio.
- **Ejemplo:** tu compra equivale a $200.000 y el banco cobra el 3 %. Pagas $6.000 más: $206.000 en total.
- **Ten en cuenta:** el valor del dólar cambia. Lo que te cobran puede ser distinto de lo que viste al comprar.

*Qué se podía entender mal:* que solo pasa al viajar.

### Pasar dinero de la tarjeta de crédito a tu cuenta

Cambió el 2026-12-30 ([cómo funciona](tarjetas-ideas/avances.md)).

- **Qué es:** el banco te presta dinero del cupo de tu tarjeta. Puede llegar a tu cuenta o salir en efectivo por un cajero. Los bancos lo llaman "avance".
- **Qué te cobran:** intereses desde el primer día, aunque sea a una cuota. Muchos bancos cobran además un valor fijo por cada avance.
- **Quién recibe el dinero:** el préstamo, tú. El cobro y los intereses, el banco.
- **Ejemplo con cifras inventadas:** pasas $200.000 a tu cuenta. El banco cobra $10.000 por el avance y, si pagas todo al mes, $4.000 de intereses. Devuelves $214.000.
- **Ten en cuenta:** algunos bancos lo ponen solos a muchas cuotas. Entre más cuotas, más intereses pagas. Antes de aceptar, pregúntale a tu banco cuánto cobra.

*Qué se podía entender mal:* que es dinero tuyo porque aparece en tu cuenta, o que a una cuota no tiene intereses.

**Dónde verlo, igual en los cinco:** "Lo que te cobraron está en tu extracto, el resumen que el banco te entrega cada mes. Si no entiendes un cobro, pregúntale al banco por qué te lo hizo." El nombre exacto de cada cobro en el extracto de cada banco está sin comprobar: no se escribe.

**Si cabe en el diseño** (medido el 2026-12-30 en la ventana de ayuda de hoy, en 320, 360, 393 y 430 px):

- Completos caben en un celular mediano con letra normal. En uno pequeño, o con la letra al 130 %, casi todos obligan a deslizar.
- **Propuesta, falta su visto:** las mismas palabras en tres pasos cortos: "Qué es", "Un ejemplo" y "Ten en cuenta" ("Qué no hace" va en el tercero). Con letra normal caben en los cuatro tamaños. Con la letra al 130 %, el primer paso todavía desliza en 320 y 360 px.
- En el seguro no va Tino: hoy sale sonriendo encima de un texto sobre la muerte.

**De dónde sale cada texto** (leído el 2026-12-30):

| Cobro | Fuente |
|---|---|
| Cuota de manejo | [Superintendencia Financiera](https://www.superfinanciera.gov.co/preguntas-frecuentes/6/6-tarifas-servicios-financieros/): se cobra por tener el cupo disponible. Que se quita al comprar un mínimo: tarifario del Banco Popular |
| Seguro de vida deudor | [BBVA](https://www.bbva.com.co/personas/productos/seguros/deudores/tarjeta-de-credito.html): cubre muerte o incapacidad, por el saldo de la deuda, y acepta un seguro propio. [Corte Constitucional, T-025 de 2024](https://www.corteconstitucional.gov.co/relatoria/2024/T-025-24.htm): recibe el banco, afecta la herencia y pueden negarse a pagar |
| Intereses | [Bancolombia](https://www.bancolombia.com/educacion-financiera/finanzas-personales/como-saber-interes-tarjetas-de-credito) y sus [excepciones](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/intereses-primer-mes-compras-tarjeta-credito) |
| Otra moneda | [Nu](https://blog.nu.com.co/comision-por-compras-internacionales/): también al comprar por internet, y la cobra Mastercard. [Banco de Bogotá](https://www.bancodebogota.com/s/banco-de-bogota/pdf/productos-para-ti/tarifas/tarifas-tarjeta-credito-internacional.pdf) |
| Avance | [los bancos comparados](tarjetas-ideas/avances.md); [Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/intereses-primer-mes-compras-tarjeta-credito): intereses desde el primer día. El valor por retiro: tarifarios de Bancolombia, Nu y DAVIbank |

## Lo que cobra una cuenta

Dibujada el 2026-12-31 con la misma forma que escogió Esteban para la tarjeta. **Falta su visto.** Se abre en "Mi cuenta", con "¿Qué me cobra esta cuenta?". Las cifras de los ejemplos son inventadas. **No se pone el valor de ningún banco:** cambia según el plan de cada cuenta.

| Lo que hace la persona | Cobro | Fuente, leída el 2026-12-31 |
|---|---|---|
| Solo la tengo abierta | Cuota de manejo | [Superfinanciera, corte del 1 de julio de 2026, en La República](https://www.larepublica.co/finanzas/cuotas-de-manejo-en-cuentas-de-ahorro-4445937): 11 de 25 no cobran. Que se quita con el sueldo o cierto saldo: [Banco de Bogotá](https://www.bancodebogota.com/documents/d/guest/tarifas-personas-2026-2027) |
| Saco dinero en el cajero de otro banco | Retiro | La misma nota: la mayoría cobra en otra red. [Ley 2009 de 2019](https://normograma.com/keralty/compilacion/docs/ley_2009_2019.htm): no se cobra una operación fallida (artículo 3) ni ver el saldo por medios electrónicos (artículo 4) |
| Envío dinero a otro banco | Transferencia | [Banco de la República, febrero de 2026](https://www.banrep.gov.co/sites/default/files/publicaciones/archivos/documento-tecnico-bre-b-febrero-2026.pdf): entre personas "se vienen ofreciendo sin costo". [Cada entidad define sus tarifas](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes) |
| Sale dinero de mi cuenta | 4x1000 | lo ya comprobado arriba y el [ADR 403](../DECISIONS/403-entre-cuentas-propias-no-hay-4x1000.md) |
| Gasto más de lo que tengo (solo corriente) | Intereses del sobregiro | [Superfinanciera](https://www.superfinanciera.gov.co/publicaciones/18830): es un crédito, gana intereses y se puede exigir desde el día siguiente. Es un concepto de 2002: **antes de publicar se confirma la norma vigente** |

## Banco por banco

### Qué se sugiere y qué escribe la persona

Regla de Esteban, 2026-12-30: **se pone lo que cambia rara vez, una o dos veces al año. Lo que tocaría vigilar todos los días, no.** Corrige lo que se entendió antes ese día, que dejaba por fuera al Popular.

| Banco | Qué se hace | Cómo ha cambiado |
|---|---|---|
| Popular | se sugieren la cuota y el seguro | Clásica: $29.500 en [enero de 2025](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/70aa3ad5-f241-407d-b563-68573a4d7e86/Tarifario-2025.pdf?MOD=AJPERES&CVID=pcNEZWr), $30.000 en [julio de 2025](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/c300083f-dfa2-4226-8a3b-a0e6cb74937b/Tarifario-2025-V-01072025.pdf?MOD=AJPERES&CVID=prkVbyy) y $32.000 en [enero de 2026](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/c86f2b1b-e940-4c68-ba44-61d83b01dacb/Tarifario-2026.pdf?MOD=AJPERES&CVID=pGsZhQX) |
| AV Villas | se sugieren la cuota y el seguro | Clásica por trimestre: $118.800 en [septiembre de 2025](https://www.avvillas.com.co/documents/2920580/42180407/TARIFAS+04+SEPTIEMBREv1.pdf/866337e4-b90a-3bdd-efda-a27682734be6?t=1756931695335), $125.000 en [diciembre de 2025](https://www.avvillas.com.co/documents/2920580/42180407/TARIFAS+17+DICIEMBRE+2025.pdf/9d654ace-26dd-edab-6615-826b44e8c020?t=1765989091623) y en [enero de 2026](https://www.avvillas.com.co/documents/2920580/51181844/TARIFAS+12+ENERO+2026v1.pdf/46ce3442-b528-b8d7-9410-f9286b201c75?t=1770905732946), $130.000 en noviembre de 2026 |
| Bancolombia | se sugiere la cuota | sin comparar con su lista anterior |
| DAVIbank | se sugiere la cuota. El seguro depende de la deuda: lo escribe la persona | sin comparar |
| Nu | $0 los dos | sin comparar |
| Banco de Bogotá | se sugiere la cuota (confirmado el 2026-12-31) | sin comparar |
| Lulo, BBVA, Occidente, Davivienda | la escribe la persona, porque falta comprobar el valor | |

- Cada valor lleva su fecha. Vencido, no se muestra.
- La persona siempre confirma.
- **Falta** que Esteban apruebe los valores antes de que entren a la app.

### Los valores leídos

Comparado con el documento de cada banco el 2026-12-30. **"Se puede sugerir"** quiere decir que la tarjeta y su valor están en el mismo renglón. **Manda la tabla de arriba.** Esteban aprueba los valores antes de que entren a la app: **todavía no los ha aprobado,** se le muestran con los diseños. **Lo que tenga una duda no se carga** y lo escribe la persona.

| Banco | Cuota de manejo | Seguro de vida deudor | Rige desde |
|---|---|---|---|
| [Bancolombia](https://www.bancolombia.com/personas/tarifario/tarjeta-de-credito) | se puede sugerir | no aparece en su lista | 1 de diciembre de 2026 |
| [Banco de Bogotá](https://www.bancodebogota.com/documents/d/guest/tarifas-personas-2026-2027) | se puede sugerir: es al mes. En su página, la Gold LATAM Pass dice ["$42.490 mensual"](https://www.bancodebogota.com/personas/tarjetas-de-credito/gold-latam-pass), el mismo valor de la lista | no aparece en su lista | 1 de noviembre de 2026 |
| [DAVIbank](https://cdn.aglty.io/scotiabank-colombia/davibank/pdf/tasas-y-tarifas/segmento-persona-natural.pdf) (Scotiabank Colpatria) | se puede sugerir | según la deuda: lo escribe la persona | 1 de noviembre de 2026 |
| [AV Villas](https://www.avvillas.com.co/documents/d/productos-en-oficina/tarifas-1-de-noviembre-2026) | se puede sugerir la de cada mes; también cobra por trimestre | fijo por tarjeta | 1 de noviembre de 2026 |
| [Banco Popular](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/57ef2648-fdb7-435d-b803-055931d9805d/Tarifario-2027.pdf?MOD=AJPERES&CVID=q9CztKI) | se puede sugerir | fijo por tarjeta | 1 de enero de 2027 |
| [Nu](https://cdn.nubank.com.br/colombia/tarjeta_credito_tarifas_y_costos.pdf) | $0 | $0 | 30 de septiembre de 2026 |
| [Lulo](https://ayuda.lulobank.com/hc/es/articles/55556751597460--Qu%C3%A9-es-la-Tarjeta-de-Cr%C3%A9dito-Lulo-y-qu%C3%A9-beneficios-me-ofrece) | **no se carga todavía:** $0 en su página de ayuda, sin ver el original | según la deuda: $340 por millón | página del 11 de noviembre de 2026 |
| [BBVA](https://www.bbva.com.co/personas/informacion-practica/tasas-y-tarifas.html) | publicada la de 2027, **sin comparar:** su sitio no deja abrir el documento desde acá | fijo; la lista encontrada regía hasta noviembre de 2026 | 2027 |
| Banco de Occidente | **sin comprobar:** su sitio no deja abrir el documento | sin comprobar | |
| Davivienda | **sin comprobar:** su sitio no permite lectores automáticos | según la deuda, en una lista de julio | |

**Los valores comprobados,** sin IVA, por tarjeta principal. Las tarjetas de almacenes y aerolíneas tienen su propio valor, en el mismo documento.

| Tarjeta | Bancolombia | Bogotá | DAVIbank (ONE) | AV Villas | Popular |
|---|---|---|---|---|---|
| Clásica | $32.900 | $35.590 | $33.700 | $38.990 | $37.000 |
| Oro | $39.990 | $41.110 | $39.500 | $44.990 | $39.000 |
| Platinum | $43.650 | $45.890 | $43.800 | $45.990 | $44.000 |
| Black | $54.300 | $56.510 | $55.000 | $53.000 | $57.000 |
| Signature | | $56.510 | $55.000 | | |
| Infinite | $54.300 | $57.360 | $59.400 | | |

- **Bancolombia:** Clásica, Oro y Platinum son las de Visa y MasterCard. En Amex cambia: Azul $32.900, Verde $39.990, Oro $43.650, Platinum e ICON $54.300, Platinum Metal $125.000, Libre $0. Otras: Única $9.900, Joven $18.400, Ideal $19.700, Agro $20.100, Selección $32.900, World Legend $125.000, E-Card y CTA $0.
- **Banco de Bogotá:** la cobra al mes. Joven $21.140, Aliada y Economía $35.170, ON Clásica $36.110, ON Gold $42.490, Compras y Combustibles $22.100, Crecer $32.920, Logros $27.610.
- **DAVIbank:** Básica y ONE Cashback $33.700, Metal $137.900. ONE Light cobra $18.500 solo si pasa más de 12 meses sin uso.
- **Popular:** Más Puntos, Más Cashback, Exprés, Zafiro, Auténtica y Claro $37.000; Más Destinos $57.000; Más Propósito y Posible $18.000; Cero $0; Visa Hogar $37.000, gratis con el crédito de vivienda vigente. No la cobra si la persona compra o debe un mínimo.
- **Seguro al mes, Popular:** $3.626 Clásica y parecidas; $5.309 Oro; $5.854 Platinum, Black y Más Destinos.
- **Seguro al mes, AV Villas:** $4.179 Clásica, $4.230 Gold, $4.593 Platinum, $4.812 Black, $3.294 Facilísima, $7.346 Dinero Extra.
- **Seguro al mes, DAVIbank:** $0 hasta $50.000 de deuda; $3.290 hasta $500.000; $4.390 hasta $2.500.000; $5.490 hasta $5.000.000; $6.290 de ahí en adelante.
- **Una tarjeta adicional** (amparada) vale la mitad en Bogotá, DAVIbank y Popular. En AV Villas tiene su propio valor.
- **A veces cambia dos veces al año:** el seguro del Popular subió entre mayo y octubre de 2026. Por eso se guarda la fecha de cada valor y, si vence, no se muestra.
- Un banco puede subir una tarifa si [avisa 45 días antes](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=45054). La norma no dice cada cuánto.
- No se encontró una API de cuotas de manejo.
- **UVT de 2027:** varios medios dicen que la DIAN la fijó en $55.673, el valor que ya tiene la app, con la Resolución 000045 del 23 de diciembre de 2026 ([Infobae](https://www.infobae.com/colombia/2026/12/29/la-dian-fijo-la-uvt-para-2027-y-asi-incide-en-la-declaracion-de-renta-el-pago-de-impuestos-el-4x1000-sanciones-y-deducciones/)). Falta poner su número en `constants.js`: lo lleva la cuenta de Astrid.

**Sigue:** cuando Primera impresión quede lista, tres opciones de diseño con los textos aprobados, los valores y los datos de Avanzado, para su visto. **Falta comprobar:** Lulo, BBVA, Banco de Occidente y Davivienda. El 2026-12-31 sus sitios tampoco dejaron abrir el documento desde acá.
