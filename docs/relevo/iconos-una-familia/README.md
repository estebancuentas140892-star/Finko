# Los íconos nuevos, en toda la app

> **En qué va cada ícono de la familia nueva y cómo se sigue.** El porqué: [ADR 396](../../DECISIONS/396-una-sola-familia-de-iconos.md).
> Revisado: 2026-12-30.

| Grupo | Íconos | En qué va |
|---|---|---|
| Ya escogidos | Mercado, Restaurantes, Café, Antojos, Transporte, Moto, Carro, Salud | Carlos Mario, 2026-12-29 (PR 281) |
| Registrar | Recibí 5, Presté 18 (naranja), Retiré 7, Transferí 4, Gasté 6, Hablar 1, Leer documento 3, Mensaje 3, A mano 8 | Carlos Mario, 2026-12-29 ([dibujos](https://github.com/estebancuentas140892-star/Finko/blob/claude/registrar-me-llego/docs/relevo/factura-al-final/iconos/anotar-ideas.mjs), PR 281). Falta aprobar sus pantallas por número |
| 1. Casa y familia | **Escogidos** (Carlos Mario, 2026-12-29): Hogar 6, la sala con matera; Mascotas 7, la lora de perfil, con el pico, el ojo y las plumas más marcados para que se entienda en pequeño; Cuidado personal 4, la crema de dispensador; Familia, los tres bajo una sola ruana, el que ya escogió Astrid ([cómo se hace](https://github.com/estebancuentas140892-star/Finko/blob/claude/project-thread-qj7g1a/docs/relevo/iconos-familia/iconos.py), ADR 394 D7) | [las ideas](grupo-1.jpg) |
| 2. Estudio, gustos y otros | **Escogidos** (Carlos Mario, 2026-12-29): Educación 1, el morral del colegio; Entretenimiento 2, las crispetas; Ropa 2, la ruana (en pequeño no se confunde con la de Familia, que lleva tres cabezas); Tecnología 9, el computador con tinto; Otros 9, el sello de cuatro figuras | [las ideas](grupo-2.jpg) |
| 3. Fijos: la casa y las comunicaciones | **Escogidos** (Carlos Mario, 2026-12-29): Servicios públicos 3, el poste del barrio; Internet y TV 1, el televisor con señal; Celular 3, la tarjeta SIM; Administración 1, la portería con talanquera. **Por escoger:** Arriendo, que pidió ver más: del 7 al 12. El color sale del que ya tiene cada uno en la app (ADR 323 D3), más hondo de día | [las ideas](grupo-3.jpg). Las nuevas, en la hoja del grupo 4. Sugerida: casa en el calendario 12 |
| 4. Fijos: lo que se cobra solo y la protección | **Por escoger:** Streaming, Suscripciones, Seguros, Medicina prepagada, Seguridad social | [las ideas](grupo-4.jpg), en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR). Sugeridas: telenovela 3, tarjeta que se repite 3 y la 1 de las demás |
| 5. Fijos: lo demás | Impuestos, Gimnasio, Servicio doméstico, Cuota de manejo, Transporte escolar | por dibujar |
| 6. Fijos: el cierre | Parqueadero, Ayuda a la familia, Donaciones. Educación y Otros usan el del grupo 2 | por dibujar |
| 7 en adelante | Las partes de Más | por dibujar |

**Cómo se sigue**

1. **Buscar con qué se relaciona cada cosa en Colombia** y partir de ahí, si se entiende en pequeño (ADR 396 D5).
2. Agregar el grupo en `dibujos.mjs`, seis ideas por ícono, con el color de [iconos-propios](../iconos-propios.md).
3. `node docs/relevo/iconos-una-familia/armar.mjs <grupo> <carpeta>` arma la hoja: al lado de los escogidos, de día, de noche y a 24 px. El color de noche sale solo (ADR 396 D4); si dos vecinos quedan iguales, se les pone su viveza en `VIVA`.
4. También arma `<carpeta>/escoger.html`: la página donde él escoge o pide más ideas, y copia su resumen al chat. Lo pidió así el 2026-12-29: varias ideas, y seguir hasta dar con la deseada. Se actualiza la misma página en cada grupo.
5. Anotar acá lo que escoja y lo que descarte. **Los números de las ideas no se cambian:** las nuevas se suman al final.
6. Con todos escogidos: lienzo, su aprobación por número, pruebas y app. Los nombres `p-*` no cambian.

**En el lienzo** (2026-12-29): los trece escogidos, de Hogar a Celular, están en "Otras ventanas, por publicar", como en diseño. Los pone el hilo de Registrar (cuenta de Carlos Mario): cada vez que se escoja otro, se le avisa y lo suma.
