# ADR 230 - Niveles de experiencia: Principiante, Intermedio y Avanzado

**Estado:** Aceptada. NIV.1 aplicada (2026-12-17, SW v953); NIV.2a aplicada (2026-12-20, SW v996, D12); NIV.2b aplicada (2026-12-20, SW v998, D13 y D14); NIV.2c aplicada (2026-12-21, SW v1022, D15 y D16); NIV.2e aplicada (2026-12-23, SW v1072, D17); NIV.3a aplicada (2026-12-24, [ADR 299](299-el-total-de-cada-fin-de-mes.md)); NIV.2d y NIV.3 a NIV.5 pendientes en el tablero.
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido: tres niveles de conocimiento financiero sobre los mismos datos, que cambien la experiencia completa y no bloqueen funciones; aprobó en una tarjeta de decisión la propuesta "Finko: niveles de experiencia, auditoría y propuesta" con sus cinco recomendaciones); Claude Opus 5.5 (auditoría e implementación).
**Relación:** **Acota** el [ADR 003](003-tono-neutral-profesional.md) (en Avanzado se permiten términos técnicos, cada uno con su línea que lo explica; rige desde NIV.3). **Reabre** la nota 1 del D3 del [ADR 024](024-reorganizacion-navegacion-movil.md) (Análisis vuelve a mostrar el ingreso como flujo: en NIV.1 solo en Principiante). **Respeta** el [ADR 087](087-inicio-en-movil-tambien-avisa-y-no-resume.md) (Inicio avisa, no resume: el panel de Avanzado vive en Análisis), el [ADR 101](101-finko-del-adulto-decide-no-ensena.md) (el adulto decide, no recibe lecciones) y el [ADR 219](219-captura-guiada.md) (los formularios guiados no cambian). **No toca** el perfil del niño ([ADR 093](093-perfiles-en-el-dispositivo-y-modo-nino.md), [ADR 100](100-el-nino-empieza-solo.md)). No toca el ADN ni el schema (sigue en v60). Sin servicios nuevos ni costos.

---

## Contexto

Finko se pensó para personas con poco conocimiento financiero, pero con el tiempo sumó límites, metas, comparaciones, la salud del dinero, lo que tienes y lo que debes, y el monitor de renta. Para quien empieza, Análisis muestra todo a la vez; para quien ya sabe, faltan herramientas (flujo de caja, evolución del patrimonio, endeudamiento).

Esteban pidió tres niveles con cuatro condiciones:

1. **Una sola app y una sola base de datos.** Un gasto de $50.000 es el mismo en los tres niveles; solo cambia cómo se presenta.
2. **El nivel cambia la experiencia completa** (lenguaje, formularios, Inicio, Gastos, Deudas, Análisis, gráficos), no solo esconde botones.
3. **Principiante no se siente infantil:** conserva la identidad de Finko y a Tino como acompañante. El perfil del niño es otro público y no se reemplaza.
4. **La persona cambia de nivel cuando quiera** desde Configuración. Finko puede sugerir avanzar, pero nunca cambia el nivel solo.

La auditoría encontró que Finko de hoy ya es casi todo Intermedio y parte de Avanzado. Por eso los niveles se construyen alrededor de lo que existe, sin rehacerlo.

## Decisión

### D1. Tres niveles con nombres simples

| Nivel | Frase al elegir | Qué cambia |
|---|---|---|
| **Principiante** | Quiero aprender a organizar mi dinero desde cero. | Lo esencial primero y Tino acompaña. Lo demás sigue a un toque |
| **Intermedio** | Ya organizo mi dinero y quiero mejorar mi control. | Finko tal como es hoy |
| **Avanzado** | Quiero herramientas detalladas para analizar mis finanzas. | Análisis detallados y lenguaje técnico explicado (desde NIV.3) |

Las frases son las del pedido de Esteban. Los nombres "Cavernícola financiero" y "Profesional financiero" de la idea original se cambiaron por nombres simples (recomendación 1 aprobada): un nombre que suena a burla no invita a elegirlo, y la voz de Finko es neutral (ADR 003).

### D2. Nada se bloquea: el nivel decide qué se ve primero

El nivel cambia **qué se muestra y con cuánta profundidad**, nunca qué se guarda ni qué se puede hacer. Cambiar de nivel no borra, no mueve y no convierte nada. Cada pantalla simplificada tiene su salida a la completa (en NIV.1, "Ver el análisis completo").

