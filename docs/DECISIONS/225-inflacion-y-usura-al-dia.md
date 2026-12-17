# ADR 225 - Inflación y tasa de usura al día (reabre el ADR 004)

**Estado:** Aceptada. Base aplicada en IND.2a y la usura automática en IND.2b (2026-12-17). La inflación no se muestra hasta que exista una fuente que se consulte sola (D3, D6).
**Fecha:** 2026-12-17
**Autores:** Esteban (decisiones: reabrir el ADR 004 con la cifra oficial tomada sola de la fuente, y sin aviso si la fuente falla, en una tarjeta de decisión; la regla de D5, en el hilo de IND.2b); Claude Opus 5.5 (implementación).
**Relación:** **Decide** el [ADR 224](224-valores-al-dia.md) D4. **Supera** el [ADR 004](004-eliminar-tasa-usura.md): la usura vuelve, sin tabla que mantener. **Cambia** la regla 12 de `CLAUDE.md` (D5). Toda consulta sigue por `infra/fuentes.js` y el interruptor de Ajustes ([ADR 223](223-integraciones-por-una-sola-puerta.md)). Solo servicios gratuitos. Sin migración.

---

## Contexto

El ADR 004 quitó la usura porque mantenerla a mano (una entrada por certificación) costaba más que el aviso que alimentaba, y una tabla olvidada mostraba una cifra vieja como vigente. El ADR 224 D4 propuso traerla de vuelta, junto con la inflación, desde una fuente oficial que se consulte sola: sin tabla, el costo del ADR 004 desaparece. El usuario aprobó reabrirlo con una condición: solo la cifra oficial y, si la fuente falla, ningún aviso.

## Decisión

### D1. Un solo lugar y una sola forma de guardar

`infra/indicadores.js` pide los dos valores junto con el dólar (`actualizarIndicadores()`, al abrir y al volver la conexión) y los guarda en `S.config.indicadores`, que viaja con `config`:

- `inflacion: { valor, periodo: 'YYYY-MM', fuente, consultada }`
- `usura: { valor, desde, hasta, fuente, consultada }` (efectiva anual, crédito de consumo y ordinario)

Cada valor se valida antes de guardarse (inflación entre -20 % y 100 %; usura entre 5 % y 100 % con una vigencia de a lo sumo un trimestre). Lo inválido no reemplaza nada y una cifra más vieja que la guardada solo renueva `consultada`.

### D2. Cuándo se pide

- **Inflación:** si falta la del mes pasado (el último que el DANE pudo publicar) y no se pidió en las últimas 12 horas.
- **Usura:** si no hay o la certificación guardada venció, y no se pidió en las últimas 12 horas. Una vigente no se vuelve a pedir.

### D3. Sin respaldo escrito a mano

Ninguno de los dos tiene una cifra de respaldo: una tabla a mano de un dato que cambia cada mes se olvida y muestra un valor viejo como real (regla de D5).

- **Inflación:** `inflacionHoy()` devuelve la de la fuente solo si es de hace a lo sumo dos meses; si no, `null`. Sin ella no hay fila en Ajustes e Inversiones dice solo cuánto crece el dinero, sin la rentabilidad real. `IPC_OBSERVADO_POR_ANIO` (cierre de diciembre) e `INFLACION_OBJETIVO` se borraron de `constants.js`.
- **Usura:** `usuraHoy()` devuelve la cifra oficial solo entre `desde` y `hasta`; fuera de eso, `null`. Sin usura no hay fila en Ajustes ni aviso en la deuda: es imposible mostrar una usura vieja como vigente, que era el riesgo del ADR 004.

### D4. Dónde se ve

- **Ajustes, "Valores al día":** "Inflación anual 5,31 %, IPC a noviembre de 2026, DANE" y "Tasa de usura 25,02 % E.A., Vigente en diciembre de 2026, Superintendencia Financiera", cada una solo si llegó de la fuente y sigue al día.
- **Inversiones:** con inflación, "Tu dinero crece 10% al año. Como los precios suben 5,31%, lo que de verdad ganas es 4,69%."; sin ella, solo la primera frase.
- **Deuda con entidad:** el aviso ámbar de la tasa (`avisoTasaAlta`, ADR 142 D9) dice, si la tasa escrita supera la usura vigente: "28,5 % E.A. supera la tasa de usura vigente (25,02 %), el máximo que la ley permite cobrar. Revisa tu extracto: si es correcta, puedes reportarlo a la Superintendencia Financiera." Se guarda igual. Se pinta también al abrir una deuda ya guardada.

### D5. Regla 12 de `CLAUDE.md`: cada dato según cada cuánto cambia

Decisión del usuario, para todo dato externo de Finko:

- **Cambia una vez al año** (SMMLV, auxilio de transporte, UVT): primero se busca una API; si no hay, se escribe a mano en `constants.js` con fecha de revisión.
- **Cambia más seguido** (inflación, usura, dólar): primero se busca una API; si no hay, **no se implementa**. Nunca una tabla a mano ni una cifra fija de respaldo.

