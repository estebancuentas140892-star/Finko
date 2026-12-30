# ADR 399: Finko abre como el celular

- **Fecha:** 2026-12-30
- **Estado:** Aceptado. Escogido entre tres opciones el 2026-12-30. Reemplaza el [ADR 392](392-como-te-llamas-con-paisaje.md) D6 y cambia el [370](370-el-tema-en-tu-perfil.md) D4.
- **Alcance:** el tema de quien nunca escogió uno, en el teléfono y el computador, y en los tres niveles.

## Contexto

Finko se veía oscuro en plena mañana. La hora se miraba una sola vez, al llegar, y quedaba guardada como si la persona la hubiera escogido. Quien ya usaba Finko y nunca tocó el tema seguía siempre en oscuro.

## Decisión

- **D1. Sin nada escogido, manda el aparato.** Si está en claro, Finko abre claro; si está en oscuro, oscuro. Cambia con él, también con Finko abierto.
- **D2. Solo se guarda lo que la persona escoge.** Al llegar no se escribe nada en `fk_theme`. En "Tu perfil" aparece apretada "Como el celular".
- **D3. Lo ya guardado no se toca.** Un "claro" u "oscuro" guardado sigue igual, salvo D4.
- **D4. En la primera vez, un "oscuro" guardado se quita.** Ahí no hay dónde escoger el tema: lo puso la hora. Vale para quien no ha dicho su nombre y para quien lo dijo hasta el 2026-12-31 y no ha dicho dónde está su dinero. Lo hace `infra/llegada.js`, antes de pintar. Se borra cuando lleguen [el sol y la luna](../relevo/sol-y-luna/README.md): desde ahí sí se escoge.

## Alternativas rechazadas

- **Claro de 6 a. m. a 6 p. m., todos los días:** la app saltaría de color a las 6 y le quitaría el oscuro a quien le molesta la luz. Ya estaba descartado en el 392.
- **Dejarlo como estaba:** quien llegó de noche se queda en oscuro sin haberlo escogido.

## Consecuencias

- Quien terminó la primera vez entre el 2026-12-29 y esta versión tiene guardado el tema de la hora. No se distingue de uno escogido, así que lo cambia en "Tu perfil".
- De noche, con el celular en claro, la primera vez se ve con el paisaje de día.
