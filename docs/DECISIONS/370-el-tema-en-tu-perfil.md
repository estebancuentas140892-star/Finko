# ADR 370: El tema claro y oscuro se escoge en "Tu perfil"

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia el [ADR 273](273-ubicarse-mas-y-buscar.md) D2 (el botón del tema en Más) y completa el [ADR 265](265-ajustes-solo-lo-que-sirve.md) D1.
- **Alcance:** el teléfono, en los tres niveles. El computador conserva su botón de la barra de arriba y el modo niño no cambia.

## Contexto

En el teléfono el tema solo se cambiaba con un botón arriba en Más, y buscar "tema oscuro" llevaba a Ajustes, donde ya no estaba. Se pidió tenerlo a mano, al lado de la inicial de Inicio.

## Decisión

- **D1. Vive en la hoja que abre la inicial,** arriba: "Cómo se ve Finko", con Claro, Oscuro y Como el celular. Cambia al tocarlo, sin cerrar la hoja.
- **D2. Un solo lugar en el teléfono.** Sale el botón de Más, y buscar "tema oscuro" abre la hoja.
- **D3. "Como el celular" sigue al sistema en vivo.** `fk_theme` guarda lo escogido (`light`, `dark` o `auto`), no lo que se ve.
- **D4. Quien ya usaba Finko queda como estaba,** y quien llega sigue empezando en oscuro. Cambiado por el [ADR 399](399-finko-abre-como-el-celular.md): sin escoger, como el celular.
- **D5. Tres teclas de plata que encajan;** la escogida queda apretada con la luz dorada de "estás aquí".

## Alternativas rechazadas

- **Un botón al lado de la inicial:** un toque menos, pero ocupa Inicio, que es para lo que hay que resolver, con algo que se cambia pocas veces. No da lugar para "Como el celular".
- **Dejarlo también en Más:** dos lugares para lo mismo.
