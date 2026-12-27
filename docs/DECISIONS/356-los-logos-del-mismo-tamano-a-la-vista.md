# ADR 356 - Los logos, del mismo tamaño a la vista

**Estado:** Aceptada (2026-12-27, SW v1143). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (vio desproporcionados Colpatria, Lulo Bank y Nu, y prefirió el + en "Otro"). Claude Opus 5.6 (medida e implementación).
**Relación:** **cambia** la medida del [311](311-los-logos-parejos-y-con-brillo.md) D1 y **ajusta** el [355](355-los-cuadros-de-los-bancos-parejos.md) D4.

---

## Contexto

El 311 igualó las cajas de los logos, pero no cuánto pintan. Uno macizo (Lulo Bank), uno ancho y grueso (Nu) y uno alto (Colpatria) se veían más grandes que uno de línea, como Davivienda.

## Decisión

- **D1. Cuenta lo que mide y lo que pinta.** La fórmula está en [`assets/svg/README.md`](../../assets/svg/README.md), sección 6, con topes más bajos: 15,5 de ancho y 11,8 de alto. Vale para las marcas de toda la app, no solo los bancos.
- **D2. Al final se mira.** Nu, Lulo Bank, Colpatria y ChatGPT se acomodaron a ojo al lado de los demás.
- **D3. Efectivo,** que es un ícono de Finko, mide lo mismo que los logos en su cuadro.
- **D4. "Otro" lleva siempre el +,** nunca el lápiz.

## Alternativas descartadas

- **Achicar solo los tres:** los demás macizos y altos (Netflix, YouTube, Microsoft) seguirían grandes en Fijos y Movimientos.

## Verificación

Los 48 logos juntos en cuadros de 52 px, y las dos ventanas de lugares en 320, 360 y 393 px, claro y oscuro, con letra al 130 %. Falta un celular real.
