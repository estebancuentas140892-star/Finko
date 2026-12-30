# Lo que cobra el banco por la tarjeta de crédito

> **Para qué sirve este archivo:** lo que decidió Esteban el 2026-12-30 sobre la cuota de manejo, el seguro y el aviso de valores aproximados, con lo comprobado en cada banco. **Estado:** decidido en el chat; sin dibujar ni programar.
> Se cruza con [`tarjeta-de-credito.md`](tarjeta-de-credito.md) y con el [ADR 372](../DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md) D5. Al programarlo lleva su propio ADR.

## Lo que decidió

- Finko **sugiere** la cuota de manejo oficial, con el banco y la fecha, y **la persona la confirma**.
- Todo dato tiene que ser verídico. Sin fuente oficial, el campo queda vacío.
- A mano van solo los datos que cambian una vez al año. Los demás llegan por una API o los escribe la persona, según su nivel.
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

## La explicación de cada cobro

Pedida por Esteban el 2026-12-30, para Principiante e Intermedio: de qué trata, cómo se consulta y por qué se cobra. Los textos y el lugar son propuesta de Claude: **falta su visto.**

- **Dónde:** en Mis cuentas, dentro de la tarjeta de crédito, una fila "Qué te puede cobrar". Abre una lista; al tocar un cobro sale su explicación con Tino (la mini-hoja del [ADR 219](../DECISIONS/219-captura-guiada.md) D9).
- La misma explicación se abre con la ⓘ junto a la cuota de manejo y desde "Ver por qué" del consejo de Inicio. Un solo texto para los tres lugares.
- En Avanzado queda solo la ⓘ junto a cada dato.

| Cobro | Qué es | Por qué te lo cobran | Dónde verlo | Qué puedes hacer |
|---|---|---|---|---|
| Cuota de manejo | Lo que pagas cada mes por tener la tarjeta | Por mantenerla disponible, aunque no la uses | En tu extracto, como "Cuota de manejo" | Pregunta en tu banco cómo pagar menos o nada |
| Seguro de vida deudor | Un seguro que paga tu deuda si mueres o quedas con una incapacidad total | El banco lo pide para que la deuda quede paga si te pasa algo | En tu extracto, como "Seguro de vida" | Pregunta si puedes usar un seguro que ya tengas |
| Intereses | Lo que pagas por usar el dinero del banco | Porque pagas una compra en varias cuotas o no pagas el total | En tu extracto, como "Intereses" | Paga a una cuota. En casi todas las tarjetas no cobra intereses |
| Compras en otra moneda | Una comisión por pasar la compra a pesos | Por hacer el cambio de moneda | En las tarifas de tu banco, como "Compras internacionales" | Antes de comprar, mira cuánto cobra cada tarjeta |
| Avances | Lo que cuesta sacar efectivo con la tarjeta | Es un préstamo: cobra comisión e intereses desde el primer día | En tu extracto, como "Avances" | Úsalo solo si no tienes otra opción |

**Fuentes:** Superintendencia Financiera, [cuota de manejo](https://www.superfinanciera.gov.co/publicaciones/10097491/normativanormativa-generalboletin-juridico-superintendencia-financieraboletin-juridico-numero-tarjeta-de-credito-cuota-de-manejo-legalidad-de-su-cobro-10097491/) y [seguro de deudores](https://www.superfinanciera.gov.co/publicaciones/15943/normativanormativa-generalboletin-juridico-superintendencia-financieraboletin-juridico-no-seguro-de-vida-grupo-deudores-15943/) (cada banco decide si lo exige); [BBVA](https://www.bbva.com.co/personas/productos/seguros/deudores/tarjeta-de-credito.html), que acepta un seguro propio; [Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/intereses-primer-mes-compras-tarjeta-credito), sobre intereses y avances. **Sin comprobar:** el nombre exacto de cada cobro en el extracto de cada banco.

## Banco por banco

Leído el 2026-12-30 con una herramienta que resume. **Antes de cargar un valor se compara con el documento original.**

| Banco | Cuota de manejo | Seguro de vida deudor |
|---|---|---|
| [Banco de Bogotá](https://www.bancodebogota.com/documents/d/guest/tarifas-personas-2026-2027) | publicada, desde el 1 de noviembre de 2026 | sin encontrar |
| [BBVA](https://www.bbva.com.co/personas/informacion-practica/tasas-y-tarifas.html) | publicada la de 2027 | [fijo](https://www.bbva.com.co/content/dam/public-web/colombia/documents/personas/seguros/Condiciones-Vigentes-Tarjetas-No-Congeladas.pdf) desde $50.000 de deuda; regía hasta noviembre de 2026 |
| [DAVIbank](https://cdn.aglty.io/scotiabank-colombia/davibank/pdf/tasas-y-tarifas/segmento-persona-natural.pdf) (Scotiabank Colpatria) | publicada, desde el 1 de noviembre de 2026; las compartidas, sin unir a su nombre | según la deuda |
| [Nu](https://cdn.nubank.com.br/colombia/tarjeta_credito_tarifas_y_costos.pdf) | $0, dato de octubre de 2026 | $0 en sus ejemplos |
| [Banco Popular](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/8cd0b76f-9493-4724-8ad7-31e3459c3a63/Tarifario-2026-Actualizado-Vigencia-15-de-mayo.pdf?MOD=AJPERES&CVID=pT-a5ux) | la de 2026; falta la de 2027 | fijo por tarjeta, salvo la Exprés en enero |
| [Bancolombia](https://chrdivulgar.org/2026/MARZO/04/Republica-04-03-26-03.pdf) | la lista encontrada venció en noviembre de 2026 | sin encontrar |
| [AV Villas](https://www.avvillas.com.co/documents/d/productos-en-oficina/tarifas-1-de-noviembre-2026) | publicada, sin poder unir valor y tarjeta | parece fijo por tarjeta |
| [Davivienda](https://federaciondecafeteros.org/wp-content/uploads/2026/08/TASAS-TARIFAS-DAVIVIENDA-31-07-2026.pdf) | publicada, sin poder unir valor y tarjeta | según la deuda |
| Banco de Occidente y Lulo | sin comprobar | sin comprobar |

- Un banco puede subir una tarifa si [avisa 45 días antes](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=45054). La norma no dice cada cuánto.
- No se encontró una API de cuotas de manejo.
- **UVT de 2027:** varios medios dicen que la DIAN la fijó en $55.673, el valor que ya tiene la app, con la Resolución 000045 del 23 de diciembre de 2026 ([Infobae](https://www.infobae.com/colombia/2026/12/29/la-dian-fijo-la-uvt-para-2027-y-asi-incide-en-la-declaracion-de-renta-el-pago-de-impuestos-el-4x1000-sanciones-y-deducciones/)). Falta poner su número en `constants.js`: lo lleva la cuenta de Astrid.

**Sigue:** el visto de Esteban a los datos de Avanzado. Después, comparar los valores con cada documento original y mostrar tres opciones de diseño.