### D3. Una sola tabla dice qué ve cada nivel

`modules/infra/nivel.js` es la única fuente:

- `_PIEZAS`: qué pieza ve cada nivel. Una sección pregunta con `ve(pieza)` y no decide por su cuenta.
- **Una pieza que no está en la tabla se ve en todos los niveles.** Así una sección que todavía no distingue niveles no cambia, y cada rebanada suma sus piezas sin tocar las demás.
- Vive en `infra/` porque la leen varios dominios (Análisis, Ajustes, el onboarding) y ningún dominio importa a otro (ADN 10).

En NIV.1 hay dos piezas: `analisis-esencial` (Principiante) y `analisis-completo` (Intermedio y Avanzado).

### D4. Se elige al empezar y se cambia en Ajustes

- **Al empezar:** después de aceptar los documentos y antes de la primera cuenta (ADR 227 D3), Tino pregunta "¿Cómo quieres usar Finko?" con las tres opciones y "Lo elijo después" pegado al pie. Quien no elige queda en **Principiante**, el más sencillo: el nivel se guarda al aceptar los documentos, así que cerrar este paso no lo deja sin nivel.
- **En Ajustes:** "Cómo ves Finko", con las tres opciones y la actual marcada. En el teléfono es una fila de "Tú y tu familia"; en el escritorio, un bloque de "Tu cuenta". Lejos del grupo "La app" que edita la Etapa 3 (ADR 229), para no chocar.
- **Finko nunca cambia el nivel solo.** Sugerir avanzar es NIV.5, y siempre como sugerencia que la persona acepta o no.

### D5. Quien ya usaba Finko sigue en Intermedio

Un `config.nivel` ausente o raro se lee como **Intermedio**, que es Finko tal como era. Quien actualiza no ve ningún cambio hasta que elija otro nivel, y Novedades (v953) le cuenta que puede elegir. Pasarlo a Principiante sin preguntarle le cambiaría la app que ya conoce.

### D6. El dato y el evento

- **`S.config.nivel`**: `'principiante' | 'intermedio' | 'avanzado'`. Sin bump de schema, como `tecladoTelefono`: el estado inicial trae `'intermedio'` y lo ausente se lee igual.
- Viaja con el resto de la configuración a la nube (ADR 096): el nivel es de la persona, no del dispositivo.
- **`nivel:cambio`** (`{ nivel }`) al elegir otro. Elegir el que ya está no guarda ni avisa. Ajustes repinta todo con `renderAll()`; Análisis escucha el evento y vuelve a la vista del nivel nuevo.

### D7. Análisis en Principiante: tu mes en tres respuestas

La misma pantalla en el teléfono y en el escritorio:

1. **¿Cuánto te entró?** La suma de los ingresos anotados del mes hasta hoy (`S.ingresosPuntuales`, que también guarda el crédito de un ingreso fijo). Sin ingresos, lo dice y ofrece anotar uno.
2. **¿Cuánto gastaste?** El consumo del mes hasta hoy, el mismo de "En qué gastas" (`datosPeriodo`, ADR 139 D2): el abono a una deuda no cuenta dos veces.
3. **¿En qué se fue?** Las cinco categorías mayores en pesos, cada una con su teja y una barra contra la mayor, y cuántas más hay.

- **En pesos, sin porcentajes.** Una sola gráfica (las barras).
- **Lo que queda** ("Te quedan $X de lo que te entró este mes") solo se dice si hay ingresos: sin ellos sería un número que nadie anotó.
- **Tino acompaña** en la cabecera y en el vacío ("Aquí verás cómo va tu mes", con "Anotar un gasto" y "Anotar un ingreso").
- **"Ver el análisis completo"** muestra el de Intermedio con una franja: "Estás viendo el análisis completo. Volver a tu mes en tres respuestas". Vale mientras la persona siga en Análisis; al salir, vuelve a lo esencial. Es estado de la pantalla, no se guarda.
- Respeta el ojo de privacidad de Análisis: con los montos ocultos, ninguna cifra se ve.
- `tuMesEnTresRespuestas()` (`analisis/logic.js`, pura) arma los datos; `analisis/esencial.js`, la pantalla.

