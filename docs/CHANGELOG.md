# Changelog - Finko Claude

> Revisado: 2026-12-31.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(aspecto): OSC.1, el tema oscuro "Azul y piedra" · 2026-12-31

SW v1195. [ADR 405](DECISIONS/405-el-tema-oscuro-azul-y-piedra.md). Ficha: [aspecto-telefono](contexto/aspecto-telefono.md).

- `styles/oscuro.css` va después de `claro.css`: solo cambia valores, sin piezas nuevas. El computador y el niño no lo cargan en sus reglas.
- Se aclararon los colores que sobre piedra quedaban en menos de 4,5 a 1.
- La separación, la letra y el celular acostado de la primera vez quedan en el lienzo: entran con sus PR.

### feat(analisis): el tope de ingresos para declarar renta, por año · 2026-12-30

SW v1194. [ADR 404](DECISIONS/404-el-tope-de-renta-desde-2027.md). Ley 2646 de 2026, artículo 54.

- 1.040 UVT desde el año 2027; lo de 2026 sigue en 1.400. Los otros topes no cambian.
- La ley no dice el año: sale del artículo 338 de la Constitución.

### fix(mis-cuentas): entre cuentas propias no hay 4x1000 · 2026-12-30

SW v1193. [ADR 403](DECISIONS/403-entre-cuentas-propias-no-hay-4x1000.md). Ley 2646 de 2026, artículo 137, leída firmada.

- Rige por la fecha del traslado: desde el 1 de enero de 2027. Uno anterior conserva lo que se le descontó.
- Retirar, pagar y enviar a otra persona siguen igual. La cuenta exenta sigue siendo una.

### fix(calendario): el total cuenta lo atrasado de otros meses · 2026-12-30

SW v1192. [ADR 402](DECISIONS/402-el-calendario-cuenta-lo-atrasado.md).

- "Te falta en..." y "Sale" suman lo que quedó sin pagar de antes, solo en el mes en curso. Otro mes dice lo suyo.
- Un mes sin fechas ya no dice "despejado" si hay algo atrasado.

### docs(metodo): Claude Code dibuja en el lienzo · 2026-12-30

Regla de Esteban, para las cuatro cuentas. [METODO](METODO.md), sección 4. Reemplaza la del 2026-12-24.

- Claude Design queda para cuando el usuario lo pida. Los diez pedidos ya no se pegan: dicen qué debe llevar cada ventana.

### docs(metodo): lo importante queda como regla, y en `main` ese día · 2026-12-30

Regla de Esteban, para las cuatro cuentas. [METODO](METODO.md), sección 6.

- Varias reglas de Astrid y Carlos Mario solo estaban en la rama de un diseño: pasan a [DISENO](DISENO.md) los íconos sueltos, deshacer en azul, claro y oscuro siempre, nada dudoso ya puesto, sin ayudas que sobran y cada apartado con lo suyo.
- `pnpm run relevo` dice qué reglas cambió una rama y `main` no tiene.
- Dos frases viejas de METODO pedían "aprobar" preguntando: se escoge con tarjeta, se aprueba sin que se le pida.

### docs(metodo): dos cuentas en el mismo diseño, se avisa · 2026-12-30

Regla de Astrid, para las cuatro cuentas. [METODO](METODO.md), sección 8.

- En el mismo apartado se puede trabajar a la vez. Si dos cuentas llevan el mismo diseño, se para y se le avisa al usuario.
- El bloque del relevo dice qué diseño lleva, exacto. En el lienzo, cada cuenta cambia solo el suyo.

### fix(tema): el oscuro que dejó la hora, en la primera vez · 2026-12-30

SW v1191. [ADR 399](DECISIONS/399-finko-abre-como-el-celular.md) D4.

- Quien no ha terminado la primera vez no ha podido escoger tema: el "oscuro" que tenga guardado lo puso la hora, y se quita antes de pintar.

### feat(primera-impresion): "Entrar con tu familia" con el estilo del paisaje · 2026-12-30

SW v1190. [ADR 394](DECISIONS/394-la-primera-vez-con-paisaje.md) D6, D7, D8, D11, D20 y D24. Aprobada por Astrid en claro y oscuro.

- Los tres pasos para encontrar el código llevan su dibujo. Las casillas van hundidas y la que sigue cambia de color.
- En claro, las teclas van sobre el verde de los botones, con su luz.
- Las teclas de esa ventana llevan `data-kp-flotante="codigo"`: "Dime cuánto hay" conserva las suyas hasta que se apruebe.

### fix(primera-impresion): Inicio ya no se asoma al abrir por primera vez · 2026-12-30

SW v1190. [ADR 392](DECISIONS/392-como-te-llamas-con-paisaje.md) D15. Lo encontró Astrid.

- `infra/llegada.js` corre antes de pintar. Solo cubre a quien llega; quien ya usa Finko entra directo.
- Se quitaron estilos que ya nadie usaba (resultados de calculadoras, actividad reciente y la hoja de meses).

### style(primera-impresion): el triángulo de los avisos, del tamaño de la letra · 2026-12-30

SW v1190. [ADR 394](DECISIONS/394-la-primera-vez-con-paisaje.md) D8. Astrid lo vio en el lienzo y pidió publicarlo.

- En "Decir tu nombre", "Es para un niño" y "Dime cuánto hay" el triángulo baja de 25 a 18 px: antes era más alto que su letra.

### docs(diseno): cómo se distribuye el texto · 2026-12-30

[ADR 400](DECISIONS/400-como-se-distribuye-el-texto.md). El aviso centrado, escogido por Astrid. Solo la regla: la app cambia con el PR 302, y cada ventana en su turno.

### fix(tema): Finko abre como el celular · 2026-12-30

SW v1189. [ADR 399](DECISIONS/399-finko-abre-como-el-celular.md). Escogido por Carlos Mario.

- Quien nunca escogió tema ve el de su aparato y cambia con él. Antes la hora se miraba una sola vez y quedaba guardada.
- Lo guardado no se toca: quien llegó el 29 o el 30 puede tener el de esa hora, y lo cambia en "Tu perfil".

### feat(iconos): una sola familia de íconos en toda la app · 2026-12-30

SW v1188. [ADR 396](DECISIONS/396-una-sola-familia-de-iconos.md), ficha [categorias](contexto/categorias.md). Aprobada por Carlos Mario, viendo los 62 juntos y después en la app.

- Cambian las categorías, Más, el buscador y tres de la barra. Los de Registrar llegan con el PR 281; los avisos de Inicio, en su turno.
- Cada archivo es una sola figura sin color. El color se cambia en `COLORES`, de `scripts/metal-iconos.js`, que escribe su metal de día y de noche. La página bajó 180 KB.
- Los fondos suaves de las secciones (`--fk-parte-*`) se aclaran de día y se oscurecen de noche: varios íconos se perdían en su botón. Una prueba pide 3 a 1.
- El [manual de marca](marca/README.md) queda en `main`, para las cuatro cuentas.

### feat(primera-impresion): "Decir tu nombre", completa · 2026-12-30

SW v1187. [ADR 394](DECISIONS/394-la-primera-vez-con-paisaje.md) D21 a D23 y [392](DECISIONS/392-como-te-llamas-con-paisaje.md) D14. Aprobada por Astrid en el lienzo, en claro y oscuro.

- Con el celular acostado, los tres documentos quedan a la vista, todo va centrado y el paisaje termina redondo arriba y abajo.
- La X de los documentos es la esquina de su ventana, hundida y sin línea. También al abrirlos desde Ajustes.
- "Lo que aceptas" va en claro de día, con el título verde; de noche, dorado.
- En la pantalla de los niños, "Continuar" lleva el mismo verde oscuro.
- Las otras cinco funciones de la primera vez no cambian: esperan su visto.

### feat(primera-impresion): si se equivoca con el nombre · 2026-12-30

SW v1186. [ADR 394](DECISIONS/394-la-primera-vez-con-paisaje.md) D8 y D10, y [392](DECISIONS/392-como-te-llamas-con-paisaje.md) D12. Astrid pidió publicar solo esta parte.

- Lo que falta en el nombre lleva el triángulo naranja con sombrero vueltiao, y la mano de Tino aprieta la casilla dos veces.
- "Continuar" va en el verde oscuro y con letra más gruesa. En oscuro, la casilla sin aceptar, en arena.
- Lo demás de la primera vez queda igual: el resto del ADR 394 espera su visto.
- La pantalla de los niños comparte la mano y el triángulo.
- Para no pesar más, se fue el estilo viejo de Límites y del menú Más, que nadie usaba.

### chore(derechos): aviso de derechos · 2026-12-29

SW v1185. `LICENSE`, README y lo publicado.

### feat(primera-impresion): "¿Cómo te llamas?" con paisaje de día y de noche · 2026-12-29

SW v1184. [ADR 392](DECISIONS/392-como-te-llamas-con-paisaje.md). Ficha: [`aspecto-telefono`](contexto/aspecto-telefono.md).

