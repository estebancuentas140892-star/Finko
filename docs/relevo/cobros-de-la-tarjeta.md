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

Comparado con el documento de cada banco el 2026-12-30. **"Se puede sugerir"** quiere decir que la tarjeta y su valor están en el mismo renglón. Esteban aprueba los valores antes de que entren a la app.

| Banco | Cuota de manejo | Seguro de vida deudor | Rige desde |
|---|---|---|---|
| [Bancolombia](https://www.bancolombia.com/personas/tarifario/tarjeta-de-credito) | se puede sugerir | no aparece en su lista | 1 de diciembre de 2026 |
| [Banco de Bogotá](https://www.bancodebogota.com/documents/d/guest/tarifas-personas-2026-2027) | se puede sugerir | no aparece en su lista | 1 de noviembre de 2026 |
| [DAVIbank](https://cdn.aglty.io/scotiabank-colombia/davibank/pdf/tasas-y-tarifas/segmento-persona-natural.pdf) (Scotiabank Colpatria) | se puede sugerir | según la deuda: lo escribe la persona | 1 de noviembre de 2026 |
| [AV Villas](https://www.avvillas.com.co/documents/d/productos-en-oficina/tarifas-1-de-noviembre-2026) | se puede sugerir la de cada mes; también cobra por trimestre | fijo por tarjeta | 1 de noviembre de 2026 |
| [Banco Popular](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/57ef2648-fdb7-435d-b803-055931d9805d/Tarifario-2027.pdf?MOD=AJPERES&CVID=q9CztKI) | se puede sugerir | fijo por tarjeta | 1 de enero de 2027 |
| [Nu](https://cdn.nubank.com.br/colombia/tarjeta_credito_tarifas_y_costos.pdf) | $0 | $0 | 30 de septiembre de 2026 |
| [Lulo](https://ayuda.lulobank.com/hc/es/articles/55556751597460--Qu%C3%A9-es-la-Tarjeta-de-Cr%C3%A9dito-Lulo-y-qu%C3%A9-beneficios-me-ofrece) | $0, según su página de ayuda, leída con una herramienta que resume | según la deuda: $340 por millón | página del 11 de noviembre de 2026 |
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
- **Banco de Bogotá:** su lista no dice cada cuánto la cobra; falta confirmar que es al mes. Joven $21.140, Aliada y Economía $35.170, ON Clásica $36.110, ON Gold $42.490, Compras y Combustibles $22.100, Crecer $32.920, Logros $27.610.
- **DAVIbank:** Básica y ONE Cashback $33.700, Metal $137.900. ONE Light cobra $18.500 solo si pasa más de 12 meses sin uso.
- **Popular:** Más Puntos, Más Cashback, Exprés, Zafiro, Auténtica y Claro $37.000; Más Destinos $57.000; Más Propósito y Posible $18.000; Cero $0; Visa Hogar $37.000, gratis con el crédito de vivienda vigente. No la cobra si la persona compra o debe un mínimo.
- **Seguro al mes, Popular:** $3.626 Clásica y parecidas; $5.309 Oro; $5.854 Platinum, Black y Más Destinos.
- **Seguro al mes, AV Villas:** $4.179 Clásica, $4.230 Gold, $4.593 Platinum, $4.812 Black, $3.294 Facilísima, $7.346 Dinero Extra.
- **Seguro al mes, DAVIbank:** $0 hasta $50.000 de deuda; $3.290 hasta $500.000; $4.390 hasta $2.500.000; $5.490 hasta $5.000.000; $6.290 de ahí en adelante.
- **Una tarjeta adicional** (amparada) vale la mitad en Bogotá, DAVIbank y Popular. En AV Villas tiene su propio valor.
- **No siempre cambia una sola vez al año:** el seguro del Popular subió entre mayo y octubre de 2026. Por eso se guarda la fecha de cada valor y, si vence, no se muestra.
- Un banco puede subir una tarifa si [avisa 45 días antes](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=45054). La norma no dice cada cuánto.
- No se encontró una API de cuotas de manejo.
- **UVT de 2027:** varios medios dicen que la DIAN la fijó en $55.673, el valor que ya tiene la app, con la Resolución 000045 del 23 de diciembre de 2026 ([Infobae](https://www.infobae.com/colombia/2026/12/29/la-dian-fijo-la-uvt-para-2027-y-asi-incide-en-la-declaracion-de-renta-el-pago-de-impuestos-el-4x1000-sanciones-y-deducciones/)). Falta poner su número en `constants.js`: lo lleva la cuenta de Astrid.

**Sigue:** el visto de Esteban a los datos de Avanzado y a los valores. Después, tres opciones de diseño, cuando Primera impresión quede lista. **Falta comprobar:** BBVA, Banco de Occidente y Davivienda; su valor lo escribe la persona mientras tanto.
