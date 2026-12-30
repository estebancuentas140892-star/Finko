# Los íconos nuevos, en toda la app

> **En qué va cada ícono de la familia nueva y cómo se sigue.** El porqué: [ADR 396](../../DECISIONS/396-una-sola-familia-de-iconos.md).
> Revisado: 2026-12-30.

| Grupo | Íconos | En qué va |
|---|---|---|
| Ya escogidos | Mercado, Restaurantes, Café, Antojos, Transporte, Moto, Carro, Salud | Carlos Mario, 2026-12-29 (PR 281) |
| Registrar | Recibí 5, Presté 18 (naranja), Retiré 7, Transferí 4, Gasté 6, Hablar 1, Leer documento 3, Mensaje 3, A mano 8 | Carlos Mario, 2026-12-29 ([dibujos](https://github.com/estebancuentas140892-star/Finko/blob/claude/registrar-me-llego/docs/relevo/factura-al-final/iconos/anotar-ideas.mjs), PR 281). Falta aprobar sus pantallas por número |
| 1. Casa y familia | **Escogidos** (Carlos Mario, 2026-12-29): Hogar 6, la sala con matera; Mascotas 7, la lora de perfil, con el pico, el ojo y las plumas más marcados para que se entienda en pequeño; Cuidado personal 4, la crema de dispensador; Familia, los tres bajo una sola ruana, el que ya escogió Astrid ([cómo se hace](https://github.com/estebancuentas140892-star/Finko/blob/claude/project-thread-qj7g1a/docs/relevo/iconos-familia/iconos.py), ADR 394 D7) | [las ideas](grupo-1.jpg) |
| 2. Estudio, gustos y otros | **Escogidos** (Carlos Mario, 2026-12-29): Educación 1, el morral del colegio; Entretenimiento 2, las crispetas; Ropa 2, la ruana (en pequeño no se confunde con la de Familia, que lleva tres cabezas); Tecnología 9, el computador con tinto; Otros 9, el sello de cuatro figuras | [las ideas](grupo-2.jpg) |
| 3. Fijos: la casa y las comunicaciones | **Escogidos** (Carlos Mario, 2026-12-29): Servicios públicos 3, el poste del barrio; Internet y TV 1, el televisor con señal; Celular 3, la tarjeta SIM; Administración 1, la portería con talanquera; Arriendo 14, la llave con techo de teja. El color sale del que ya tiene cada uno en la app (ADR 323 D3), más hondo de día | [las ideas](grupo-3.jpg). Arriendo, en la hoja del grupo 4 |
| 4. Fijos: lo que se cobra solo y la protección | **Escogidos** (Carlos Mario, 2026-12-29): Streaming 4, el control con play; Suscripciones 3, la tarjeta que se repite; Seguros 1, la casa bajo la sombrilla; Medicina prepagada 8, la orquídea con cruz; Seguridad social 1, la planilla con cruz | [las ideas](grupo-4.jpg) |
| 5. Fijos: lo demás | **Escogidos** (Carlos Mario, 2026-12-29): Gimnasio 1, el levantador de pesas; Servicio doméstico 3, la escoba y el recogedor; Cuota de manejo 1, el datáfono; Transporte escolar 1, la señal de zona escolar; Impuestos 4, la tajada de la moneda (dibujada después; está en `dibujos.mjs`) | [las ideas](grupo-6.jpg), en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR) |
| 6. Fijos: el cierre | **Escogidos** (Carlos Mario, 2026-12-29): Parqueadero 1, el carro bajo la P; Ayuda a la familia 1, la mamá con corazón; Donaciones 2, la mano con corazón. Educación y Otros usan el del grupo 2 | en la misma hoja y página del grupo 5 |
| 7. Las partes de Más | **Escogidos** (Carlos Mario, 2026-12-29): Mis cuentas 2, la billetera; Movimientos 1, la libreta con flechas; Me deben 2, la moneda que vuelve; Calendario 1, el almanaque colgado; Análisis 1, la lupa con barras; Ajustes 2, el engranaje; Guardar una copia 1, el baúl. Guardar una copia va en verde esmeralda y Ajustes en piedra: antes salían los dos dorados de noche, y el dorado es solo del +. Colores del [ADR 395](../../DECISIONS/395-los-colores-no-se-confunden.md) | [las ideas](grupo-7.jpg), en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR) |
| 8. La barra, Gastos y Ahorro | Inicio, Gastos, Ahorro; Día a día, Fijos, Deudas, Límites; Fondo, Reservas, Metas, Guardado. **Por escoger:** se sugiere el 1 en todos. Los tres de la barra van en esmeralda solo para escogerlos: en la barra llevan su metal | [las ideas](grupo-8.jpg), en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR) |

**Cómo se sigue**

1. **Sus tres condiciones** (ADR 396 D6): relación con Colombia, figura distinta a las demás y, la más importante, que se vea muy bien en pequeño. Nada solo por ser llamativo.
2. Agregar el grupo en `dibujos.mjs`, varias ideas por ícono; en `ver` van solo las que pasan las tres condiciones, con la sugerida de primera, con el color de [iconos-propios](../iconos-propios.md).
3. `node docs/relevo/iconos-una-familia/armar.mjs <grupo> <carpeta>` arma la hoja: al lado de los escogidos, de día, de noche y a 24 px. El color de noche sale solo (ADR 396 D4); si dos vecinos quedan iguales, se les pone su viveza en `VIVA`.
4. También arma `<carpeta>/escoger.html` (la de hoy, ya armada: [`escoger-hoy.html`](escoger-hoy.html), se abre en el navegador): la página donde él escoge o pide más ideas, y copia su resumen al chat. Lo pidió así el 2026-12-29: varias ideas, y seguir hasta dar con la deseada. Se actualiza la misma página en cada grupo.
5. Anotar acá lo que escoja y lo que descarte. **Los números de las ideas no se cambian:** las nuevas se suman al final.
6. Con todos escogidos: lienzo, su aprobación por número, pruebas y app. Los nombres `p-*` no cambian.

**En el lienzo** (2026-12-29): los diecinueve escogidos, de Hogar a Seguridad social, están en "Otras ventanas, por publicar", como en diseño. Los pone el hilo que lleva el lienzo (cuenta de Carlos Mario): cada vez que se escoja otro, se le avisa y lo suma.
