# ADR 320 - Los dibujos propios en Más

**Estado:** Aceptada y en la app (2026-12-26, SW v1095). El [322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) sustituye el D2. El usuario la escogió sobre una imagen de la app.
**Fecha:** 2026-12-26
**Autores:** Linay (los dibujos y la elección). Claude Opus 5.6 (implementación).
**Relación:** **cambia** del [273](273-ubicarse-mas-y-buscar.md) la figura de cada parte de Más. **Conserva** los grupos, los colores y lo que dice cada línea. Sigue la regla de los dibujos del [318](318-la-barra-con-los-iconos-llenos.md) D3.

---

## Contexto

El usuario dibujó seis íconos que son de Más: Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Configuración (Ajustes). Más todavía espera su diseño en Claude Design, pero la pantalla de hoy ya tenía un lugar para la figura de cada parte.

## Decisión

- **D1. Cada parte lleva su dibujo,** tal como llegó, a 52 px, y a 40 en Ajustes. Reemplaza las figuras que cambiaban con los datos: los renglones, los siete días y las barritas.
- **D2. En oscuro, plateados,** como la barra. **En claro, del metal del color de su parte,** como las categorías: las tarjetas son pálidas y la plata no se vería.
- **D3. "Guardar una copia" conserva su ícono de línea** hasta que tenga dibujo.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Esperar el diseño de Más | Los dibujos quedaban guardados. El pedido de Más para Claude Design parte de esta pantalla |
| Dibujo y figura con datos, los dos | Dos cosas compiten en una tarjeta pequeña |

## Consecuencias

- Se pierde ver de un vistazo qué día cae el próximo pago. Lo sigue diciendo la línea de Calendario desde Intermedio, y lo vencido conserva su aviso.
- Los dibujos viven en `assets/svg/iconos/propios/parte-*.svg`. `--fk-metal-plata` decide si van plateados.
- Los sellos de Inicio siguen en línea: faltan los dibujos de Fijos, Deudas, Límites, Reservas, Metas e Inversión, y mezclarlos se vería a medias.

## Verificación

- `tests/unit/menu-mas.test.js`: cada parte con su dibujo, con cuentas y sin cuentas.
- Mirada en 320 con la letra al 130 %, 393 y 430 px, en los tres niveles, en claro y oscuro.
- Falta verla en un iPhone.
