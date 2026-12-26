# El estilo aprobado: cómo se ve y sus valores

> Aprobado por el usuario el 2026-12-24 y programado en el teléfono ([ADR 301](../../DECISIONS/301-el-estilo-nuevo.md)): en la app mandan `styles/tokens.css` y `themes.css`. Sirve para dibujar las ventanas que faltan. Sale del lienzo ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), y queda acá para que las dos cuentas lo vean aunque no puedan abrirlo.
> Los datos son de Laura, una persona inventada. Qué se decidió: [`tres-disenos.md`](../tres-disenos.md).

**Inicio,** como quedó publicado el 2026-12-25 ([ADR 308](../../DECISIONS/308-el-total-y-lo-que-puedes-gastar.md) y [309](../../DECISIONS/309-inicio-por-grupos.md)): claro, oscuro, con "Consejos" abierto, Principiante y Avanzado. [Todos los casos de su tarjeta](tarjeta-de-inicio.jpg). **La parte de arriba cambió** ese mismo día ([314](../../DECISIONS/314-puedes-gastar-en-grande.md)): "Puedes gastar" en grande y el total en la primera casilla ([así se ve](arriba-en-inicio.jpg)).

**Fijos,** como está en la app: [la lista, un pago por dentro y escoger la suscripción](fijos-en-la-app.jpg).

![Inicio](inicio.jpg)

**Día a día:** Principiante, Intermedio, Avanzado y oscuro.

![Día a día](dia-a-dia.jpg)

## La forma de los íconos de una lista

Regla del usuario (2026-12-24), posterior al lienzo de arriba. La curva redonda mide 16 y la punta, 6. Las puntas se miran entre vecinos, y ninguna queda contra la esquina redonda de la tarjeta. En orden: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda.

| Lugar en la lista | Forma |
|---|---|
| El primero | 16 6 16 6, la del logo |
| El último | 6 16 6 16, su espejo |
| Tres: el del centro | 6 16 16 6 |
| Cuatro o más: el segundo, con su punta hacia el primero | 6 16 16 16 |
| Cuatro o más: el penúltimo, con su punta hacia el último | 16 16 16 6 |
| Cinco o más: los que van entre esos dos | 11 11 11 11 |
| Uno solo (propuesta de Claude) | 16 6 6 16 |

