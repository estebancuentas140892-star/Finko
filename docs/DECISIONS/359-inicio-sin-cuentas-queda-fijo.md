# ADR 359 - Inicio sin cuentas queda fijo y completo

**Estado:** Aceptada (2026-12-27, SW v1147). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (lo vio en su celular: se deslizaba, cambiaba de tamaño al actualizar y la barra tapaba los bancos). Claude Opus 5.6 (causa e implementación).
**Relación:** completa el [346](346-la-pantalla-del-nombre-queda-fija.md) y cambia la medida de Tino en Inicio del [324](324-registrar-y-la-primera-vez-como-inicio.md).

---

## Contexto

Quien toca "Lo hago después" llega a Inicio sin cuentas. Ahí Tino medía `100dvh - 572px`: una resta escrita a mano que ya no correspondía a lo que ocupan los demás, y un `dvh` que en la app instalada no siempre da lo mismo al recargar. Además, la página guardaba al final el espacio de una lista larga, y por eso se deslizaba y dejaba una franja oscura.

## Decisión

- **D1. La pantalla se fija** entre el borde de arriba y la barra de abajo. No hay una medida escrita: los bancos ocupan lo suyo y Tino, lo que sobra.
- **D2. El cuadro de los bancos llega hasta la barra** y pasa por detrás de sus esquinas.
- **D3. Se desliza por dentro solo si no cabe:** letra muy grande o un celular muy bajito.
- **D4. "Anota tu primer gasto",** la pantalla que sigue, va igual: tenía la misma medida.
- **D5. Al tocar un banco desde Inicio, la ventana aparece sin subir.** El campo se buscaba con la ventana en camino y el valor quedaba escondido arriba, con el teclado abierto.

## Alternativas descartadas

- **Corregir el 572:** se vuelve a dañar con el siguiente cambio de letra, de barra o de cuadros.

## Verificación

320 x 568, 360 x 640, 375 x 667, 393 x 725 y 787, y 430 x 932; claro y oscuro; letra al 100, 115 y 130 %; con y sin zona segura arriba y abajo; varias recargas seguidas: mide siempre lo mismo. "Anota tu primer gasto" cabe en 393 x 787; en 360 x 640 y menos se desliza por dentro. Falta un celular real.
