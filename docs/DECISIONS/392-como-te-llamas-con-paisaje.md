# ADR 392: "¿Cómo te llamas?" con paisaje, y Finko abre de día o de noche

- **Fecha:** 2026-12-29
- **Estado:** Aceptado. Astrid lo aprobó en el lienzo, en claro y en oscuro, el 2026-12-29. SW v1184. La mano de Tino (D12), aprobada con el cuadro 2 y en la app desde la SW v1186.
- **Alcance:** la primera pantalla de la persona adulta, en el teléfono, y el tema de quien llega por primera vez. Cambia el [388](388-tino-saluda-de-cerca.md) y el [348](348-tino-saluda-sin-cuadro.md) D5; completa el [370](370-el-tema-en-tu-perfil.md).

## Contexto

En el tema claro, el verde noche de arriba hacía ver todo como el oscuro. Mientras se escribía, el conjunto quedaba lejos del teclado y Tino se presentaba sin estar. La casilla de aceptar, sola, no se parecía a las demás piezas, y tres botones legales pesaban tanto como Continuar.

## Decisión

- **D1. Un paisaje detrás,** de las montañas de Colombia: de día en claro, de noche en oscuro. Los dibujó Astrid (prompts 41 y 42), con las mismas formas. Van en webp y no en SVG, que perdía el detalle de las palmas.
- **D2. Mientras se escribe,** solo el paisaje, el saludo, el nombre y Continuar, junto al teclado. Tino no sale; el logo sigue en su esquina. El paisaje termina en curva, con su brillo dorado (D9): así se ve igual que arriba al llegar.
- **D3. "Soy Tino" solo si él se ve.** Si no, "Finko te ayuda con tu dinero".
- **D7. El saludo, con la letra sin apretar** y aire entre sus dos renglones, en toda la primera vez.
- **D4. La marca de aceptar es la punta de la pieza,** como la caneca y Volver.
- **D5. "Leer" en vez de tres botones.** Abre "Lo que aceptas", con los tres documentos. Al cerrar uno se vuelve a esa hoja. La pantalla del niño conserva sus tres botones hasta su turno.
- **D6 (reemplazado por el [ADR 399](399-finko-abre-como-el-celular.md): sin escoger, como el celular). El tema de llegada lo da la hora del celular:** claro de 6 a. m. a 6 p. m., y oscuro el resto o si el celular ya está en oscuro. Se decide una sola vez, al abrir, y queda guardado. Después manda lo que la persona escoja en "Tu perfil". A quien ya usa Finko no le cambia nada.
- **D8. El texto de aceptar va centrado** entre su casilla y "Leer", a la misma distancia de las dos.
- **D9. El paisaje y lo que se toca flotan,** cada uno con sus puntas curvas: un brillo dorado difuminado en el borde y sombra, sin línea. Entre los dos queda un espacio más oscuro, para que se note la separación en claro y en oscuro. El nombre lleva sombra por los cuatro lados y su fondo es verde claro, no blanco: si no, su borde de arriba se perdía. La mano de Tino pasa por delante. Mientras se escribe queda solo la curva de arriba, junto al teclado. Las demás ventanas no cambian. Reemplaza el marco que reunía las casillas en oscuro.
- **D10. Al aceptar solo cambia la casilla:** se pone verde y el renglón conserva su color suave. Sin aceptar, la casilla se llena del mismo ámbar del nombre vacío, sin línea dorada. También en la pantalla de los niños. Astrid lo pidió al revisar el lienzo.
- **D11. Sin líneas que delineen:** la casilla y la X van hundidas, con sombra por dentro, y el hueco es más oscuro que la separación de D9 para que el renglón no parezca cortado, y la ventana de los documentos se separa con sombra y un brillo suave. También en "Entra con tu familia", que es la misma ventana. Astrid escogió "Todo hundido". Registrar la sigue en el PR 281, con la misma pieza (`--fk-esquina-honda`).
- **D12. Si falta aceptar, se dice dónde tocar:** "Toca aquí para aceptar los términos" y la mano de Tino, dibujada por Astrid (`assets/tino/tino-mano.webp`), que aprieta dos veces, como un botón muy duro: baja, la casilla se hunde, tiembla y suelta. Después queda quieta, completa y con aire; con menos movimiento, no se mueve. Sale desde el primer toque, también si el teclado estaba abierto: antes ese toque no decía nada. Al marcarla vuelve el texto completo. La línea del foco no sale al usar los dedos; con un teclado físico, sí. La de los niños, igual.
- **D13. De noche, cada espacio lleva su color.** El oscuro era el mismo diseño del claro, con casillas plateadas de día. Ahora el cielo y el nombre van en azul, las lomas en verde, lo demás en gris piedra, y solo "Continuar" y el chulo en verde, más vivo. Lo que falta, en ámbar. Las casillas no llevan luz dorada; en los dos bordes de D9 queda a la mitad. "Lo que aceptas" cambia igual. Los colores son `--fk-noche-*`. El claro, el computador y las demás pantallas no cambian: cada una tendrá los suyos en su turno. La casilla sin aceptar va en arena apagada: el ámbar fuerte era para la mano plateada, y con la café se veía muy amarillo (Astrid, 2026-12-29).
- **D14. De día, las ventanas que suben también son claras** (Astrid, 2026-12-29; "Lo que aceptas", en la app desde la SW v1187; "Entra con tu familia", desde la v1190): llevan el fondo claro de "¿Cómo te llamas?", el título en verde y la X del verde de Volver, con las placas flotando. Antes iban en verde oscuro. De noche no cambian.
- **D15. Al abrir por primera vez, Inicio no se asoma** (Astrid, 2026-12-30: "se ve el menú de inicio e inmediatamente salta a la primera pantalla donde saluda Tino"). Inicio está escrito en `index.html` y el navegador lo pintaba antes de que la app arrancara. `infra/llegada.js` corre antes de pintar: a quien llega, o cerró a mitad de camino, le muestra el color del cielo hasta que sale el saludo. **Quien ya usa Finko entra directo a Inicio,** como siempre.