- Si un renglón entra o sale, las formas se acomodan de nuevo. Se voltea el cuadro, no el dibujo.
- Debajo del último queda el mismo espacio que a su izquierda (propuesta de Claude).
- En una cuadrícula, cada grupo forma una sola figura ([abajo](#en-una-cuadrícula)).

### Los logos también

Aprobado por el usuario el 2026-12-24. **Reemplaza la regla anterior,** en la que los logos no cambiaban. En una lista, el cuadro que lleva el logo de un banco, de una empresa o de Efectivo sigue la misma tabla. El dibujo de la marca no se deforma ni se recorta.

![Los logos en las listas](logos-en-listas.jpg)

- **Cuadro de 34:** la curva mide 12; la punta, 4; y las del medio, 8. Con la casilla de marcar a la derecha queda en espejo.
- **El fondo es el color de la marca,** el mismo de "¿Dónde tienes tu dinero?". Nequi y Bancolombia dejan el cuadro blanco en toda la app, porque en el tema claro no se vería la forma.
- **Donde el logo va solo,** como en la ficha que escoge la cuenta, conserva sus cuatro esquinas iguales y lleva el mismo color.

### Parejos, centrados y con brillo

Aprobado por el usuario el 2026-12-25. **Reemplaza el tamaño y los bordes de antes:** unos logos casi tocaban las esquinas y otros quedaban pequeños. Vale para todos los de la app, y entra con Día a día (ADR 311). El aspecto sale de una imagen de McAfee que le gustó por moderna: quiso los mismos detalles en todos.

![Los logos, en sus grupos](logos-de-empresas.jpg)

En oscuro se ven [así](logos-de-empresas-oscuro.jpg).

![Completo y sencillo](logos-aspecto-moderno.jpg)

- **Una receta para todos:** dos luces arriba, más color a la derecha y sombra abajo, en los tonos de cada marca. Es igual en claro y en oscuro. La receta y los tonos están en [`logos-de-empresas.txt`](logos-de-empresas.txt) y [`logos-de-bancos.txt`](logos-de-bancos.txt).
- **Completo,** el original de Finko. **Sencillo,** para celulares limitados: un degradado con los mismos tonos y sin sombra. El diseño completo manda, y de ahí se adapta a cada celular.
- **Del mismo peso:** el dibujo ocupa el área de un cuadro de 12,6 dentro de uno de 24, sin pasar de 17,4 de ancho ni de 13 de alto. En un cuadro de 54 son 28, 39 y 29.
- **Centrados a la vista:** primero según los bordes de su dibujo, no de su archivo. Si el dibujo pesa más de un lado, se corre hasta que se vea en el centro. Ya vienen corridos ocho, entre 1,4 y 2,7 px en un cuadro de 54: Apple Music y Nequi, a la izquierda; Starlink, a la derecha; Apple, iCloud y PlayStation, hacia arriba; Deezer y Banco Popular, hacia abajo. Las palabras no se corren: el ojo las lee por sus bordes.
- **Los 53 ya están medidos.** Para uno nuevo, se corre el promedio entre el centro de su tinta y el de su silueta, solo si los dos caen al mismo lado y se alejan: más de 0,6 la tinta y de 0,5 la silueta, sobre 24.
- **El dibujo blanco** lleva el plateado de los íconos, de #FFFFFF a #B9BFBC, y no lleva sombra. La forma y los demás colores de la marca no cambian.
- **Tres dibujos nuevos:** McAfee, en blanco y con el doblez gris de su escudo; DirecTV y Duolingo, los que hizo el usuario. DirecTV, a la medida de los demás; Duolingo llena el cuadro.
- **Ningún logo va en un cuadro dentro de otro.** Pasaba con DirecTV.
- **Las esquinas** siguen las tablas de esta página. Un logo solo va en un cuadro, con las cuatro iguales.
- **No cambian** las casillas de "¿Dónde tienes tu dinero?": ahí el logo va suelto, sobre su color.

**Al programar:**

1. Contradice dos reglas del [README de los logos](../../../assets/svg/README.md), sección 6: la medida (BR.7b, hoy 16 y 20) y "cero sombras y brillos" (6b, del [ADR 025](../../DECISIONS/025-logotipos-de-marca-y-tejas.md) D5). Va en un ADR nuevo, y esa sección se corrige.
2. Las luces, la sombra y el plateado los pone la app. Los archivos de `assets/svg/logos/` conservan el dibujo oficial: solo cambia su medida. Tres se reemplazan por los nuevos: McAfee, DirecTV y Duolingo. A Disney+ se le quita su fondo. Si una marca objeta, se le quita el efecto sin tocar su archivo.
3. Las que no tienen logo llevan sus iniciales sobre el mismo cuadro. Los tonos de una marca nueva, en OKLCH: la luz sube 0,15 la claridad, sin pasar de 0,94, y si la marca es muy oscura, 0,27; el fondo la baja al 82 % y la sombra, al 50 %. En los amarillos, esas dos giran 11 grados hacia el naranja, para que no se vean verdes.
4. Cuándo sale la versión sencilla lo define quien mide la rapidez en celulares limitados. En el navegador de pruebas, no en un celular, pintar los 53 toma 17 ms con la completa y 6 con la sencilla.

### En una cuadrícula

Aprobado por el usuario el 2026-12-24. **Reemplaza el tablero de ajedrez,** que se veía mezclado. Vale para logos y para íconos: cada grupo forma una sola figura, como las fichas. Se ve en [la imagen de los logos](#parejos-centrados-y-con-brillo).

**Cuántos van en cada renglón** (aprobado el 2026-12-24). El grupo va centrado y ninguno queda solo:

| Logos | Donde caben cuatro nombres | En 320 px o con la letra al 130 % |
|---|---|---|
| 1 a 3 | un renglón | un renglón |
| 4 | 4 | 2, 2 |
| 5 | 3, 2 | 3, 2 |
| 6 | 3, 3 | 3, 3 |
| 7 | 2, 3, 2 | 2, 3, 2 |
| 8 | 4, 4 | 3, 3, 2 |
| 9 | 3, 3, 3 | 3, 3, 3 |
| 10 | 3, 4, 3 | 2, 3, 3, 2 |
| 16 | 4, 4, 4, 4 | 2, 3, 3, 3, 3, 2 |

- **Para otra cantidad:** se prueba de a cuatro y, si no, de a tres. Sirve si los renglones quedan llenos, o si faltan dos: ahí el primero y el último llevan uno menos. Si ninguna sirve, el último lleva uno menos.

| Lugar en el grupo | Forma |
|---|---|
| Las cuatro esquinas del grupo | tres curvas y una punta, hacia el centro |
| El que sobresale a un lado, en un solo renglón | redondo por fuera, en punta hacia adentro |
| Si sobresalen varios renglones seguidos, el primero y el último | tres curvas y una punta, hacia el centro |
| Los demás | las cuatro suaves |
| Un solo renglón: el primero y el último | redondo por fuera, en punta hacia los demás |
| Un grupo de uno | las cuatro suaves |

- **Logo de 54:** la curva mide 20; la punta, 6; la suave, 13. **Ícono de 46:** 16, 6 y 11.
- **Agrupados por tipo,** cada grupo en su tarjeta, a lo ancho y con su título.
- **Un grupo de logos de ocho o más no va completo:** [los más usados primero](#los-más-usados-primero). La tabla de arriba, de ocho en adelante, es para los íconos.
- **Cada servicio, en el grupo de lo que presta** (aprobado el 2026-12-25). Un operador sale en los dos que presta:

| Grupo | Qué lleva |
|---|---|
| Internet y TV del hogar | Claro, Movistar, Tigo, ETB, DirecTV y Starlink |
| Celular | Claro, Movistar, Tigo, ETB, Móvil Éxito, Virgin Mobile y Kalley Móvil |
| Series, películas y fútbol | Diez, [en su orden](#los-más-usados-primero), con Win+ Fútbol |
| Domicilios y viajes | Rappi y Uber |
| Bancos y billeteras | Trece, [en su orden](#los-más-usados-primero), con Mercado Pago y PayPal |

- Música, Inteligencia artificial, Nube, Programas, Videojuegos, Aprender y Servicios públicos quedan igual. Apple no sale en ningún grupo: solo se reconoce al escribirla.
- **Las tarjetas de los grupos también forman una sola figura** (aprobado el 2026-12-25), como las demás casillas: 24 por fuera, 6 por dentro y 4 entre ellas.
- **Una lista con logos son fichas juntas,** no renglones con una línea: 22 por fuera, 5 por dentro y 4 entre ellas. El cuadro de cada logo sigue la tabla de [las listas](#los-logos-también).
- **El nombre va en una sola línea** (aprobado el 2026-12-25). Cada puesto mide 88. Si un nombre pasa de 82, su renglón se abre parejo, al nombre más largo más 16, para que los logos queden a la misma distancia: en YouTube Music y Amazon Music, 112. Los renglones del mismo grupo con igual cantidad se abren igual. Si el renglón no cabe, los puestos se cierran hasta dejar 6 entre un nombre y otro. Un nombre nunca se corta.
- **En dos líneas, solo cuando ni así caben.** Con estos grupos no pasa en ninguno, ni en 320 px con la letra al 130 %.
- **Los nombres más largos van juntos,** en el renglón con menos logos. En Música: Spotify, Apple Music y Deezer; debajo, YouTube Music y Amazon Music. El orden es fijo: no cambia con el teléfono ni con la letra.
- **Tres bancos van con su nombre corto** en la cuadrícula (aprobado el 2026-12-25): Bogotá, Occidente y Popular. El nombre completo sigue sirviendo para buscarlos.
- **"No está aquí"** va al final, en su propia ficha, con el lápiz. Hoy parece un logo más del último grupo.
- **Al programar:** hoy solo salen en el formulario completo, `_gruposPlataforma()` en `modules/dominio/compromisos/views/formularios.js`, que ya agrupa con título ([ADR 185](../../DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D6). Hoy un nombre de dos renglones sube su logo ("YouTube Music"): todos quedan a la misma altura. **Hogar o celular ya se guarda:** es la categoría del gasto fijo, "Internet y TV" o "Celular", y los grupos solo cambian `_GRUPO_MARCAS`. Uber necesita el tag `transporte` en "Suscripciones", dentro de `TAGS_CATEGORIA_AGENDA`, y revisar que un viaje suelto no quede como suscripción. Los nombres cortos de los bancos están en ese mismo archivo. No hay que medir los nombres en el teléfono: basta una cuadrícula centrada con `repeat(n, minmax(max-content, min(W, 100% / n)))` y 3 px a cada lado del nombre. W es 6,8em (88 con la letra de 13) y 8,6em en el renglón de YouTube Music. Si un renglón se sale, pasa a `minmax(0, 1fr)` y sus nombres bajan. Probado en 320, 360, 393 y 430 px, y con la letra al 130 %.

### Los más usados primero

Aprobado por el usuario el 2026-12-25, porque los grupos se sentían muy llenos. En Suscripciones se ven 10 logos al entrar, en vez de 30.

1. **Un grupo de ocho o más** muestra los cinco más usados y una casilla con cuántos faltan: "8 más". Van en dos renglones de tres. Hasta siete, completo: esconder uno o dos no ayuda.
2. **Al tocarla se abre ahí mismo,** siempre de a tres por renglón, para que los cinco primeros no se muevan. "Menos", al final, los recoge. Las puntas se acomodan.
3. **Una página con más de tres grupos** muestra abiertos los dos primeros. Los demás son desplegables: el nombre, debajo lo que traen ("Duolingo y Platzi") y la flecha. Cada uno se abre y se cierra solo.
4. **La casilla** mide lo mismo que un logo, sigue sus puntas y va en tono neutro, con borde y sin brillo. En claro: #EAF0EA, borde #D5DFD6 y flecha #16423A. En oscuro: #26312E, #3A4743 y #CFE3DA. Lleva la flecha hacia abajo, no el +, que es de Registrar.
5. **No dice "Más",** porque así se llama la ventana de la barra.
6. **Un desplegable** mide 52 o más, con el nombre en 15 y lo que trae en 13, en una línea. Forma parte de la misma figura.
7. **Al corregir algo guardado,** si su logo era de los que no se ven, ocupa el quinto puesto. En Deudas, los bancos que la persona ya tiene van primero.

| Grupo | A la vista | Al abrir |
|---|---|---|
| Bancos y billeteras | Nequi, Daviplata, Bancolombia, Davivienda y Nu | BBVA, Bogotá, Popular, AV Villas, Occidente, Lulo Bank, PayPal y Mercado Pago |
| Series, películas y fútbol | Netflix, Disney+, Prime Video, HBO Max y Apple TV+ | Paramount+, Crunchyroll, YouTube, Win+ Fútbol y ViX |

**De dónde sale el orden:**

- **Bancos, por clientes:** Nequi, 27 millones, y Bancolombia, 16 ([Semana](https://www.semana.com/economia/empresas/articulo/con-27-millones-de-usuarios-nequi-ya-supera-a-bancolombia-en-numero-de-clientes-y-se-prepara-para-operar-como-financiera-independiente/202632/), marzo de 2026); Daviplata, 19 ([Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/colombia/daviplata-suma-19-millones-de-clientes-en-colombia-y-alista-nuevas-funciones-para-el-comercio/), julio de 2025); Nu, 5 ([Rankia](https://www.rankia.co/blog/mejores-cdts/3449454-mejores-bancos-colombia), mayo de 2026). Davivienda, 25,3 (noviembre de 2026), sin aclarar cuántos son de Daviplata: va cuarto, como en "¿Dónde tienes tu dinero?".
- **De BBVA a AV Villas,** por el ahorro de las personas ([Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/colombia/nubank-y-banco-caja-social-se-pelean-el-top-4-de-cuentas-de-ahorro-en-colombia/), junio de 2025). De los demás no hay un dato comparable. Mercado Pago cierra porque su nombre es el más largo.
- **Series:** cuota de JustWatch en Colombia ([La República](https://www.larepublica.co/ocio/por-primera-vez-disney-empata-a-netflix-en-cuota-de-mercado-en-el-streaming-4281327), tercer trimestre de 2025, y [Agencia PI](https://www.agenciapi.co/noticia/estilo-de-vida/apple-tv-lidera-el-crecimiento-del-streaming-en-colombia), primer semestre de 2026). No mide YouTube pagado ni Win+.

**Scotiabank Colpatria sale de las opciones.** [Se fue de Colombia](https://www.infobae.com/colombia/2026/04/15/importante-banco-colombiano-se-despide-del-pais-tras-casi-70-anos-asi-anuncio-su-salida-en-redes-sociales/), pasó a llamarse DAVIbank y [sus clientes pasaron a Davivienda](https://www.elcolombiano.com/negocios/clientes-davibank-pasaron-a-davivienda-integracion-novedades-MA43254080) el 1 de noviembre de 2026. Quien ya tenga esa cuenta o esa deuda la conserva, con su logo.

**Falta Banco Caja Social,** cuarto en ahorro: Finko no lo tiene ni hay logo.

**Al programar** (con Fijos):

- La casilla y los desplegables son botones con `aria-expanded`. Al abrir, el foco se queda en su lugar; al recoger, vuelve a la casilla.
- El orden va en un solo lugar, junto a `MARCAS` y `BANCOS_CO`, en `modules/core/constants.js`.
- Scotiabank Colpatria conserva su registro en `BANCOS_CO`, para leer lo guardado. Solo sale de las listas donde se escoge: `OTROS_LUGARES` (`modules/ui/lugares.js`) y la entidad de una deuda (`modules/dominio/compromisos/views/formularios.js`).
- **Se ve** en [la imagen de los logos](#parejos-centrados-y-con-brillo). Probado en 320, 360, 393 y 430 px, con la letra normal y al 130 %, en claro y en oscuro: ningún nombre se corta, baja ni se toca con otro.

## Las casillas de marcar

Aprobado por el usuario el 2026-12-24. La punta de la casilla casi tocaba la esquina redonda de su ficha. Ahora siguen la misma tabla de los íconos, según cuántas hay. A la derecha de la ficha van en espejo.

![Las casillas de marcar](casillas-de-marcar.jpg)

La curva redonda mide 10 y la punta, 4. En el mismo orden:

| Lugar en el grupo | A la izquierda | A la derecha |
|---|---|---|
| La primera | 10 4 10 4 | 4 10 4 10 |
| La última | 4 10 4 10 | 10 4 10 4 |
| Tres: la del centro | 4 10 10 4 | 10 4 4 10 |
| Cuatro o más: la segunda | 4 10 10 10 | 10 4 10 10 |
| Cuatro o más: la penúltima | 10 10 10 4 | 10 10 4 10 |
| Cinco o más: las que van entre esas dos | 7 7 7 7 | 7 7 7 7 |
| Una sola, como "Acepto los términos" | 10 4 4 10 | 4 10 10 4 |

- **Lo demás no cambia de una a otra:** mide de 26 a 28, con el mismo borde y el mismo ✓. Así se reconoce siempre que es para marcar.
- Se voltea el cuadro, no el ✓. Si una opción entra o sale, las formas se acomodan de nuevo.
- **Al programar:** el lector de pantalla sigue diciendo si se escoge una (`radio`) o varias (`checkbox`). Hoy la app usa círculo y cuadro en los filtros de Movimientos (`.mov-caja`, en `styles/identidad.css`): pasan a esta forma.

## Las casillas de "¿Dónde tienes tu dinero?"

El usuario escogió el 2026-12-24 los logos grandes con el color de fondo del logo, para que no quede espacio en blanco. **Falta dibujarlo en Claude Design:** va en [`dia-a-dia.md`](../dia-a-dia.md). Así se ve, con lo que sale al tocar "Otro lugar":

![¿Dónde tienes tu dinero?](donde-tienes-tu-dinero.jpg)

| Lugar | Fondo de la casilla | Nombre | Logo |
|---|---|---|---|
| Nequi | #3A1040 a #1F0020 | blanco | solo el dibujo: la N blanca y su punto #FE0086 |
| Daviplata | rojo #F5001A, con las puntas rosadas de su logo | blanco | solo el dibujo, en blanco |
| Bancolombia | #FFE23D a #FFD400 | oscuro | solo el dibujo, en #1D1A14 |
| Davivienda | #D8101B a #880412 | blanco | solo el dibujo, en blanco |
| Efectivo | #1BA852 a #159447 | blanco | solo el dibujo, en blanco |
| Otro lugar | el tono neutro de hoy | el de siempre | el + |

- **Tamaño:** el logo mide 100 al empezar (80 en 320 px) y 60 después de escoger el primero. Las casillas no crecen.
- **Para que el nombre se lea,** el fondo de Daviplata y el de Efectivo se oscurecen hacia abajo, hasta un 24 %. En claro y en oscuro son iguales.
- **Ningún logo va en un cuadro** (regla del usuario, 2026-12-24). En amarillo, las tres franjas de Bancolombia van en un solo tono, porque la amarilla no se vería. El banco también usa su logo en negro ([su página](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/nuevo-logo-bancolombia)).
- **Los archivos** ya están en `assets/svg/logos/bancos/`. Sin su fondo, para Claude Design: [`logos-de-bancos.txt`](logos-de-bancos.txt).
- **El tamaño grande es solo de esta pantalla.** Donde el logo va junto a una cifra, como en "¿Con qué pagaste?", sigue pequeño, con el mismo color y [la forma de las listas](#los-logos-también).

### Al tocar "Otro lugar"

**Aprobado por el usuario el 2026-12-24.** Hoy solo pide el nombre y cuánto hay, aunque Finko ya conoce ocho bancos más y tiene sus logos. Con el cambio sube una hoja, "¿En qué otro lugar?":

| Lugar | Fondo de la casilla |
|---|---|
| Nu | #8F1BDE a #6C05B0 |
| BBVA | #0A20AE a #000F73 |
| Banco de Bogotá | #0A458F a #00295C |
| Banco Popular | #176579 a #0B3F4D |
| AV Villas | #EC1B30 a #D51226, más oscuro hacia abajo |
| Banco de Occidente | #002D70 a #0654CA |
| Lulo Bank | #2B3450 a #1A2032 |
| PayPal (propuesta de Claude) | #0A3FB0 a #002991 |
| Mercado Pago (propuesta de Claude) | #007AA5 a #005B7D |
| Otro: escribe el nombre | ficha blanca a lo ancho, con un lápiz |

- **El orden** es el de [los más usados](#los-más-usados-primero), desde el 2026-12-25. Acá van todos: "Otro lugar" ya es el que los abre. Scotiabank Colpatria salió.
- **Todos los nombres van en blanco,** con el logo de 56 y sin cuadro. En un teléfono angosto el nombre baja de renglón.
- **Al escoger un banco,** solo se pregunta cuánto hay. "Otro: escribe el nombre" abre lo de hoy: cómo se llama y cuánto hay.
- **Los que ya se usaron** no salen en la hoja. "Otro lugar" se puede tocar varias veces.
- **Mercado Pago y PayPal** entran con los bancos (aprobado el 2026-12-25). Se anotan en pesos, como las demás: el saldo en dólares de PayPal es otra tarea (propuesta de Claude). Hay que agregarlos a `BANCOS_CO`, con clase `billetera`, y a `LUGARES`.
- **Al programar:** `LUGARES`, `leerBorrador()` y `cuentaDelLugar()`, en `modules/ui/lugares.js`. La cuenta se guarda con su banco de `BANCOS_CO` (Nu es `Nubank`; BBVA, `BBVA Colombia`; AV Villas, `Banco AV Villas`), y no como `Otro`. Así Mis cuentas muestra su logo.

## Valores

- **Letra:** Onest, una sola, de 400 a 800. Licencia abierta (OFL). La del lienzo pesa 19 KB y le falta el signo €.
- **Los nombres de abajo** son los del lienzo. En la app son tokens `var(--fk-*)`.
- `--z` es el tamaño de letra del teléfono y `--w`, el ancho: solo sirven para las pruebas del lienzo.

```css
.fk{
  --gris:#2A364B;
  --azul:#0E34B9}
.fk.claro{
  --riel:rgba(255,255,255,.55);
  --piso:#F4F6F2;
  --hoja:#FFFFFF;
  --tx:#17201D;
  --ap:#55615B;
  --raya:#E7EAE3;
  --marca:#184E40;
  --sm:#FFFFFF;
  --bot:linear-gradient(180deg,#24705C,#184E40);
  --suave:#E3EEE8;
  --tsuave:#184E40;
  --sombra:0 1px 2px rgba(23,32,29,.05),0 5px 16px rgba(23,32,29,.07);
  --barra:#FFFFFF;
--rojo:#A81D29;
  --rojob:linear-gradient(160deg,#FFEBE6,#FFDDD3);
  --rojoi:linear-gradient(150deg,#CC3A46,#A31B27);
  --ambar:#7A4700;
  --ambari:linear-gradient(150deg,#FDF0CC,#F9DE9C);
  --ambarg:#B97A08;
--turq:#005859;
  --turqi:linear-gradient(150deg,#96D8C7,#6FC2AD);
  --oliva:#444600;
  --olivai:linear-gradient(150deg,#D3D57C,#BBBD57);
  --cielo:#1A7DA9;
  --cieloi:linear-gradient(150deg,#E2F6FE,#BFE7F8);
  --lila:#665CD0;
  --lilai:linear-gradient(150deg,#E6E9FF,#C9CFFF);
  --lilad:linear-gradient(150deg,#6D63D6,#5046B8);
  --cielod:linear-gradient(150deg,#1A7DA9,#0F5E82);
--durazno:#90461F;
  --dur1:linear-gradient(155deg,#FFCB9F,#FDAE73);
  --dur2:linear-gradient(155deg,#FFE3CD,#FFD0AC);
  --dur3:linear-gradient(155deg,#FCEEE2,#F8DFCC);
  --durb:linear-gradient(0deg,#B4581F,#D9772F);
  --duri:linear-gradient(150deg,#A9572A,#813B17);
  --duts:#6B2F0E;
  --dutb:#FFDBBF;
--menta:linear-gradient(155deg,#EBF7F0,#D3ECDE);
  --mentat:#1B6A51;
  --mentai:linear-gradient(150deg,#23805F,#175A45);
  --mentab:#BFE1CF;
  --tapai:linear-gradient(170deg,#1F7A5A 0%,#0F4335 100%);
  --tapad:linear-gradient(170deg,#AE4F1A 0%,#682A0C 100%);
  --libre:linear-gradient(90deg,#FFDA6B,#F3BC3A);
  --fondo:linear-gradient(90deg,#B9F2C9,#8FE0AC);
  --llena:linear-gradient(90deg,#24705C,#184E40);
  --cafeb:#EFE4D2;
  --cafe:#4D2800}
.fk.oscuro{
  --riel:rgba(0,0,0,.35);
  --gris:#A8B4C5;
  --azul:#9DB4FA;
  --piso:#111816;
  --hoja:#1C2422;
  --tx:#EEF3F0;
  --ap:#AAB5B0;
  --raya:#2E3835;
  --marca:#5BDCB0;
  --sm:#0D1F19;
  --bot:linear-gradient(180deg,#4BE0AE,#2BD49A);
  --suave:#24382F;
  --tsuave:#A9E8CF;
  --sombra:0 1px 2px rgba(0,0,0,.25),0 5px 16px rgba(0,0,0,.22);
  --barra:#232D2A;
--rojo:#FFB0AA;
  --rojob:linear-gradient(160deg,#4A2022,#3A181A);
  --rojoi:linear-gradient(150deg,#C23A46,#8E1F2B);
  --ambar:#FFD27A;
  --ambari:linear-gradient(150deg,#574815,#40340C);
  --ambarg:#D9A03A;
--turq:#43E0CC;
  --turqi:linear-gradient(150deg,#005C62,#003F44);
  --oliva:#C3D891;
  --olivai:linear-gradient(150deg,#304D0A,#1E3600);
  --cielo:#B9F2FF;
  --cieloi:linear-gradient(150deg,#0A7894,#035A70);
  --lila:#D6CEFF;
  --lilai:linear-gradient(150deg,#5566B8,#3F4F98);
  --lilad:linear-gradient(150deg,#DDD6FF,#BFB4FA);
  --cielod:linear-gradient(150deg,#C6F5FF,#94DDF0);
--durazno:#F49938;
  --dur1:linear-gradient(155deg,#8A4B0B,#693700);
  --dur2:linear-gradient(155deg,#55300E,#432408);
  --dur3:linear-gradient(155deg,#3D2A1A,#312114);
  --durb:linear-gradient(0deg,#D9772F,#F9AE5C);
  --duri:linear-gradient(150deg,#FBB366,#E98A28);
  --duts:#FFD3AE;
  --dutb:#6E3E14;
--menta:linear-gradient(155deg,#22392F,#1A2D26);
  --mentat:#8FE3C0;
  --mentai:linear-gradient(150deg,#23805F,#175A45);
  --mentab:#335546;
  --tapai:linear-gradient(170deg,#1B5243 0%,#0E2F27 100%);
  --tapad:linear-gradient(170deg,#7C3A15 0%,#451C07 100%);
  --libre:linear-gradient(90deg,#FFDA6B,#F3BC3A);
  --fondo:linear-gradient(90deg,#A5E3BE,#79CB9B);
  --llena:linear-gradient(90deg,#4BE0AE,#2BD49A);
  --cafeb:#3F3118;
  --cafe:#EBCFAE}
.fk *{box-sizing:border-box}
.fk button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;transition:transform .12s ease-out,opacity .12s ease-out}
.fk button:active{transform:translateY(1px) scale(.96);opacity:.9}
.fk button:focus-visible{outline:3px solid #5B95F0;outline-offset:2px}
.fk .cf{letter-spacing:-.03em;white-space:nowrap}
.fk .tapa{position:relative;overflow:hidden;color:#FFFFFF;padding-bottom:58px}
.fk .tapa>*{position:relative}
.fk .tapa>i{position:absolute;background:rgba(255,255,255,.07)}
.fk .sube{position:relative;margin-top:-40px;border-radius:40px 40px 0 0;background:var(--piso);animation:fksube .3s cubic-bezier(.2,.8,.2,1)}
.fk .hoja{background:var(--hoja);border-radius:26px 10px 26px 10px;box-shadow:var(--sombra);animation:fkentra .25s cubic-bezier(.2,.8,.2,1)}
.fk .h{margin:0;font-size:calc(var(--z)*21px);line-height:1.2;font-weight:700;letter-spacing:-.025em;text-wrap:balance}
.fk .t1{display:block;font-size:calc(var(--z)*16px);line-height:1.3;font-weight:600;text-wrap:balance}
.fk .t2{display:block;font-size:calc(var(--z)*15px);line-height:1.35;color:var(--ap);text-wrap:pretty}
.fk .rd{width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.16);color:#FFFFFF;display:flex;align-items:center;justify-content:center;flex:none}
.fk .ic{width:46px;height:46px;border-radius:16px 6px 16px 6px;display:flex;align-items:center;justify-content:center;flex:none}
.fk .bt{min-height:48px;padding:6px 20px;border-radius:999px;background:var(--bot);color:var(--sm);font-size:calc(var(--z)*16px);line-height:1.2;font-weight:600;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;flex:none}
.fk .bs{background:var(--suave);color:var(--tsuave);min-height:44px;padding:6px 18px}
.fk .tl{min-height:44px;min-width:44px;font-size:calc(var(--z)*16px);font-weight:600;white-space:nowrap;display:inline-flex;align-items:center;gap:2px;flex:none}
.fk .par{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}
.fk .par>.cf{flex:999 0 auto}
.fk .par>.bt{flex:1 0 auto}
.fk .con{display:flex;align-items:center;gap:12px}
.fk .fila{width:100%;min-height:62px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;padding:9px 0}
.fk .fila>.par{min-width:0;gap:2px 10px}
.fk .fila>.par>span:first-child{flex:1 1 calc(var(--z)*var(--b,122px));min-width:0}
.fk .fila+.fila{border-top:1px solid var(--raya)}
.fk .lg{display:block;flex:none;background:#FFFFFF;border-radius:13px 5px 13px 5px;box-shadow:0 0 0 1px rgba(23,32,29,.08)}
.fk .cb{padding:0 2px 0 6px;min-height:44px;gap:4px}
.fk .cb>.cf{flex:none;margin-left:auto}
.fk .con2{position:relative;display:block;flex:none;width:44px;height:44px}
.fk .con2>.ic{width:42px;height:42px}
.fk .con2>img{position:absolute;right:-5px;bottom:-4px;width:20px;height:20px;border-radius:8px 3px 8px 3px;background:#FFFFFF;box-shadow:0 0 0 2px var(--hoja)}
.fk .pza{border-radius:22px 9px 22px 9px;padding:10px 14px;display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0}
.fk .tb{flex:1 1 auto;min-height:60px;min-width:44px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;font-size:min(calc(var(--z)*13px),calc(var(--w)*.048));font-weight:500;color:var(--ap);white-space:nowrap}
@keyframes fksube{from{transform:translateY(40px)}}
@keyframes fkentra{from{transform:translateY(12px);opacity:0}}
.fk .quieta{animation:none}
@media (prefers-reduced-motion: reduce){.fk .sube,.fk .hoja{animation:none}.fk button{transition:none}.fk button:active{transform:none;opacity:1}}
```