- Los paisajes son de Astrid, en webp: `publicar.js` los deja como archivos aparte y el SW los guarda para usarlos sin red.
- Quien llega de día ve Finko claro, y de noche, oscuro. Se decide una vez y queda guardado; a quien ya usa la app no le cambia.
- Mientras se escribe, el paisaje abarca hasta "Continuar", el logo sigue en su esquina y Tino no sale: ahí habla Finko.
- De noche, cada espacio lleva su color (D13): el nombre en azul, lo demás en gris piedra y verde solo "Continuar".
- Sin aceptar, una mano señala dónde tocar (D12). Es plateada mientras llega la de Tino.
- Los tres documentos legales pasan a "Leer". Las pruebas del navegador corren en oscuro para no depender de la hora.

### docs: nada queda desactualizado ni sobrando · 2026-12-29

Pedido de Astrid, para las cuatro cuentas. [METODO](METODO.md), sección 3.

- `pnpm run al-dia`: qué documentos nombran algo que cambió y se quedaron atrás, enlaces rotos y techos pasados. Entra en la compuerta 7, y una prueba vigila los enlaces.
- 1.396 enlaces rotos corregidos en el historial y las decisiones.
- README, SECURITY, `supabase/`, la ficha de la nube, HANDOFF y CLAUDE dicen lo que hoy hace la cuenta.
- Fuera: dos paquetes de Python y un `package-lock.json` que entraron por error, dos tableros sin tarjetas y dos documentos que ya no guiaban nada.

### docs(metodo): el orden de todo diseño, para las cuatro cuentas · 2026-12-29

Pedido de Astrid. [METODO](METODO.md), sección 3.

- Diseño aprobado en el chat, lienzo actualizado, el usuario lo revisa ahí, lo aprueba por número, pruebas y publicar. Un "me encanta" en el chat no reemplaza su visto en el lienzo.
- Se quitó lo que decía montar en la app de una vez lo aprobado en el chat.

### feat(primera-impresion): "Entra con tu familia", con 8 números · 2026-12-29

SW v1183. [ADR 390](DECISIONS/390-tino-escribe-y-el-codigo-con-numeros.md) D4 a D8. Ficha: [`nube`](contexto/nube.md).

- El código se escribe con las teclas de Finko (modo `codigo`), con "Pegar", y tiene límite de intentos en la base.
- Los estilos de la hoja van en `saludo.css`, que se carga de último: antes los pisaban los temas.
- "Dime cuánto hay": Tino con las cejas nuevas de Astrid, atento y sin preocupación. Su libreta vuelve a pasar completa sobre la línea dorada: al unir dos ramas se había perdido ese estilo.
- En el teléfono, el primer Escape baja las teclas y el segundo cierra la hoja, como en los valores.

### fix(nube): BUG-070, traer los datos podía borrarlos de la nube · 2026-12-29

SW v1182. Ficha: [`nube`](contexto/nube.md).

- Entre guardar lo que llega y recargar pasan 0,6 s con lo de antes en memoria. Una sincronización ahí (volver a la app, recuperar la red o tocar "Sincronizar ahora") subía como borrado todo lo recién traído.
- Ahora nada sincroniza mientras falta recargar: al traer los datos, al vincular el teléfono de un niño y al completar datos de una versión vieja.
- Era la causa de la prueba intermitente de los dos dispositivos.

### feat(primera-impresion): Tino anota concentrado en "Dime cuánto hay" · 2026-12-29

SW v1182. [ADR 390](DECISIONS/390-tino-escribe-y-el-codigo-con-numeros.md) D1 a D3.

- El dibujo es de Astrid y va en dos capas: la libreta pasa por delante de la línea dorada.
- Con la calculadora, el verde baja hasta las teclas y Tino le deja su lugar al saludo; si el saludo no cabe completo, no sale.
- La sombra de la calculadora se quita con un hermano (`~`) y no con `:has()` en `html`, que recalculaba la página entera (`estilos-rapidos.test.js`).
- Escrita y sin aplicar: la base del código de familia con 8 números y límite de intentos (`supabase/005`).

### style(avisos): el aviso, del color del lugar del que habla · 2026-12-29

Pedido de Astrid. [ADR 391](DECISIONS/391-el-aviso-del-color-del-lugar.md).

- Quitar, guardar, archivar o reactivar una cuenta lo dice con su logo y su color; lo demás, en verde.
- `mostrarToast({ lugar })` recibe la cuenta. "Otro lugar" sin dibujo no tiene logo y va con su chulo.
- La X, ahora más grande, tapaba la de cerrar al empezar a anotar: el aviso espera debajo de la barra.

### feat(primer-uso): la primera vez, para todos · 2026-12-29

Pedido de Carlos Mario. SW v1180, [ADR 385](DECISIONS/385-la-primera-vez-para-todos.md).

- Celular acostado, letra al doble, alto contraste, dos ventanas abiertas y "Quitar" que se deshace.
- El código de la familia va en ocho cuadros; la lista de lugares baja con Tino arriba; "¿Dónde más?" cierra parejo.
- Los avisos son piezas de la ventana: el grande, con sello ámbar; los cortos, centrados. Los lugares acostados van bajitos.
- La línea dorada sube en las esquinas de todas las pantallas.
- Tino se presenta: "¡Hola! Soy Tino", una sola frase y el logo en la esquina.
- Casillas en plata y sin línea dorada, respuestas del mismo ancho y los seis cuadros encajados con "Lo hago después".
- "Hablar", en el +, se lee: iba oscuro sobre oscuro.
- Las secciones ya no llevan flecha de volver: `ui/volver.js` solo conserva dónde iba la pantalla y el regreso a los 30 minutos.
- `scripts/lienzo.mjs` sube los cuadros que quedan cuando uno sale del lienzo.

### style(registrar): MANO.11, volver y cerrar con la forma de la caneca · 2026-12-29