**Por qué se reabre el ADR 024.** Esa nota dejó el ingreso fuera de Análisis como flujo para respetar la v8.8 ("la app no rastrea ingresos"). Para quien empieza, "¿cuánto me entró y cuánto gasté?" es la primera pregunta, y se contesta con lo que ya se anota. En NIV.1 el cambio es solo de Principiante: Intermedio no cambia. El flujo de caja de seis meses llega con Avanzado (NIV.3).

### D8. Lenguaje técnico solo en Avanzado, siempre explicado

Principiante e Intermedio siguen el ADR 003 sin cambios. En Avanzado se permiten términos como "flujo de caja", "patrimonio" o "nivel de endeudamiento", cada uno con una línea que dice qué es en palabras de todos los días. Rige desde NIV.3, que es cuando Avanzado tiene contenido propio.

### D9. El panel de Avanzado vive en Análisis

Inicio avisa y no resume (ADR 087): el panel con los análisis detallados va en Análisis, y desde Inicio hay un enlace. NIV.3.

### D10. El perfil del niño no tiene nivel

Su app es otra (ADR 093) y no lee `config.nivel`. Edad no es lo mismo que conocimiento: un adulto puede ser Principiante, y la experiencia del niño se queda como está.

### D12. Inversión no se ofrece a Principiante (NIV.2a)

Pedido directo (2026-12-20): quien elige Principiante seguía viendo Inversión, que es para alguien con más experiencia. Lo que se ofrece debe ir con el nivel.

- **Pieza `ahorro-inversion`**, de Intermedio y Avanzado. En Principiante se oculta el enlace del sidebar, la pestaña de Ahorro, la fila de Inversión en la hoja "¿Para qué sirve?" de Ahorro (el título dice "tres lugares") y los accesos "Explorar inversiones" y "Aportar a tus inversiones" del asistente de distribución.
- **Lo anotado manda:** con una inversión registrada, Principiante la sigue viendo (`seMuestra()`). El nivel ordena lo que se ofrece, nunca esconde datos (D2).
- **No se bloquea:** `#inversion` sigue abriendo, la lección de invertir de Aprende sigue llevando ahí, y Análisis completo sigue mostrando su total. Cambiar a Intermedio la devuelve.
- **Sin hueco:** en el teléfono, el par de pestañas de Ahorro que pierde a Inversión queda de una columna y crece la mitad, así Fondo, Reservas y Metas llenan el riel (corregido el 2026-12-20, SW v1007).
- **Una sola puerta:** `seOfreceLugar(hash)` en `infra/nivel.js` y el atributo `data-pieza`, que `ui/piezas.js` sincroniza en cada render y al cambiar de nivel.

### D13. Principiante: lo esencial y en pesos (NIV.2b)

Pedido directo (2026-12-20): "que mires qué le puede servir a cada uno y qué no". Para quien empieza, un porcentaje o una estrategia de pago son una capa más que leer.

- **Pieza `deudas-estrategia`** (Intermedio y Avanzado): Principiante no ve el simulador Avalancha o Bola de nieve ni la entrada "Finko revisó tus deudas" que lleva a él. Sigue viendo cada deuda, su cuota, su fecha y cuánto debe. El acceso del asistente de distribución dice "Ver tus deudas".
- **Pieza `porcentajes`** (Intermedio y Avanzado): en Principiante, la leyenda de la barra de Gastos dice el monto de cada categoría, la comparación con el mes anterior va en pesos ("$48.000 menos que noviembre") y una deuda sin cupo ni cuota dice "$X pagado". Con el ojo puesto, la comparación no sale.

### D14. Avanzado: sin los consejos que ya conoce (NIV.2b)

Para quien ya sabe, que Finko le repita cómo ahorrar molesta. Se separa **el hecho** (cuánto, cuándo, qué venció, qué se pasó del límite), que ven todos, del **consejo** (qué debería hacer), que deja de ver Avanzado.