### D6. La fuente oficial (IND.2b)

**Usura, aplicada y verificada el 2026-12-17.** Conjunto "Tasa de interés bancario corriente - TIBC" de la Superintendencia Financiera en datos.gov.co (`pare-7x5i`, Socrata): JSON, sin clave, `Access-Control-Allow-Origin: *`, una fila por modalidad y vigencia mensual (la de diciembre de 2026 llegó el 1 de diciembre, resolución 1908). Finko pide solo la última de "CONSUMO Y ORDINARIO" y calcula la usura como 1,5 veces el IBC (Código de Comercio, art. 884), en centésimas de punto: 19,51 % da 29,27 %. Fuente `datos` en `fuentes.js`, `connect-src` de `vercel.json`, política de privacidad 4.5 y `--host-resolver-rules` de los E2E.

**Inflación, descartada mientras no haya API (regla de D5).** datos.gov.co no publica el IPC del país (solo el de Cali, hasta 2016) y el conjunto de la UVR no es tabular. El servicio SDMX del Banco de la República (`https://totoro.banrep.gov.co/nsi-jax-ws/rest/data`, gratuito y sin clave, XML) no tiene un flujo del IPC según su guía técnica, pero sí `DF_UVR_DAILY`: la UVR crece entre el 16 de un mes y el 15 del siguiente con la variación del IPC del mes anterior, así que la inflación anual a un mes M es UVR(15 de M+2) / UVR(15 de M+2 un año antes) - 1. El 2026-12-17 ese servicio respondía "Sitio temporalmente fuera de servicio" y no se pudo verificar su formato ni su CORS, así que no hay adaptador: `ADAPTADORES.inflacion` queda en `null` y no sale ningún pedido. Si vuelve y responde con CORS, se escribe el adaptador con una respuesta real en sus tests. El portal de series (`suameca.banrep.gov.co`) no documenta su API y envía un certificado sin el intermedio. Descartados: FRED (dato de la OCDE sin actualizar desde mayo de 2025 y con clave) y el Banco Mundial (solo anual). Un proxy propio rompería la regla 3.

**Salario mínimo, auxilio y UVT:** sin API oficial (decretos del Ministerio de Trabajo y resolución de la DIAN; solo hay sitios de terceros). Por la regla de D5 siguen a mano, como una entrada anual en `LEGAL_POR_ANIO`, que Finko aplica sola el 1 de enero.

Lo que decía D6 al aplicar IND.2a:

`ADAPTADORES.inflacion` y `ADAPTADORES.usura` quedan en `null` hasta verificar, desde un entorno con acceso a `www.datos.gov.co` y a los servidores del Banco de la República, qué conjunto o serie dar, el formato de su respuesta y que el navegador la pueda pedir (CORS). Mientras tanto no sale ningún pedido: la inflación es la del cierre de diciembre (como antes) y la usura no se muestra. IND.2b agrega la fuente al registro de `fuentes.js`, escribe cada adaptador (`fuente`, `ruta`, `leer`) con una respuesta real en sus tests, cambia el texto del interruptor en Ajustes para nombrarlas, actualiza la política de privacidad (sección 4.4, hoy solo nombra Frankfurter), bloquea los hosts nuevos en los E2E (`--host-resolver-rules` de `playwright.config.js`) y agrega la entrada de novedades.

## Alternativas rechazadas

- **Volver a la tabla `USURA_POR_PERIODO`:** el mismo costo y el mismo riesgo que motivaron el ADR 004.
- **Mostrar la última usura conocida cuando la fuente falla:** el usuario lo descartó; una cifra legal vencida rotulada como vigente es peor que ningún aviso.
- **Una referencia aproximada ("ronda el 25 %"):** no es la cifra oficial; ya se había descartado en el ADR 004.
- **Escribir los adaptadores sin ver la respuesta real:** un formato supuesto que falla en producción pausaría la fuente sin avisar; por eso D6 espera la verificación.
- **Inflación con el cierre de diciembre como respaldo** (lo que hacía IND.2a): una cifra a mano de un dato mensual; la regla de D5 la descarta.
- **Un proxy propio o un sitio de terceros para la inflación o el salario mínimo:** rompe la regla 3 o depende de alguien que no es la fuente oficial.

## Consecuencias

- **Positivas:** la usura se pone al día sin que nadie edite una tabla y la persona ve si su crédito pasa el tope legal; ningún dato mensual puede quedar viejo por olvido.
- **Negativas:** una consulta más por dispositivo, a lo sumo una cada 12 horas mientras falte la certificación nueva. Inversiones pierde la rentabilidad real hasta que haya una fuente de la inflación.
- **Riesgo:** una fuente que cambia de formato deja de responder algo válido; `fuentes.js` la pausa tras tres fallos y, para la usura, el aviso simplemente no aparece.
