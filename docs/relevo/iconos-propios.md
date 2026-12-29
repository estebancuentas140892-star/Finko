# Los íconos propios de Finko

> **2026-12-29: los reemplaza una sola familia nueva** ([ADR 396](../DECISIONS/396-una-sola-familia-de-iconos.md), [en qué va](iconos-una-familia/README.md)). Siguen en la app hasta que estén todos los nuevos. Los colores de abajo siguen valiendo.

> Revisado: 2026-12-27. **Estado: en la app, la barra ([ADR 318](../DECISIONS/318-la-barra-con-los-iconos-llenos.md)) y las categorías ([ADR 319](../DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md)), con el metal de los bancos y líneas negras ([ADR 322](../DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md)). Faltan dibujos.** Los dibuja el usuario en Illustrator; los originales están en su computador, no en el repositorio.
> **Para qué:** que Finko tenga una identidad propia. El cuadro completo es el objeto: la camisa, el bus, la taza.

## Lo que escogió el usuario (2026-12-26)

- **Un tono propio para cada categoría, dentro de su familia.** Se descartaron un solo color por familia (Moto y Carro no se diferenciaban) y un color distinto para cada una (17 colores sin orden, y Mercado en verde, que quiere decir que algo va bien).
- **El color nunca va solo:** con daltonismo varios tonos se parecen, así que siempre llevan su dibujo y su nombre.
- **La barra de abajo, con todos los íconos llenos:** plateados, y dorado con luz el de la ventana abierta. El recibo es Gastos y el frasco, Ahorro.
- **Los de las categorías, llenos también.** Que se vea la silueta de cada dibujo: el pedazo suelto de la pizza y la abertura de la claqueta.

| Familia | Categoría | En claro | En oscuro |
|---|---|---|---|
| Comida | Mercado | `#ce6404` | `#fea975` |
|  | Restaurantes | `#a55027` | `#e4916d` |
|  | Café | `#603a23` | `#a27c65` |
|  | Antojos | `#aa7c41` | `#efd395` |
| Transporte | Bus, taxi y apps | `#1998cb` | `#7bd1fd` |
|  | Carro | `#1e59cd` | `#6b9efe` |
|  | Moto | `#16426b` | `#5c84ad` |
| Casa y familia | Hogar | `#78204f` | `#bd688f` |
|  | Familia | `#d13d91` | `#fd93c7` |
|  | Mascotas | `#8a5e80` | `#b586b0` |
| Salud y cuidado | Salud | `#067974` | `#5ab8b2` |
|  | Cuidado personal | `#029e72` | `#6ed8ad` |
| Estudio y gustos | Educación | `#4527b9` | `#7e77fa` |
|  | Entretenimiento | `#8b46df` | `#be9afd` |
|  | Ropa | `#842b98` | `#c474d6` |
|  | Tecnología | `#8784d5` | `#c1c1fe` |
| Otros | Otros | `#5b5f5b` | `#999d99` |

## La forma escogida (2026-12-26)

**El metal de los bancos en el color de su categoría, con las líneas en negro y un filo de luz.** Igual en claro y en oscuro. El usuario lo escogió entre cuatro: vivo, casi sin sombra.

- **Sale del tono "En oscuro" de la tabla,** el más claro. El otro es el de las barras en el tema claro.
- **Lo que el dibujo deja vacío por fuera** (la pizza, la claqueta) sigue vacío.
- **Con grosor, como la barra de abajo** (escogido el 2026-12-27, [ADR 353](../DECISIONS/353-las-categorias-con-grosor.md)): un canto hondo de su propio color.
- El color va solo en el ícono y en su barra. El fondo de "En qué se va" queda neutro.
- **En una lista, las puntas cambian según su lugar** (escogido el 2026-12-26): el primero, los del medio y el último, con las medidas de `styles/aspecto.css` (sección 1b). El dibujo no se voltea: solo se redondean sus esquinas. En "En qué se va" también.
- **Se descartaron:** las líneas como huecos (en claro, Mascotas parecía un negativo), el fondo negro y el plateado; que cada ícono conserve siempre su propia silueta; el color con las líneas en plata (en oscuro se apaga) y la plata sobre un cuadro (el dibujo sale más pequeño).

## Cómo dibujarlos

**Los dibujos del usuario se usan tal como los hizo** (2026-12-26). No se simplifican ni se rehacen: si algo no se lee en pequeño, se le dice y él lo ajusta. Las medidas y los ajustes de abajo son consejos para él.