- **Pieza `consejos`** (Principiante e Intermedio). Avanzado no ve: en Límites, las felicitaciones y las sugerencias (tipos `refuerzo` e `info`; las alertas de exceso siguen); en Ahorro, la línea de "lo recomendado es guardar al menos el 20 %" bajo la tasa del mes; en el gasto con tarjeta, el aviso de que un avance cobra intereses; en Inicio, el aviso "Tus avances" (`avances-seguidos`); en la tarjeta de reparto, la razón pegada al pie (las razones siguen plegadas en "Por qué esta propuesta").
- **Intermedio no cambia:** sigue siendo Finko como era (D5).
- **No se tocan** los avisos de pagos, límites excedidos, respaldo ni metas alcanzadas: son hechos. Tampoco las hojas de ayuda (?), que se abren a pedido.
- Ajustes dice el cambio: Principiante "Ves lo esencial, en pesos, y Tino te acompaña con consejos"; Avanzado "Finko completo, sin los consejos que ya conoces".

### D15. Principiante: Finko ayuda más (NIV.2c)

Pedido directo (2026-12-21): los niveles son una escuela. Quien no sabe nada de finanzas necesita respuestas simples y que Finko le avise; quien avanza, menos ayuda. Principiante no necesita un análisis: necesita saber cuánto tiene, cuánto gastó, cuánto puede gastar y qué tiene que pagar. Lo primero, lo segundo y lo cuarto ya estaban (el saldo, Día a día en pesos, Atención hoy); faltaba lo tercero y una ayuda con las deudas.

- **Pieza `puedes-gastar`** (solo Principiante): bajo el saldo de Inicio, "Puedes gastar $X hasta fin de mes" y "Unos $Y al día, después de pagar $Z". $X es el dinero de hoy menos lo que falta pagar del mes (lo vencido y lo que vence hasta el último día), con el mismo motor de "Pagar los N" (`pagosPendientesDelMes`). Si los pagos pasan el dinero, no da una cifra negativa: dice "Tus pagos del mes suman más que tu dinero" y cuánto falta. Con el ojo puesto o sin cuentas, no sale. Es un aviso (ADR 087), no un resumen.
- **Pieza `deuda-primero`** (solo Principiante): en Deudas, con Tino, qué deuda atender primero en una frase ("Abona primero a Tarjeta: es la más pequeña..."). No es otro cálculo: traduce la recomendación principal del motor (ADR 189 D5), así dice lo mismo que "Finko revisó tus deudas" de Intermedio. Sin porcentajes ni estrategias (D13). Si una deuda crece, dice eso primero.
- **El resumen de cada pestaña se queda.** La hoja "Resumen" (las barras de seis meses) es también el selector de mes y solo se abre a pedido; está en pesos y se entiende sin saber finanzas.

### D16. Avanzado: menos avisos (NIV.2c)

Quien ya sabe qué es un gasto fantasma o qué deuda pagar primero no necesita que Finko se lo diga cada mes. Se amplía la pieza `consejos` (D14), que Avanzado no ve:

- **Gastos fantasma** (la sugerencia de Día a día con Tino y el aviso de gastos hormiga de escritorio). La pregunta "¿Fue una necesidad o un deseo?" sí sale: es un dato que falta, no un consejo.
- **"Finko revisó tus deudas"**: en su lugar, la entrada de siempre al simulador ("¿Cómo salir más rápido?"). La herramienta queda; el consejo, no.
- **El aviso "Tus suscripciones"** de Inicio (`suscripciones-varias`), que invita a revisarlas.
- Siguen en Avanzado los hechos: pagos, débitos sin saldo, límites pasados, respaldo, metas y "¿Es un gasto fijo?", que ahorra trabajo de anotar.
- **Intermedio no cambia**: ve las alertas de siempre (D5).

### D17. Pagar en otra moneda se ofrece desde Intermedio (NIV.2e)

Pedido directo (2026-12-23): los pagos en dólares son de Intermedio. A quien empieza le sobraba una opción que casi nunca usa.

- **Pieza `otra-moneda`** (Intermedio y Avanzado). Principiante deja de ver "Pagué en otra moneda" y "Me lo cobran en otra moneda" al llenar a mano, en un pago fijo nuevo, al corregir uno y en el formulario del computador. "¿Qué es?" dice "Con factura o cuotas".
- **Quien ya la usa la sigue viendo:** con un solo gasto o pago en otra moneda, Principiante la tiene en todas partes (`seMuestra()`, como Inversión en D12).
- **Lo dicho se entiende igual en los tres:** "Netflix 10 dólares" y el mensaje del banco en dólares se pasan a pesos y se pueden corregir ahí mismo. Leerlos como diez pesos sería anotar mal (ADR 280).
- Lo guardado no cambia al cambiar de nivel, y Ajustes lo nombra en Intermedio para que se sepa dónde está.
- **Alternativa descartada:** quitarla de Principiante sin excepción. Dejaría sin cómo corregir a quien ya paga algo en dólares.
- **Límite:** "Dólar oficial" sigue en "Valores al día" de Ajustes en los tres niveles: es un dato, no un pago.