## Alternativas rechazadas

- **Dos líneas doradas de 1 px,** muy suaves: Astrid las aprobó y, al verlas junto a la ventana de los documentos, prefirió que todo parezca flotar.
- **La casilla en relieve, como "Leer", con un hueco adentro,** con la X hundida o también en relieve: Astrid prefirió todo hundido.
- **Una sola línea con las puntas hacia abajo, o la misma más abajo:** Astrid quería las dos.
- **La segunda línea alrededor de las casillas:** queda muy pegada al nombre.

- **El oscuro todo verde, todo azul, todo gris o con las salidas en café;** solo el nombre en claro; y el brillo dorado debajo de cada casilla, que se notaba demasiado. Astrid escogió la mezcla ([las muestras](../relevo/como-te-llamas/noche.md)).
- **La mano plana, dorada o verde esmeralda:** la plana no combinaba, y de las tres con volumen Astrid prefirió la plateada.
- **Arriba en plata:** mejoró, pero no convenció a Astrid.
- **Tino asomado mientras se escribe:** Astrid prefirió el paisaje solo.
- **Cambiar el tema todos los días según la hora:** a las 6 de la tarde parecería un error, y hay quien usa el oscuro porque la luz le molesta.
- **Continuar y el nombre con la forma de la F del logo,** y **Continuar curvo arriba:** Astrid escogió la curva en el paisaje.

## Consecuencias

- Hasta hoy, sin nada guardado, Finko abría siempre oscuro. Ahora, de día, quien llega ve la versión clara en toda la app.
- Las pruebas del navegador corren con el celular en oscuro (`playwright.config.js`), para no depender de la hora. Lo de la hora se prueba con su reloj.