- Mesa de 428 por 428. La figura llega hasta el borde, sin el marco blanco y **con las cuatro esquinas rectas:** la app las redondea según el lugar.
- **Nada importante en las esquinas:** la curva más grande se come unos 45 en diagonal, y empieza a 150 de la esquina sobre cada borde.
- **Líneas de 20 o más;** en los cuatro de la barra, de 33 o más. Más delgadas, se cierran en el teléfono.
- Sin letras, brillos ni degradados. Lo importante, lejos de la esquina de abajo a la derecha: ahí va el logo del banco.

| Dibujo | Ajuste |
|---|---|
| Claqueta | Abrirla un poco más, sin la cinta de atrás |
| Casa | La mitad de las tejas |
| Carro | Sin limpiaparabrisas ni espejo. Las luces de abajo, más arriba y al centro |
| Moto | Es un casco: que se note más la visera y que las rejillas de la quijada suban, porque el logo del banco las tapa |
| Birrete | Que la borla no toque el borde |
| Café | Subir el grano |

## Moto y Carro, cada uno por su lado

**Decidido por el usuario (2026-12-26):** se separan. Mucha gente de pocos recursos anda en moto, y la siente más suya con su propia categoría que en "Carro o moto". El cómo lo dejó en manos de Claude, con lo más fácil de entender.

**Cómo queda:**

1. **Dos categorías en Transporte,** siempre a la vista y en este orden: Bus, taxi y apps; Moto; Carro. Moto va primero porque en Colombia hay más motos que carros. No se pregunta antes qué tiene la persona: al escoger, lo dice.
2. **Los detalles:**

| Detalle | Moto | Carro |
|---|---|---|
| Gasolina, Taller y repuestos, SOAT y tecnomecánica, Parqueadero, Lavado | sí | sí |
| Casco y equipo (casco, impermeable, guantes) | sí, nuevo | no |
| Peajes | no: las motos no pagan peaje | sí |

3. **Voz, foto y mensaje del banco:**
   - "La moto", "casco" o "impermeable de la moto" van a Moto. "El carro" o "peaje", a Carro.
   - "Gasolina" a secas va a la que la persona ya usa.
   - Si usa las dos, o todavía ninguna, Finko deja escoger entre Moto y Carro y no adivina.
   - "Mototaxi" sigue en Bus, taxi y apps.
4. **Lo ya anotado en "Carro o moto":** una sola pregunta, "¿De qué son estos gastos?", con Moto, Carro o De los dos.
   - Con una, pasan los gastos y su límite. Un peaje que pase a Moto conserva su nombre y su valor, sin ese detalle.
   - Con las dos, lo anterior y su límite quedan como están, y el límite sigue contando Moto y Carro hasta que la persona lo separe.
   - Mientras no conteste, nada cambia ni se pierde.
5. **No cambia:** "Vehículo" en Deudas y Metas, ni "Parqueadero" en Fijos.

**Se descartó** esconder la que no se usa: quien compra una moto no la encontraría.

## Si se retoma el PR 150 (Fijos y los bancos)

Queda en pausa y toca los mismos archivos. Al traer `main`:

- `modules/core/constants.js`: Moto y Carro en las listas de categorías, `CATEGORIA_ICONO` con `p-*`, y `CATEGORIA_AGENDA_ICONO` entero.
- `compromisos/` (`index.js`, `views/formularios.js` y `views/lista.js`): el ícono de una categoría sale de `iconoCategoria()`.
- `ui/mano.js`, `ui/anotar-vista.js` y `ui/anotar-datos.js`: lo que solo dice "gasolina" pasa por `infra/vehiculo.js`.
- `documentos/dictado.js` y `mensajes.js`: las reglas de moto, carro y peaje.
- `styles/dia.css` y `styles/aspecto.css`: el ícono propio va sin cuadro (`.icono-propio`).
- El esquema ya es el v62.

## Lo que falta

- **Dibujos de Día a día:** Antojos, Familia y Otros. Hoy llevan la figura de línea sobre su metal. Al llegar uno, se reemplaza el dibujo de su archivo en `assets/svg/iconos/propios/`, con las líneas en `"#000"`, y se corren `scripts/metal-iconos.js` y `scripts/sync-sprite.py`.
- **El de Más,** para la barra: hoy son tres puntos.
- **Ya están en Más** ([ADR 320](../DECISIONS/320-los-dibujos-propios-en-mas.md)): Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes.
- **Para que los sellos de Inicio también lleven dibujos propios:** Fijos, Deudas, Límites, Reservas, Metas e Inversión.
- **Las 18 que solo están en Fijos** (Arriendo, Servicios públicos, Streaming y demás) llevan desde el SW v1100 su figura de línea sobre el metal ([ADR 323](../DECISIONS/323-los-logos-vivos-y-el-metal-en-fijos.md)). Falta el visto del usuario; si las dibuja, se reemplaza cada archivo.
- **Por definir:** el color de las categorías que crea cada persona.