SW v1179. [ADR 381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D21.

- En la factura, la curva dorada de la X quedaba suelta: ahora baja de la línea de arriba. Con barra, se une a la de la barra.
- Arriba, la esquina empieza en el color de la franja de la hora: sin eso se veía el corte (`portadas.test.js`).
- La medida vive en `--fk-esquina-*`, para que la caneca del PR 253 sea la misma pieza.

### feat(registrar): MANO.10, Gasté completo: tres preguntas y la factura con su sello · 2026-12-29

SW v1178. [ADR 381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D1 a D7, D9, D17 y D20. Ficha: [`mano`](contexto/mano.md).

- Cuánto, en qué y con qué, una a la vez. La factura sale al aprobar y es la misma que se abre desde Día a día y Movimientos.
- "Deshacer" en la factura devuelve lo que se había llenado.
- El sello se pinta de una sola tinta con un filtro: el isotipo trae sus propios colores.
- La factura va en `index.html` después de `#modal-dia`, para abrirse encima de sus hojas.
- El documento de un gasto escaneado se abre desde su factura.

### feat(primer-uso): TIN.24, Tino saluda de cerca y todo encaja debajo · 2026-12-29

SW v1177. [ADR 388](DECISIONS/388-tino-saluda-de-cerca.md). Ficha: [`aspecto-telefono`](contexto/aspecto-telefono.md).

- `styles/saludo.css` va en la capa `aspecto`: en `primer-uso.css` le ganaban `botones-y-ventanas.css` y `claro.css`.
- La clase `pu--saludo` es solo del adulto: la pantalla del niño usa el mismo código y no cambió.
- `capas.py` ya sirve para dibujos nuevos: cada uno anota dónde termina el cuerpo y dónde empieza la mano.

### feat(teclado): TEC.1, el teclado de los valores hace cuentas · 2026-12-29

Pedido de Carlos Mario. SW v1176. [ADR 387](DECISIONS/387-el-teclado-hace-cuentas.md).

- Las cuentas viven en `modules/ui/calculadora.js`, sin DOM. El campo recibe el resultado mientras se escribe, y se vacía si la cuenta no da.
- Sale el código de los valores en palabras. El teclado del teléfono pasa a un interruptor en Ajustes.
- Las opciones para lector de pantalla salen encima de las teclas al llegar con Tab: si las empujaban, el toque siguiente se perdía.
- Aportar a una meta va más junto: con la fila nueva del teclado, el botón de abajo quedaba cortado en un celular mediano.
- Sin centavos, escribir "1,500" es mil quinientos: así lo pegan muchas personas.

### feat(registrar): MANO.9, el + empieza por qué y cómo, con Tino · 2026-12-29

SW v1175. [ADR 381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D13 a D16 y D18 a D22. Ficha: [`mano`](contexto/mano.md).

- Una cosa por pantalla: "¿Qué quieres anotar?", "Cuéntame tu gasto" y el formulario de antes, que cambia en la parte que sigue. En Día a día se salta la primera.
- El tipo ya no se cambia con fichas dentro del formulario: se vuelve, y lo escrito se conserva.
- Tino va en dos imágenes, para que la mano pase por delante de la línea dorada y el cuerpo, por detrás.
- La franja de la hora no seguía el color al pasar de un paso a otro: solo se pedía al abrir una ventana.
- Regla del usuario, en [`METODO`](METODO.md) sección 3: lo aprobado se monta en la app de una vez, por partes.

### feat(primer-uso): TIN.23, Tino grande o no sale en los celulares pequeños · 2026-12-28

SW v1174. [ADR 386](DECISIONS/386-tino-grande-o-no-sale-en-los-pequenos.md).

- El saludo comparte renglón con el logo o la flecha, y la frase queda solo para el lector de pantalla.
- La flecha se acomoda en `botones-y-ventanas.css`: esa hoja va en una capa que le gana a `primer-uso.css`.
- Inicio sin cuentas usa las mismas piezas y no cambió: espera su turno.

### feat(primer-uso): TIN.22, el total es el primer renglón · 2026-12-28

SW v1173. [ADR 383](DECISIONS/383-el-total-es-el-primer-renglon.md).

- `_htmlTotal()` va antes de los lugares; "Otro lugar" pasa al pie, encima de "Ver mi dinero".
- Un solo lugar lleva el color de su banco; con dos o más, renglones claros con el ícono de Mis cuentas. Los que faltan miden igual y "Ver mi dinero" cierra el conjunto.

### docs(repo): primero se aprueba el diseño, después se prueba y se publica · 2026-12-28

- Regla del usuario, en [`METODO`](METODO.md) sección 3: las pruebas completas corren una vez, sobre el diseño aprobado, y se publica sin preguntar otra vez.

### docs(repo): ORD.5, lo aprobado en cada chat lo ven las cuatro cuentas · 2026-12-28

Pedido del usuario. Sin cambios en la app. Regla en [METODO](METODO.md), sección 6.

- [`APROBADO.md`](APROBADO.md) reemplaza la sección 5 de OBJETIVO y lo que RELEVO guardaba por ventana en la 4. Se carga solo.
- `pnpm run relevo` muestra lo aprobado que todavía está en la rama de un PR.
- Fijos tenía su dibujo aprobado solo en la rama del PR 136, y dos casos de Inicio, solo en un commit: ya tienen imagen en `docs/aprobado/`.

### feat(perfil): el nivel se escoge en "Tu perfil" · 2026-12-28

Pedido de Carlos Mario. SW v1172, [ADR 384](DECISIONS/384-el-nivel-en-tu-perfil.md). Ficha: [`niveles`](contexto/niveles.md).

- En el teléfono sale de Ajustes: vive solo en la ventana que abre la inicial de Inicio, y Buscar "nivel" la abre.
- La línea que explica el nivel ocupa siempre dos renglones: así las teclas no se mueven al cambiar.
- "Finko completo" lo decían Intermedio y Avanzado. Ahora solo Avanzado dice que lo trae todo.
- La ventana se desliza si no cabe: en celulares bajitos no se alcanzaba el renglón de Ajustes.

### perf(tema): PERF.23, claro y oscuro sin espera · 2026-12-28

Pedido de Carlos Mario, después de probar en su Redmi. SW v1171, [ADR 379](DECISIONS/379-la-app-rapida-en-cualquier-celular.md) D6.

- Cambiar de tema calcula la página una vez, no tres: la espera baja a la mitad en la simulación.
- Se ve igual, con el mismo fundido.

### perf(app): PERF.22, la app rápida en cualquier celular, con un tope · 2026-12-28

Pedido de Carlos Mario. Sin cambios en funciones ni diseño. SW v1170, [ADR 379](DECISIONS/379-la-app-rapida-en-cualquier-celular.md); cifras en [`BASELINE.md`](../scripts/perf/BASELINE.md).

- Abrir bloquea una tercera parte menos en la simulación. Los toques responden igual o un poco antes.
- Las ventanas sin abrir y los dibujos que no se usan ya no se preparan, y una cuenta de dinero se hace una vez por pintada.
- Se nota una sola cosa: el nombre en la barra de abajo cambia de color de una vez.
- `tests/unit/rendimiento.test.js` falla si un cambio vuelve pesado lo que se publica.

### fix(tesoreria): BUG-063, Distribuir paga cada fijo desde su cuenta · 2026-12-28

[ADR 380](DECISIONS/380-distribuir-paga-desde-la-cuenta-de-cada-pago.md), cambia R2 del 018. Ficha: [`mis-cuentas`](contexto/mis-cuentas.md).

- Lo que sale de su propia cuenta no gasta el ingreso: "Asignado", el ahorro sugerido y lo que falta se calculan sin ese pago.
- El dinero de otra cuenta que ya va para un pago suyo no se ofrece para completar lo que falta.
- La cuenta del ingreso se pregunta antes de leer el plan, porque de ella depende de dónde sale cada pago.

### docs(repo): primero se aprueba el diseño, después se prueba y se publica · 2026-12-28

- Regla del usuario, en [`METODO`](METODO.md) sección 3: las pruebas completas corren una vez, sobre el diseño aprobado, y se publica sin preguntar otra vez.

### docs(repo): ORD.5, lo aprobado en cada chat lo ven las cuatro cuentas · 2026-12-28

Pedido del usuario. Sin cambios en la app. Regla en [METODO](METODO.md), sección 6.

- [`APROBADO.md`](APROBADO.md) reemplaza la sección 5 de OBJETIVO y lo que RELEVO guardaba por ventana en la 4. Se carga solo.
- `pnpm run relevo` muestra lo aprobado que todavía está en la rama de un PR.
- Fijos tenía su dibujo aprobado solo en la rama del PR 136, y dos casos de Inicio, solo en un commit: ya tienen imagen en `docs/aprobado/`.

### feat(primer-uso): TIN.21, la primera vez a prueba de todo · 2026-12-28

SW v1168. [ADR 382](DECISIONS/382-la-primera-vez-a-prueba-de-todo.md). Trae los arreglos del ADR 378.

- `infra/nombre-persona.js`: un número o un correo no pasan por nombre, y "maria" queda "Maria".
- `desdeMiles()` entiende "50 mil" y "2 millones 300 mil" en todo campo de dinero.
- `dudaEnLugar()`: con menos de $1.000 o desde $1.000 millones pregunta y sigue con lo que se iba a hacer.
- Error de antes, corregido: el teclado de Finko no dejaba escribir 0 donde se pedía.

### chore(E.2): el salario y el auxilio de 2027, con su decreto · 2026-12-28

SW v1167. Tarjeta E.2-2027, sigue abierta por la UVT y el IPC.

- Ninguna cifra cambia: `fuentes` pasa del acuerdo a los decretos 1985 y 1986 del 23-12-2026, cotejados con el texto firmado.
- `valores-del-anio.test.js` prueba el paso de diciembre a enero en los tres niveles; cuando entre el IPC de 2026, comprueba el tope del arriendo sin tocarla.

### docs(diseno): ORD.4, el lienzo igual a la app · 2026-12-28

Pedido del usuario. Sin cambios en la app. Pasos en [`lienzo-al-dia.md`](relevo/lienzo-al-dia.md).

- "Finko · Rediseño" empezó de nuevo: quedó solo Primera impresión, con 54 pantallas de la app real (errores, casos extremos y tamaños), "Tócalo" y diez sugerencias con hoy y el cambio.
- `pnpm run lienzo <carpeta> <ventana>` arma la página. El recorrido de cada ventana vive en `scripts/lienzo/`.
- `pnpm capturas` las saca de a tres a la vez.

### fix(pagos): el pago que no se guardó · 2026-12-28

SW v1166. [ADR 377](DECISIONS/377-el-pago-que-no-se-guardo.md), ficha [por-resolver](contexto/por-resolver.md). Primer caso de ASP.3.

- Con el celular lleno, Finko decía "Pagaste" y el pago se perdía. Ahora `quedoElPago()` lo comprueba, lo deshace y ofrece "Intentar otra vez": Inicio, Fijos, Deudas, varios juntos, el abono, Calendario, la factura escaneada y los automáticos.
- `recordarDinero()` deja todo como estaba. Restar el pago al revés inflaba una deuda pagada de más.
- Error de antes, corregido: en "Ponte al día", un saldo borrado dejaba la cuenta en $0 (`desdeMiles('')` es `null`, no `''`).

### fix(primer-uso): TIN.20, la primera vez sin tropiezos · 2026-12-28

SW v1166. [ADR 378](DECISIONS/378-la-primera-vez-sin-tropiezos.md).

- Los documentos legales se abrían detrás de la primera vez y del aviso de aceptar de nuevo: `#modal-legal` cambió de lugar en `index.html`.
- `_soltarDobleToque()` (`onboarding.js`) mira el lugar y el tiempo del toque; escribir lo reinicia.
- `miles()` quita los centavos pegados: aplica a todos los campos de dinero.

### docs(repo): ORD.3, una sola línea de trabajo para las cuatro cuentas · 2026-12-28

Pedido del usuario. Sin cambios en la app. Reglas en [METODO](METODO.md), secciones 3, 6 y 8.

- `docs/MAPA.md` sale de mirar cada pantalla con datos inventados, no de la memoria. Reemplaza las tablas 13.1 a 13.3 de ARCHITECTURE, que no conocían las vistas del teléfono.
- `scripts/relevo.js` lee la rama de cada PR y no solo `main`: una sesión que se quedó sin uso no alcanza a unir su bloque.
- `scripts/sin-uso.json` y las listas de `misma-linea.test.js` son lo que ya sobraba: solo pueden achicarse.
- Las instrucciones para pegar en cada proyecto se quitaron de RELEVO: las reglas viven en el repositorio y Claude las lee solo.

### docs(relevo): de dos a cuatro cuentas · 2026-12-28

Finko se trabaja desde las cuentas de Esteban, Astrid, Carlos Mario y Linay. Sin cambios en la app.

- La sección 5 del relevo es la copia literal de las instrucciones de cada proyecto: si cambia una, cambia la otra.
- Salieron de la sección 4 del relevo dos decisiones que ya están en OBJETIVO, sección 3, y en DISENO, sección 1.
- Los ADR y las entradas viejas conservan "dos cuentas": era cierto en su fecha.

### style(registrar): MANO.8, Registrar cabe sin deslizar · 2026-12-28

SW v1165. [ADR 375](DECISIONS/375-registrar-cabe-sin-deslizar.md), ficha [mano](contexto/mano.md).

- Un solo ejemplo (`ejemploDe()`), "Otra cosa" como sexto botón y formas más bajas solo dentro del +.

### style(consejos): CON.5, "Guarda para una emergencia" con el valor en grande · 2026-12-27

SW v1164. [ADR 374](DECISIONS/374-guardar-para-una-emergencia-con-su-linea.md), ficha [consejos](contexto/consejos.md).

- `htmlBarraDelFondo()` acepta `guarda`: lo que sale va en azul (`--sale`).
- Con la letra al 130 % en 320 x 740 cabe sin deslizar.

### perf(publicar): PERF.21, la app responde al toque · 2026-12-27

SW v1163. [ADR 373](DECISIONS/373-la-app-responde-al-toque.md), cifras en [BASELINE](../scripts/perf/BASELINE.md).

- Una regla que termina en `:is(.a, .b)` se le prueba a todos los elementos. Eran 18 y llegaron a 298 con el estilo nuevo: `scripts/repartir-selectores.js` las separa al publicar, con su mismo peso.
- Al navegar, el foco, las pestañas y la cifra grande se miden una vez, antes de pintar.
- Los paneles de Inicio ya no se rehacen en el toque cuando se guarda algo en otra sección.
- `perf:fluidez` se había quedado sin medir el +: ahora abre la factura.

### feat(tesoreria): TC.1, tarjetas y cuentas con el aspecto de su banco · 2026-12-27

SW v1162. [ADR 372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md), ficha [mis-cuentas](contexto/mis-cuentas.md).

- Es la misma `.cuenta-card` de siempre: el computador no cambia. Los colores llegan en `--tj-*` desde `coloresDeTarjeta()`.
- Abrir una no vuelve a pintar (`abrirTarjetaDeBanco()`), para no perder el foco; si queda bajo la barra, sube sola.
- `#lista-tesoreria` es `display: contents` en el teléfono: "Agregar cuenta" se ordena después de las tarjetas.
- La cuota de manejo de la tarjeta de crédito no crea un gasto fijo; la de la cuenta sí, como antes.

### style(ventanas): CON.4, la línea del fondo con sus colores · 2026-12-27

SW v1161. [ADR 371](DECISIONS/371-la-linea-del-fondo-con-sus-colores.md), ficha [aspecto](contexto/aspecto-telefono.md).

- `.fondo-barra` usa los `--cons-*`; sobre un botón, `--fondo-placa`. Sale `--fk-fondo-llena`.
- Con letra grande, "Usarías" baja y queda alineada con "Te quedarían".

### feat(metas): MT.8, la meta de un viaje con el avión que avanza · 2026-12-27

SW v1160. [ADR 369](DECISIONS/369-la-meta-de-un-viaje-con-avion.md), ficha [metas](contexto/metas.md).

- `metas/viaje.js` y `styles/viaje.css`, nuevos. `view.js` recuerda dónde iba cada avión: la lista se pinta varias veces por aporte y la segunda sigue el vuelo.
- `data-papel-tira-extra` en `ui/preguntas.js` lleva la ruta a la tira.

### feat(cuentas): MC.21, ver pasar el dinero al transferir y al retirar · 2026-12-27

SW v1159. [ADR 368](DECISIONS/368-ver-pasar-el-dinero.md), ficha [mis-cuentas](contexto/mis-cuentas.md).

- `mostrarToast()` recibe `escena`; la arma `loQuePaso()` (`ui/dinero-pasa.js`) y se quita sola si el aviso no cabe.
- Transferir o retirar desde Mis cuentas ahora muestra el aviso, con "Deshacer", que también quita el Efectivo que creó el retiro.

### feat(registrar): MEJ.9, un lugar antes de registrar · 2026-12-27

SW v1158. [ADR 364](DECISIONS/364-un-lugar-antes-de-registrar.md), ficha [anotar](contexto/anotar.md).

- Sin cuentas, "Apunte rápido" pasa antes por `abrirParaRegistrar()` (`onboarding.js`), que llama `ui/pedir-lugar.js`.
- Al guardar algo ya lleno se pide cuánto queda: `guardarLugares(b, pedido)` suma `pedido.sale` a la cuenta que paga.
- También al pagar un fijo o una cuota y al guardar en el fondo.
- `llegada()` devuelve `lugares` a quien borró sus cuentas, y sus cuadros ya no tocan los bordes: faltaba el valor por defecto de `--tras-barra`.

### feat(perfil): el tema claro y oscuro en "Tu perfil" · 2026-12-27

SW v1157. [ADR 370](DECISIONS/370-el-tema-en-tu-perfil.md), ficha [inicio](contexto/inicio.md).

- `fk_theme` guarda lo escogido, con `auto` para seguir al celular en vivo; `temaElegido()` y `elegirTema()` en `ui/shell.js`.
- Sale el botón del tema de Más. Buscar "tema oscuro" llevaba a Ajustes, donde ya no estaba: ahora abre la hoja (`SOLO_AL_BUSCAR` en `infra/partes.js`).

### style(consejos): CON.3, "Por qué te lo decimos" con su línea · 2026-12-27

SW v1156. [ADR 362](DECISIONS/362-por-que-te-lo-decimos-con-su-linea.md), ficha [consejos](contexto/consejos.md).

- El redondeo de "Guarda para una emergencia" lo absorbe lo que gastaría, para que la resta cuadre.
- En un servicio de video que no se cobra cada mes, el renglón dice lo que pesa al mes.
- Lo que ajusta la cabeza y el pie en pantallas bajas está en `botones-y-ventanas.css`: su capa le gana a `consejos.css`.

### style(anotar): VOZ.4, se nota qué se puede llenar en la factura · 2026-12-27

SW v1155. [ADR 366](DECISIONS/366-se-nota-que-se-puede-llenar.md), ficha [anotar](contexto/anotar.md).

- Un `Dato` acepta `opcional`: dice "Opcional" en línea de puntos. Lo demás que falta va resaltado, y el CSS marca lo que sigue (`--resalta`).
- `LAPIZ` sale de `factura-viva.js`; `htmlTotal()` lo lleva.

### style(app): TIN.20, volver y cerrar con aro de metal · 2026-12-27

SW v1154. [ADR 367](DECISIONS/367-volver-y-cerrar.md).

- Una sola regla en `botones-y-ventanas.css` viste todas las flechas de volver y las X del teléfono; el dibujo son `--fk-glifo-volver` y `--fk-glifo-cerrar`.
- Con ratón, el clic en la pantalla de los lugares ya no se pierde al bajar el teclado (`onboarding.js`).

### style(colores): COL.1, un color, una sola idea · 2026-12-27

SW v1153. [ADR 365](DECISIONS/365-un-color-una-sola-idea.md), ficha [categorias](contexto/categorias.md).

- Deudas pasa a vino y Me deben a violeta: portada, sello y tono.
- Un gasto fijo lleva el dibujo de su categoría, o el sello de Fijos, también en Movimientos, Calendario y Análisis.
- En Inicio, el valor de un pago va en el color de la letra; el verde queda para lo que entra o va bien.

### feat(primer-uso): TIN.19, un lugar a la vez · 2026-12-27

SW v1152. [ADR 363](DECISIONS/363-un-lugar-a-la-vez.md).

- Con un lugar abierto, `htmlPasoLugares()` pinta solo ese, en piezas; `lugar-agregar` lo cierra y vuelve a mostrar los demás.
- "¿Dónde más tienes?" ya no lleva "Lo hago después": lo escrito se conserva al salir con la flecha.
- `.pu__volver` va en plata, con relieve (`botones-y-ventanas.css`).
- Se puede escribir más de un "Otro": el segundo abría el primero.
- `ACERO` sale de `infra/cuadros.js`.

### style(inicio): ASP.21, la parte de arriba en una sola figura · 2026-12-27

SW v1151. [ADR 361](DECISIONS/361-la-parte-de-arriba-de-inicio-una-sola-figura.md), ficha [inicio](contexto/inicio.md).

- "Ver opciones", el dinero y los cuadros de los grupos tienen el mismo ancho, las mismas puntas y 5 px en medio.
- Con "Estás al día", o con una tarjeta antes, la figura termina en las cuentas y se cierra redonda.

### style(primer-uso): TIN.18, el fondo verde sin restos beige · 2026-12-27

SW v1150. [ADR 360](DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md) D1.

- El teclado, las pestañas y las ranuras (`--fk-bg-elevated`, `--fk-riel`, `--fk-papel-ranura`, `--fk-cmp-fondo`) pasan de beige a verde en `claro.css`.
- En la primera vez, la sombra de los botones de abajo no se corta y la franja de "Ver mi dinero" va de borde a borde.

### style(tema claro): ASP.20, fondo verde claro y botones que flotan · 2026-12-27

SW v1149. [ADR 360](DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md), ficha [aspecto](contexto/aspecto-telefono.md).

- `--fondo` (`claro.css`) lleva la luz, el grano y el color; una ventana nueva lo usa y no pinta el suyo.
- Las opciones de `infra/plan-pagos.js` dicen su `parte`, no un ícono: el sello sale de ahí.
- `ajustarBarraDelFondo()` ya no existe: los valores van siempre encima de la línea.
- `--fk-barra-aqui-letra` es el dorado de los textos; `--fk-barra-aqui`, el de las luces.

### style(iconos): ICO.8, las categorías con grosor · 2026-12-27

SW v1148. [ADR 353](DECISIONS/353-las-categorias-con-grosor.md), ficha [categorias](contexto/categorias.md).

- `node scripts/metal-iconos.js` escribe también `modules/infra/cantos.js`: al llegar un dibujo o cambiar un color, se corre igual que antes.
- Un dibujo que deja un vacío por fuera entra solo a `CALADOS` y usa filtro en vez de `box-shadow`.
- El banco de un gasto va junto al valor (`.dia-gasto__banco`), ya no en la esquina del dibujo.
- `--canto-alto` es el grosor: 3px donde llena su cuadro, 2 en las fichas y 1,5 en los pequeños.
- `pnpm capturas` abre el buscador desde Más: en Inicio ya no está.

### fix(inicio): TIN.17, Inicio sin cuentas, fijo y completo · 2026-12-27

SW v1147. [ADR 359](DECISIONS/359-inicio-sin-cuentas-queda-fijo.md).

- `#sec-dash` con `data-llegada` "lugares" o "empezar" va fijo sobre la barra (`aspecto.css`, sección 11); salen las medidas con `dvh`.
- La ventana de los lugares ya no sube como hoja: el valor queda a la vista con el teclado abierto.

### feat(inicio): CON.2, "Guarda para una emergencia" muestra cuánto te queda · 2026-12-27

SW v1146. [ADR 358](DECISIONS/358-guardar-muestra-lo-que-te-queda.md), ficha [consejos](contexto/consejos.md).

- Un consejo puede traer `porcion: { parte, de }`: `htmlCosa()` pinta la barra y pone en negrita la cifra del dato.
- El título ya no lleva el valor: el botón lo dice con `largo`, menos con el ojo cerrado.

### style(aspecto): ASP.19, el tema claro con luz y "Te faltan" de un toque · 2026-12-27

SW v1145. [ADR 357](DECISIONS/357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md), fichas [aspecto-telefono](contexto/aspecto-telefono.md) e [inicio](contexto/inicio.md).

- `styles/claro.css` va de última en la capa `aspecto`. La luz de la página es un `::before` fijo del `body`; por eso `.app-shell` queda sin fondo en claro.
- Un botón de plata toma su sombra de `--metal-borde`: la blanca necesita filo, y los demás metales no.
- `opcionesParaPagar()` da `usa` y `queda`, y ya no recibe `vencido`. El plan se guarda con `inicio-plan-elegir`.
- `ajustarBarraDelFondo()` mide con la ventana abierta: antes de abrirla todo mide cero.

### fix(primer-uso): TIN.16, el logo y el nombre, al centro de su cuadro · 2026-12-27

SW v1144. [ADR 355](DECISIONS/355-los-cuadros-de-los-bancos-parejos.md) D7.

- Los tres "Banco..." llevan `cuadro` de un renglón y `aria-label` con el nombre completo; sale el espacio reservado de `.pu-otros`.

### style(marcas): TIN.15, los logos del mismo tamaño a la vista · 2026-12-27

SW v1143. [ADR 356](DECISIONS/356-los-logos-del-mismo-tamano-a-la-vista.md).

- `_ESCALA` (`infra/marcas.js`) se recalcula para todas las marcas: cuenta también cuánto pinta el dibujo. Sin medida propia, 0,74.
- "Otro" lleva el +, y `htmlCuadroOtro()` ya no recibe `dibujo`.

### style(primer-uso): TIN.14, los cuadros de los bancos, parejos · 2026-12-27

SW v1142. [ADR 355](DECISIONS/355-los-cuadros-de-los-bancos-parejos.md).

- `OTROS_LUGARES` lleva `cuadro`: cómo se lee en el cuadro, sin tocar el nombre de la cuenta. Un banco nuevo de dos renglones va con los otros.
- "Otro" sale de `htmlCuadroOtro()` (`infra/cuadros.js`), también en Fijos y Deudas vacíos.

### feat(anotar): VOZ.3, la factura de papel térmico · 2026-12-27

SW v1141. [ADR 347](DECISIONS/347-la-factura-de-papel-termico.md), ficha [anotar](contexto/anotar.md).

- Todo va en la factura: `htmlRenglones()` pinta también lo que falta, y salen `htmlPorLlenar()` y `htmlLoQueFalta()`.
- "¿Qué es?" pasa a Corregir, en seis cuadros. "Puedes decir" muestra dónde queda cada frase.
- Tokens `--fk-tiquete-*`; DM Mono se carga solo para la factura.

### style(inicio): ASP.18, la inversión dice cuánto recibes y los botones van en metal · 2026-12-27

SW v1140. [ADR 354](DECISIONS/354-la-inversion-dice-cuanto-recibes.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `.res-boton` ya no lee `--tono` ni `--sello`: el que deja como está es de plata y el de en medio lleva `data-metal="acero"`.
- `cuidadosDeHoy` da `monto` y `cerca` para una inversión. El calendario conserva su texto.

### style(aspecto): ASP.17, la barra con relieve y los botones de arriba parejos · 2026-12-27

SW v1139. [ADR 352](DECISIONS/352-la-barra-con-relieve-y-la-placa-pareja.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- El reparto parejo es solo CSS (`--parte-ancho`): `shell.js` ya no escribe `data-filas`.
- La tecla de Registrar sale unos 5 px por encima de la barra; la prueba que lo prohibía ahora pide que salga menos de 8.

### style(primer-uso): TIN.13, la pantalla del nombre en piezas que encajan · 2026-12-27

SW v1138. [ADR 351](DECISIONS/351-la-pantalla-del-nombre-en-piezas.md).

- El reparto vive en `.pu--nombre`, con `--pu-curva` y `--pu-punta`; "¿Dónde tienes tu dinero?" no cambia.
- Colores: `--fk-pieza-nombre`, `--fk-pieza-escribir`, `--fk-pieza-suave`, `--fk-aceptar-*` y `--fk-aceptado*`.

### style(aspecto): ASP.16, piezas de color y botones que se aprietan · 2026-12-27

SW v1137. [ADR 350](DECISIONS/350-piezas-de-color-y-botones-que-se-aprietan.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Aceptar y continuar pasan del dorado al esmeralda: el oro queda para el + y para dónde estás.
- El metal de un botón se pide con `data-metal` (`cobre`, `acero`, `rojo`); sin nada, es de plata. En claro la plata es oscura.
- Un par de botones al pie de una ventana va en `.ano-dias`, el que resuelve de segundo: ahí toma solo la forma.
- Arreglado: cinco textos de color con poco contraste en las ventanas verdes, y "Siguiente" que se veía dorado sin haber escrito.
- La letra sobre lo elegido usa `--fk-tinta-elegida`: `--fk-bg-surface` cambia dentro de una ventana.

### style(primer-uso): TIN.12, aceptar los términos es una pieza que se toca completa · 2026-12-27

SW v1136. [ADR 348](DECISIONS/348-tino-saluda-sin-cuadro.md) D5 y D6.

- `.pu-aceptar` lleva solo el consentimiento; los documentos van en `.pu-leer`, fuera del `label`. Sus colores: `--fk-aceptar*` y `--fk-aceptado*`.
- El aviso reemplaza el texto de la pieza: conserva el id `onboarding-falta-casilla`.

### style(primer-uso): TIN.11, Tino saluda sin cuadro · 2026-12-27

SW v1135. [ADR 348](DECISIONS/348-tino-saluda-sin-cuadro.md).

- Con `data-teclado`, la casilla queda transparente y no con `display: none`: tiene que poder recibir el foco, que es lo que baja el teclado.
- El aviso del nombre reemplaza al rótulo y el campo no cambia de alto.

### style(aspecto): ASP.15, el aviso de un pago y los logos en claro · 2026-12-27

SW v1134. [ADR 349](DECISIONS/349-el-aviso-de-un-pago-y-los-logos-en-claro.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `mostrarToast()` acepta `cifras`; quien avise de un pago las pide a `cifrasDelPago()` y no escribe el párrafo.
- El color de los logos en claro sale de `--marca-hondo`: una marca nueva lo toma sola.

### feat(inicio): INI.16, la tarjeta de un pago con el color de su sección · 2026-12-27

SW v1133. [ADR 345](DECISIONS/345-la-tarjeta-de-un-pago.md), ficha [por-resolver](contexto/por-resolver.md).

- El nombre de la sección queda `sr-only`: el filo y el ícono no dicen nada a un lector de pantalla.
- El trazo de Davivienda y Daviplata se cambia en `assets/svg/logos/bancos/` y en el sprite.

### style(aspecto): ASP.14, botones dorados y ventanas de Finko · 2026-12-27

SW v1133. [ADR 344](DECISIONS/344-botones-dorados-y-ventanas-de-finko.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Todo vive en `styles/botones-y-ventanas.css`; salen `--fk-pz-boton` y `--fk-pz-boton-tinta`.
- Arreglado: al bajar el teclado ya no se asoma la barra de abajo.

### fix(primer-uso): TIN.10, bajar el dedo no se salta el nombre · 2026-12-27

SW v1132. [ADR 346](DECISIONS/346-la-pantalla-del-nombre-queda-fija.md), D5.

- La primera vez es bloqueante mientras está abierta: el gesto de bajar, Escape y el atrás ya no la cierran.
- `data-atras` deja que una hoja bloqueante reciba el atrás del sistema para devolver un paso.

### feat(anotar): VOZ.2, solo para hablar, y corregir lo que oyó · 2026-12-27

SW v1131. [ADR 338](DECISIONS/338-la-persona-enciende-el-microfono.md) D7 y D8, ficha [anotar](contexto/anotar.md).

- La ventana de hablar queda sin el valor ni "Mejor lo escribo"; una flecha vuelve a las otras formas.
- "Finko oyó", sobre la factura, se toca para corregir la frase. Corregirla reemplaza lo cambiado a mano, salvo la factura adjunta.
- La factura de lo que se dijo cabe sin deslizar: qué es (gasto, ingreso) se cambia en ella misma (D9).

### fix(primer-uso): TIN.9, la pantalla del nombre queda fija · 2026-12-27

SW v1130. [ADR 346](DECISIONS/346-la-pantalla-del-nombre-queda-fija.md).

- La página de atrás no se mueve mientras se pregunta, y el fondo cubre toda la pantalla aunque el teclado achique la ventana.
- Sin `--fk-vv-alto`, `html[data-teclado]` ya no hace desaparecer ninguna ventana.

### fix(primer-uso): TIN.8, a Tino se le ven la cara y las manos · 2026-12-27

SW v1129. [ADR 343](DECISIONS/343-a-tino-se-le-ven-la-cara-y-las-manos.md).

- Su ancho sale del espacio que deja el cuadro (`container-type: size`), no del alto de la pantalla.
- 393 x 787 queda como medida fija en `primer-uso.test.js`, con tres tamaños de letra.

### style(portadas): ASP.13, la franja del celular es parte de Finko · 2026-12-27

SW v1127. [ADR 342](DECISIONS/342-la-franja-del-celular-es-finko.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `ui/franja.js` sale de `shell.js` y lee `--franja`, registrada con `@property`: sin eso, un `color-mix()` llega como texto.
- Abrir y cerrar una mini-hoja también avisa con `modal:cambio`.

### feat(inicio): REG.3, "Qué bueno verte" vuelve hasta ponerse al día · 2026-12-27

SW v1126. [ADR 341](DECISIONS/341-que-bueno-verte-hasta-ponerse-al-dia.md), ficha [regreso](contexto/regreso.md).

- `config.regresoDesde` guarda desde cuándo falta ponerse al día; `null` es terminado y ausente es alguien de antes, que la vuelve a ver.

### feat(compromisos): TAR.1, la tarjeta de crédito empieza en $0 · 2026-12-27

SW v1125. [ADR 340](DECISIONS/340-la-tarjeta-empieza-en-cero.md), ficha [deudas](contexto/deudas.md).

- `tarjetaEnCero()` (`infra/interes-deuda.js`) decide en toda la app qué tarjeta no es deuda. `empiezaADeber()` mueve `fechaInicio` al mes siguiente con la primera compra o avance: sin eso, los días de pago viejos salían vencidos.
- `ui/agregar-tarjeta.js` abre el alta sobre el + y devuelve la tarjeta creada; el gasto a medias no se toca.

### feat(anotar): VOZ.1, empezar y terminar de hablar · 2026-12-27

SW v1124. [ADR 338](DECISIONS/338-la-persona-enciende-el-microfono.md), ficha [anotar](contexto/anotar.md).

- "Hablar" espera a "Empezar a hablar": antes encendía el micrófono al abrir.
- Una pausa ya no corta la frase, tampoco en el computador. Se apaga sola tras 20 segundos sin oír nada.

### feat(inicio): REG.2, "Qué bueno verte" en una ventana · 2026-12-27

SW v1122. [ADR 337](DECISIONS/337-que-bueno-verte-en-una-ventana.md), ficha [regreso](contexto/regreso.md).

- Sale del arranque (`_gatesTrasCandado()`), antes que los débitos automáticos, y se salta sola con otra ventana abierta.
- La tarjeta de Inicio queda solo para seguir una hoja empezada. `regresoVisto` se guarda al abrir la ventana, no al cerrarla.

### feat(identidad): TIN.7, un Tino para cada categoría · 2026-12-27

SW v1121. [ADR 339](DECISIONS/339-un-tino-para-cada-categoria.md), ficha [identidad](contexto/identidad.md).

- En Día a día, Tino se asoma en la hoja de Mercado, Restaurantes, Café, Antojos y Cuidado personal.
- Al terminar una deuda, lanza un avioncito.
- Bus, taxi y apps, en SW v1123. En v1128, la ventana hace el corte de Tino y la baranda llega hasta arriba.

### style(portadas): ASP.12, arriba sin nombre y en placa · 2026-12-27

SW v1120. [ADR 335](DECISIONS/335-arriba-sin-nombre-y-en-placa.md), fichas [aspecto-telefono](contexto/aspecto-telefono.md) y [orientacion](contexto/orientacion.md).

- El ojo va dentro de lo que se repinta: `repintarConElOjo()` le devuelve el foco, que antes no se perdía porque vivía en el encabezado.
- En Metas y Reservas el ojo se cerraba y los montos seguían a la vista: faltaba registrar su repintado en `renderAll()`.
- La cifra y su ojo van en `.cifra-y-ojo` cuando hay más texto en la tarjeta; sin eso, con la letra grande se montaban.
- "¿Cómo funciona?" es un solo botón por sección, puesto por `ponerComoFunciona()`: una sección nueva lo recibe sola si está en `LUGARES`.

### style(identidad): TIN.6, Tino escucha y cierra el carriel · 2026-12-27

SW v1119. [ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md) D6 y D7.

- Dos dibujos nuevos: `oreja`, donde Finko escucha, y `cierra`, en Límites vacía.
- Al hablar, lo último que se dijo queda a la vista también en un teléfono bajito.

### style(identidad): TIN.5, Tino en Buscar y en el lector · 2026-12-27

SW v1118. [ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md), ficha [identidad](contexto/identidad.md).

- Cuatro dibujos nuevos: `carriel`, `foto`, `enredado` y `despertando` (este, para "Qué bueno verte").
- El lector pone sus textos y botones en un cuadro, `.escaner__cuadro`.

### style(identidad): TIN.4, Tino asomado, celebra y con catalejo · 2026-12-27

SW v1117. [ADR 332](DECISIONS/332-tino-asomado-en-las-hojas.md), ficha [identidad](contexto/identidad.md).

- Cinco dibujos nuevos: `asomado`, `festeja`, `catalejo`, `grafica` y `piensa`. Metas y Análisis ya no usan una pose prestada.
- En "¿Para qué sirve?", las ayudas y Novedades, Tino se asoma por encima de la hoja.
- "Ya estás al día" y "Esto lo hiciste muy bien" llevan a Tino detrás del cuadro.
- En el teléfono, el plan de deudas lleva a Tino pensando por encima de la hoja.

### fix(deudas): DEU.5, la tarjeta no se agrega en Deudas · 2026-12-27

SW v1116. [ADR 334](DECISIONS/334-la-tarjeta-no-se-agrega-en-deudas.md), ficha [deudas-telefono](contexto/deudas-telefono.md).

- Sale de los cuadros y del + de Deudas. Dicha por voz o texto se sigue entendiendo.
- Entra Cooperativa, que abre una deuda con entidad y pregunta el nombre.

### style(inicio): INI.15, los grupos en cuadros de metal · 2026-12-27

SW v1116. [ADR 333](DECISIONS/333-los-grupos-de-inicio-en-metal.md), ficha [inicio](contexto/inicio.md).

- Urgente, Pendientes y Consejos usan los mismos cuadros de Día a día. Suben al borde de la portada solo si no hay nada antes.
- En 320 px con la letra grande siguen en un renglón; los de Día a día, no.

### style(portadas): ASP.11, la parte de arriba en metal · 2026-12-27

SW v1115. [ADR 331](DECISIONS/331-la-parte-de-arriba-en-metal.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Las luces van en `.section::before`, encima de todo: ese pseudo-elemento ya no está libre, y `.section` ahora es `position: relative` en el teléfono.
- En Gastos la sombra de abajo es más suave, para que no se vea un corte bajo las pestañas al bajar.

### style(identidad): TIN.3, Tino detrás del cuadro · 2026-12-27

SW v1114. [ADR 328](DECISIONS/328-tino-detras-del-cuadro.md), fichas [orientacion](contexto/orientacion.md) e [identidad](contexto/identidad.md).

- En los vacíos de Movimientos, Fondo, Reservas, Metas, Inversión y Análisis, Tino sale grande y el cuadro le tapa las patas. Mide según el alto del teléfono, y el botón sigue a la vista.
- Análisis vacío en Principiante mostraba dos Tinos: queda uno.
- Lo que falta dibujar, con su prompt: [`dibujos-de-tino.md`](relevo/dibujos-de-tino.md).

### style(barra): ASP.10, la barra de abajo en metal · 2026-12-27

SW v1113. [ADR 330](DECISIONS/330-la-barra-de-abajo-en-metal.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Los íconos de la barra usan degradados propios: los de siempre también pintan los sellos, los cuadros y las portadas.
- En un celular sencillo van sin sombras.
- Deudas vacía tiene seis cuadros iguales. "Un almacén" abre una compra a cuotas y pregunta el nombre, sin pasar por la lista de bancos.

### style(gastos): FIJ.8, Fijos y Deudas vacíos, en cuadros · 2026-12-27

SW v1112. [ADR 329](DECISIONS/329-para-empezar-en-cuadros.md), fichas [fijos-telefono](contexto/fijos-telefono.md) y [deudas-telefono](contexto/deudas-telefono.md).

- Por dónde empezar va en los cuadros de los bancos; "Otro pago" y "Otra deuda" son el último y reemplazan al botón verde.
- Fijos ya no promete un recordatorio: dice que el pago se verá en Inicio cuando se acerque la fecha.
- En un celular de hasta 760 px de alto los cuadros son más bajos, para que quepan sin mover la pantalla.

### style(gastos): DIA.4, la barra de metal y los cuadros sobre el borde · 2026-12-27

SW v1111. [ADR 327](DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md), ficha [dia-a-dia](contexto/dia-a-dia.md).

- La barra cambia a la vez en Gastos y en Ahorro. Con la letra grande va en dos renglones, sin achicarse.
- En qué se va dice la categoría con más gasto, en vez de cuántas categorías hay. La frase que explica cada cuadro sale solo la primera vez.
- La lista de gastos ya no escribe la categoría si su dibujo la dice (`categoriaALaVista()`); en Otros y en las propias, sí. Va igual en los tres niveles y en Movimientos.
- Los cuadros de los bancos: Efectivo salía con dos puntas, porque la regla de dos columnas pesaba más que la de tres. Ahora manda el orden (`:where()`), con una prueba de uno a nueve cuadros.
- `infra/cuadros.js` y `styles/piezas-metal.css` son la pieza que usará Fijos. Por dentro, Fijos no cambió.

### feat(registrar): MANO.7, la factura se va llenando · 2026-12-27

SW v1110. [ADR 326](DECISIONS/326-la-factura-se-va-llenando.md), fichas [mano](contexto/mano.md) y [anotar](contexto/anotar.md).

- Cada dato que se escoge entra como un renglón. Lo que falta espera sobre Guardar y su botón se va al llenarlo.
- La misma pieza para gasto e ingreso a mano, por voz, por mensaje y por foto. En el + de Inicio, también préstamo, transferencia y retiro.
- El número, el NIT y los impuestos de una factura leída se ven desde Intermedio; antes, solo en Avanzado y sin el NIT.

### style(tino): TIN.2, Tino con luz, volumen y pelaje · 2026-12-27

SW v1109. [ADR 325](DECISIONS/325-tino-con-luz-volumen-y-pelaje.md), ficha [identidad](contexto/identidad.md).

- Las 20 poses se ven con relieve y pelo, en toda la app y en el perfil del niño. La forma, la pose y los colores son los del dibujo del usuario.
- El SVG sigue siendo el original: `scripts/tino.mjs` saca de él la imagen. Un dibujo nuevo pasa por ahí y sale igual a los demás.
- Las líneas oscuras son las que separan las partes: un dibujo nuevo sin contorno saldría casi plano.

### style(primer-uso): "¿Dónde tienes tu dinero?" como la pantalla del nombre · 2026-12-27

SW v1108. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md) D10, ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Tino pregunta con la libreta en la mano, y la pregunta y los bancos van en un cuadro que lo tapa de la cintura. La misma pieza sirve en la primera vez y en Inicio sin cuentas.
- Al tocar un banco sigue la pantalla compacta: con el teclado abierto no cabe Tino.

### style(categorias): ICO.8, los dibujos nuevos de cinco categorías · 2026-12-27

- El usuario cambió Mercado (una bolsa), Restaurantes, Cuidado personal y Salud, y dibujó Tecnología. Van tal como los hizo, sobre el mismo metal.
- En Restaurantes, el espacio entre la pizza y su pedazo queda vacío, como en el dibujo.
- Faltan Antojos, Familia y Otros ([plan](relevo/iconos-propios.md)).

### style(primer-uso): los cuadros de los bancos, parejos · 2026-12-27

SW v1106. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md) D8, ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Todos miden igual, también junto a un nombre de dos renglones: Nu ya no se ve aplastado. El logo y el nombre van juntos en el centro del cuadro.
- En "Otro lugar" y en Inicio recién llegado van de a tres y no se estiran. "Escribir otro" es el noveno cuadro, y caben todos sin bajar.

### feat(registrar): MANO.6, Registrar y la primera vez con el estilo de Inicio · 2026-12-27

SW v1102. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md), fichas [mano](contexto/mano.md), [anotar](contexto/anotar.md) y [aspecto-telefono](contexto/aspecto-telefono.md).

- El +: ejemplos de qué decir arriba, los campos en medio y, abajo, Hablar y Leer documento con el mismo peso, más Mensaje y Escribir. Las mismas formas en Inicio recién llegado.
- Retiro sale de Transferencia y es el quinto tipo. La categoría se escoge junto a "¿En qué fue?", sin escribir.
- Solo Inicio pregunta qué se va a anotar: Ahorro y Me deben ya preguntan lo suyo. En el computador, "Registrar" no se repite junto al botón de la sección.
- La primera vez: Tino saluda por el nombre, y los bancos van grandes, con su metal y las puntas de los cuadros.

### style(marcas): ICO.7, los logos vivos y el metal en las categorías de Fijos · 2026-12-27

SW v1100. [ADR 323](DECISIONS/323-los-logos-vivos-y-el-metal-en-fijos.md), fichas [sistema-visual](contexto/sistema-visual.md) y [categorias](contexto/categorias.md).

- Bancos, servicios, suscripciones y seguros: cada logo en su color, con menos sombra. Los oscuros, como Nequi y Vanti, ya no se ven negros. Las marcas negras siguen negras y las blancas no cambian.
- Las 18 categorías que solo están en Fijos llevan el metal, cada una con su color, mientras llega su dibujo.

### style(categorias): ICO.6, los íconos propios, más vivos y con filo de luz · 2026-12-26

SW v1100. [ADR 322](DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md) D1, ficha [categorias](contexto/categorias.md). Categorías y Más: el mismo metal con colores más vivos, casi sin sombra, y un filo de luz junto a cada línea negra.

### style(aspecto): ICO.5, el metal de los bancos en los íconos propios, y el ojo con el $ · 2026-12-26

SW v1099. [ADR 322](DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md), fichas [categorias](contexto/categorias.md) y [sistema-visual](contexto/sistema-visual.md).

- Categorías y Más: el metal de su color con las líneas en negro, igual en claro y en oscuro. Antes, en claro, parecían el negativo de una foto.
- Antojos, Familia, Tecnología y Otros estrenan el mismo cuadro mientras llega su dibujo.
- El ojo que tapa los valores lleva un $ en lugar del iris, en todas las secciones. El de la contraseña sigue igual.

### style(aspecto): ASP.9, la portada de un solo color · 2026-12-26

SW v1098. [ADR 321](DECISIONS/321-la-parte-de-arriba-como-inicio.md) D2, ficha [aspecto-telefono](contexto/aspecto-telefono.md). Solo el teléfono. El degradado va de izquierda a derecha en el nombre, las pestañas y la cifra: antes oscurecía hacia abajo y se veía una línea bajo las pestañas.

### style(categorias): ICO.4, el dibujo de Mascotas · 2026-12-26

SW v1097. [ADR 319](DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md), ficha [categorias](contexto/categorias.md). Mascotas estrena el dibujo del usuario. Faltan cuatro categorías: Antojos, Familia, Tecnología y Otros.

### style(aspecto): ASP.8, la parte de arriba de cada sección, como la de Inicio · 2026-12-26

SW v1096. [ADR 321](DECISIONS/321-la-parte-de-arriba-como-inicio.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md). Solo el teléfono.

- Salen la figura blanca translúcida de las portadas y los aros de las tarjetas verdes.
- Las quince ventanas abren igual: su color liso, la curva de la barra y todo a la izquierda. El dorado es más claro que el de Inicio porque aquel no se lee sobre naranja ni amarillo.
- En Mis cuentas y Calendario la cifra pasa a la portada. El encabezado va sin su animación de entrada: con ella tapaba la cifra.
- Las pestañas de Ahorro ya no se deslizan con la letra grande: quedan dos y dos, como las de Gastos.

### style(aspecto): ICO.3, los dibujos del usuario tal como los hizo · 2026-12-26

SW v1095. [ADR 318](DECISIONS/318-la-barra-con-los-iconos-llenos.md) D3, ficha [sistema-visual](contexto/sistema-visual.md).

- La barra lleva sus dibujos completos en Gastos y Ahorro, no la versión sencilla de ayer, y estrena el suyo en Inicio.
- Más lleva sus seis dibujos ([ADR 320](DECISIONS/320-los-dibujos-propios-en-mas.md)): plateados en oscuro y del color de cada parte en claro. Se van las figuras que cambiaban con los datos.
- Cuidado personal estrena su dibujo. Faltan cinco categorías y el de Más.

### feat(categorias): ICO.2, los íconos propios, y Moto aparte de Carro · 2026-12-26

SW v1094, esquema v62. [ADR 319](DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md), ficha [categorias](contexto/categorias.md).

- Once categorías estrenan su dibujo, del metal de su color y sin fondo. Las seis que faltan llevan el ícono de siempre, con su color.
- Cada categoría tiene su tono, igual en su ícono y su barra. Las tarjetas de "En qué se va" quedan neutras.
- Moto y Carro van aparte, con "Casco y equipo" en Moto y "Peajes" solo en Carro. Por voz, foto o mensaje, Finko escoge la que la persona usa, y si no sabe, pregunta.
- Lo anotado en "Carro o moto" no se pierde: Inicio pregunta una vez de cuál es, y se puede deshacer.

### style(aspecto): ICO.1, la barra de abajo con los íconos llenos · 2026-12-26

SW v1093. [ADR 318](DECISIONS/318-la-barra-con-los-iconos-llenos.md), ficha [sistema-visual](contexto/sistema-visual.md). Solo el teléfono.

- Gastos es un recibo y Ahorro, un frasco: los dibujos del usuario, en versión sencilla hasta que lleguen los finales.
- Los cuatro van llenos y plateados. El de la ventana abierta queda dorado, con una luz que cae de su marca.

### feat(gastos): DIA.3, Día a día en dos cuadros · 2026-12-26

SW v1092. [ADR 317](DECISIONS/317-dia-a-dia-en-dos-cuadros.md), ficha [dia-a-dia](contexto/dia-a-dia.md). Solo el teléfono.

- La ventana abre en "Historial", lo gastado día por día. "En qué se va" queda a un toque, con las categorías y "Ver más en Análisis".
- "Ver gastos", en un consejo de Inicio, llega directo a "En qué se va". Lo anotado con el + deja a la vista "Historial".
- Para qué sirve cada cuadro se dice siempre en Principiante, y una sola vez en los demás.

### fix(inicio): dos frases del consejo de guardar · 2026-12-26

SW v1091. Ficha [consejos](contexto/consejos.md). Solo el teléfono.

- "Ya sin lo que falta pagar" dice ahora "Al descontar tus pagos hasta el 31", con el último día del mes.
- "Finko los aparta en tu fondo" dice "En Finko cuentan como tu fondo": el dinero no se mueve de la cuenta.
- El usuario aprobó solo estas dos; el resto de la lista de frases sigue como propuesta.

### feat(inicio): ASP.9, en grande lo que puedes gastar · 2026-12-25

SW v1090. [ADR 314](DECISIONS/314-puedes-gastar-en-grande.md), ficha [inicio](contexto/inicio.md). Solo el teléfono.

- En grande va "Puedes gastar" o "Te faltan", en los tres niveles; debajo, "En total tienes" y dónde está.
- Cada frase dice de dónde sale el número y qué hacer. Ninguna da a entender que Finko pagó o descontó algo.
- Si no alcanza y hay un fondo que se puede usar, lo aconseja y dice cuánto cubre. "Ver opciones" da el mismo consejo.
- Sin pagos anotados, o sin su fecha, va el total y un toque para anotarlos.

### style(aspecto): ASP.8, los logos parejos y con brillo · 2026-12-25

SW v1089. [ADR 311](DECISIONS/311-los-logos-parejos-y-con-brillo.md), ficha [sistema-visual](contexto/sistema-visual.md). Solo el teléfono.

- Los 53 logos de empresas y bancos ocupan lo mismo y ninguno toca las esquinas.
- Su cuadro tiene luz y sombra del color de la marca, con borde brillante, y lo blanco del dibujo es plateado. McAfee, DirecTV y Duolingo cambian de dibujo.
- El archivo de un logo ya no trae fondo: el color lo pone el cuadro.

### feat(gastos): DIA.2, Día a día con el estilo nuevo · 2026-12-25

SW v1089. [ADR 310](DECISIONS/310-dia-a-dia-con-el-estilo-nuevo.md), ficha [dia-a-dia](contexto/dia-a-dia.md).

- Las categorías forman una sola figura: la que más lleva, a lo ancho y con cuánto queda de su límite. La que se pasó dice cuánto, en una franja ámbar.
- La semana es una tarjeta por días. Cada gasto muestra en qué fue y, en su esquina, con qué se pagó.
- Corregir un gasto también se puede deshacer, y se ve cómo queda la cuenta.
- Los recibos llevan el sello y los botones con el color de su apartado. En las cuatro ventanas de Gastos, el aviso sale arriba.
- "Gastos fantasma" sale del teléfono: ese consejo ya lo da Inicio. El computador no cambia.
- Un aviso ya leído da paso al de lo que se hizo después, sin esperar sus 8 segundos.

### perf(estilos): PERF.20, un toque ya no recalcula la página entera · 2026-12-25

SW v1088. [ADR 313](DECISIONS/313-completo-y-sencillo.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md), cifras en [BASELINE](../scripts/perf/BASELINE.md).

- No era el diseño: una regla con `body:has(...)` recalculaba todo tres veces por toque.
- "Quitar animaciones" la frenaba más.
- Diseño sencillo, solo con 3 GB o menos.

### feat(inicio): INI.14, tres grupos y una cosa a la vez · 2026-12-25

SW v1087. [ADR 309](DECISIONS/309-inicio-por-grupos.md), fichas [por-resolver](contexto/por-resolver.md), [consejos](contexto/consejos.md) e [inicio](contexto/inicio.md).

- Debajo del dinero salía todo junto. Ahora hay tres cuadros, Urgente, Pendientes y Consejos, con cuántas cosas trae cada uno, y una sola a la vista.
- Cada cuadro lleva su color y su ícono plateado; el abierto, la marca dorada de la barra.
- "Ahora no" pasa a la siguiente sin perder nada: lo pendiente vuelve al otro día y un consejo, en una semana. En Avanzado se ve la lista.
- Lo que tiene fecha lleva una franja arriba: roja si ya venció, ámbar si viene pronto. El valor va en grande, con el logo del banco o de la empresa.
- Los botones toman el color de su apartado, y "Ahora no" ya se lee también en claro.
- Cada apartado tiene su sello: ícono plateado sobre su color. El computador no cambia.

### feat(inicio): ASP.7, el total en grande y cuánto puedes gastar · 2026-12-25

SW v1087. [ADR 308](DECISIONS/308-el-total-y-lo-que-puedes-gastar.md), fichas [inicio](contexto/inicio.md), [aspecto-telefono](contexto/aspecto-telefono.md), [niveles](contexto/niveles.md) y [por-resolver](contexto/por-resolver.md).

- "Tu dinero disponible" contaba dinero que ya tenía dueño. Arriba va lo que tienes en total y, en una casilla dorada, lo que puedes gastar o lo que te falta.
- Bancos, efectivo y fondo forman una sola figura con la casilla. Un solo banco ya no repite el total: "Todo está en Nequi".
- El fondo que no está a la mano ahora cuenta en el total, con su nota. En lo que puedes gastar, nunca.
- El fondo de arriba lleva el verde de la barra y su misma curva en las puntas de abajo.
- Principiante lee también cuánto es para cada día. Salen los cuadros de los días.