### D11. Las rebanadas

| Rebanada | Qué entra |
|---|---|
| **NIV.1** (esta) | La base (D3, D6), elegir al empezar y en Ajustes (D4), Novedades (D5) y Análisis en Principiante (D7) |
| NIV.2a | Inversión fuera de la navegación de Principiante (D12) |
| NIV.2b | Estrategia de deudas y porcentajes fuera de Principiante (D13); consejos fuera de Avanzado (D14) |
| NIV.2c | Principiante: "cuánto puedes gastar" en Inicio y qué deuda atender primero (D15); Avanzado con menos avisos (D16) |
| NIV.2d | La tarjeta de reparto del ingreso en pesos para Principiante |
| NIV.2e | Pagar en otra moneda, desde Intermedio (D17) |
| NIV.3 | Avanzado: flujo de caja de seis meses, nivel de endeudamiento, variación por categoría y el lenguaje técnico explicado (D8, D9) |
| NIV.4 | Evolución del patrimonio, con la foto mensual que Finko guarda desde NIV.3a ([ADR 299](299-el-total-de-cada-fin-de-mes.md), sin bump de schema) |
| NIV.5 | Finko sugiere avanzar, sin cambiar el nivel solo |

Los informes avanzados ya tienen su tarjeta (MEJ.5): no se duplican aquí.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Tres modos o tres apps separadas | Esteban lo descartó: mismos datos y mismos movimientos, una sola app |
| Bloquear funciones según el nivel | Un Principiante que necesita un límite tendría que "subir de nivel" para usarlo. El nivel ordena, no prohíbe (D2) |
| Nombres "Cavernícola financiero" y "Profesional financiero" | Suenan a burla o a examen; nadie elige con gusto "Cavernícola" (D1) |
| Pasar a todos los que ya usan Finko a Principiante | Les cambiaría sin aviso la app que ya conocen (D5) |
| Que cada sección decida por su cuenta qué ve cada nivel | La regla quedaría repartida en diez archivos y se contradiría. Una tabla (D3) |
| Un nivel por sección (Principiante en Gastos, Avanzado en Análisis) | Más decisiones para quien menos sabe; el nivel es de la persona |
| Guardar el nivel en una clave aparte de `localStorage` | Saldría del respaldo y de la nube. `config` ya viaja en los dos |
| Bump de schema con migración para el nivel | No hay dato que convertir: lo ausente se lee como Intermedio (D5, D6) |
| Usar el perfil del niño como Principiante | Confunde edad con conocimiento (D10) |
| Mostrar en Principiante lo que queda aunque no haya ingresos | "Te quedan -$861.000" asusta y no es cierto: faltan los ingresos, no el dinero |

## Consecuencias

- **Pruebas:** unitarias en `tests/unit/niveles.test.js` (la tabla, `elegirNivel`, `tuMesEnTresRespuestas`, la pantalla de Principiante, `renderAnalisis` según el nivel, el paso de elegir y Ajustes); E2E en `tests/e2e/niveles.test.js` (Principiante en el teléfono y el escritorio, el completo y de vuelta, elegir en Ajustes, Intermedio sin cambios). `smoke.test.js` y `primera-cuenta-e-ingresos.test.js` recorren el paso nuevo del onboarding.
- **Avanzado ve por ahora lo mismo que Intermedio.** Ajustes lo dice ("Los análisis detallados llegan en las próximas versiones") en vez de prometer lo que aún no hay.
- **Límite:** "¿Cuánto te entró?" depende de que la persona anote sus ingresos. Un ingreso fijo cuenta cuando queda registrado como recibido (el crédito automático, "Distribuir" o anotarlo como ingreso de una vez), no en la fecha en que se espera.
- **Para las rebanadas que siguen:** cada pantalla nueva por nivel suma su pieza a `_PIEZAS` y pregunta con `ve()`. No se lee `S.config.nivel` directo.
