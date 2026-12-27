# ADR 328 - Tino detrás del cuadro

**Estado:** Aceptada (2026-12-27, SW v1112). El usuario aprobó el montaje de Movimientos, Fondo y Metas.
**Fecha:** 2026-12-27
**Autores:** Linay (el pedido y la elección). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **cambia** el [215](215-orientacion-vacios-y-tino-en-el-telefono.md) D1 y D6 (Tino pequeño al lado del título). **Respeta** el [325](325-tino-con-luz-volumen-y-pelaje.md) y que a Tino lo dibuja el usuario.

---

## Contexto

En el teléfono Tino salía entero en espacios de 40 a 104 px y casi no se le veía la cara. El usuario pidió que se apreciara bien.

## Decisión

- **D1. Tino sale grande, asomado detrás del cuadro.** El cuadro le tapa las patas: se ven la cara y lo que tiene en las manos, y nunca parece cortado. Es la forma de "¿Dónde tienes tu dinero?" ([324](324-registrar-y-la-primera-vez-como-inicio.md)).
- **D2. Si lo importante está en el piso, va entero** y parado sobre el borde: el frasco y la siembra.
- **D3. El alto cede, la letra no.** Mide de 88 a 230 px según el alto del teléfono. A 320 px con la letra al 130 % Tino sale, y el botón queda a la vista.
- **D4. Dónde:** los vacíos de Movimientos, Fondo, Reservas, Metas, Inversión y Análisis. En Principiante, Análisis vacío mostraba dos Tinos; queda uno.
- **D5. Los espacios donde no cabe así esperan un dibujo hecho a su medida:** [`dibujos-de-tino.md`](../relevo/dibujos-de-tino.md).

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Recortar los dibujos: solo el rostro o medio cuerpo | El usuario lo vio demasiado recortado: se perdía qué hace Tino |
| Agrandarlo entero | Empuja el botón debajo de la barra |

## Consecuencias

- Una pieza, `.tino-detras`, con la ventana de cada pose. El siguiente elemento es el cuadro.
- El escritorio no cambia. Mis cuentas, Me deben, Calendario, los avisos y las ayudas siguen igual por ahora.

## Verificación

320 x 568, 320 x 640, 360 x 740, 393 x 800 y 430 x 932; letra al 100, 115 y 130 %; claro y oscuro; los tres niveles. El botón principal siempre queda sobre la barra (`orientacion.test.js`). Falta un iPhone real.
