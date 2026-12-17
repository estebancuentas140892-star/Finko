# ADR 225 - Inflación y tasa de usura al día (reabre el ADR 004)

**Estado:** Aceptada. Base aplicada en IND.2a (2026-12-17); falta IND.2b, la fuente oficial verificada (D6).
**Fecha:** 2026-12-17
**Autores:** Esteban (decisión: reabrir el ADR 004 con la cifra oficial tomada sola de la fuente, y sin aviso si la fuente falla, tomada en una tarjeta de decisión); Claude Opus 5.5 (implementación).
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

### D3. Respaldos distintos a propósito

- **Inflación:** gana la más reciente entre la de la fuente y el cierre de diciembre de `IPC_OBSERVADO_POR_ANIO` (`inflacionHoy()`). Inversiones la usa para la rentabilidad real.
- **Usura: sin respaldo.** `usuraHoy()` devuelve la cifra oficial solo entre `desde` y `hasta`; fuera de eso, `null`. Sin usura no hay fila en Ajustes ni aviso en la deuda: es imposible mostrar una usura vieja como vigente, que era el riesgo del ADR 004.

### D4. Dónde se ve

- **Ajustes, "Valores al día":** "Inflación anual 5,31 %, IPC a noviembre de 2026, DANE" siempre (con el respaldo si hace falta); "Tasa de usura 25,02 % E.A., Vigente en diciembre de 2026, Superintendencia Financiera" solo con una vigente.
- **Deuda con entidad:** el aviso ámbar de la tasa (`avisoTasaAlta`, ADR 142 D9) dice, si la tasa escrita supera la usura vigente: "28,5 % E.A. supera la tasa de usura vigente (25,02 %), el máximo que la ley permite cobrar. Revisa tu extracto: si es correcta, puedes reportarlo a la Superintendencia Financiera." Se guarda igual. Se pinta también al abrir una deuda ya guardada.

### D5. Regla 12 de `CLAUDE.md`

Pasa a: las constantes legales anuales (SMMLV, UVT, auxilio) viven en `constants.js` con fecha de revisión; los indicadores de alta frecuencia (inflación mensual, usura) solo entran con una fuente oficial que se consulte sola, nunca como tabla a mano.

### D6. Pendiente: la fuente oficial (IND.2b)

`ADAPTADORES.inflacion` y `ADAPTADORES.usura` quedan en `null` hasta verificar, desde un entorno con acceso a `www.datos.gov.co` y a los servidores del Banco de la República, qué conjunto o serie dar, el formato de su respuesta y que el navegador la pueda pedir (CORS). Mientras tanto no sale ningún pedido: la inflación es la del cierre de diciembre (como antes) y la usura no se muestra. IND.2b agrega la fuente al registro de `fuentes.js`, escribe cada adaptador (`fuente`, `ruta`, `leer`) con una respuesta real en sus tests, cambia el texto del interruptor en Ajustes para nombrarlas, actualiza la política de privacidad (sección 4.4, hoy solo nombra Frankfurter), bloquea los hosts nuevos en los E2E (`--host-resolver-rules` de `playwright.config.js`) y agrega la entrada de novedades.

## Alternativas rechazadas

- **Volver a la tabla `USURA_POR_PERIODO`:** el mismo costo y el mismo riesgo que motivaron el ADR 004.
- **Mostrar la última usura conocida cuando la fuente falla:** el usuario lo descartó; una cifra legal vencida rotulada como vigente es peor que ningún aviso.
- **Una referencia aproximada ("ronda el 25 %"):** no es la cifra oficial; ya se había descartado en el ADR 004.
- **Escribir los adaptadores sin ver la respuesta real:** un formato supuesto que falla en producción pausaría la fuente sin avisar; por eso D6 espera la verificación.

## Consecuencias

- **Positivas:** la inflación y la usura se ponen al día sin que nadie edite una tabla; la persona ve si su crédito pasa el tope legal.
- **Negativas:** dos consultas más por dispositivo, a lo sumo una cada 12 horas mientras falte el dato nuevo. Hasta IND.2b, nada visible cambia salvo la fila de inflación en Ajustes.
- **Riesgo:** una fuente que cambia de formato deja de responder algo válido; `fuentes.js` la pausa tras tres fallos y, para la usura, el aviso simplemente no aparece.
