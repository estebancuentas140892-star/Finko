# Los íconos propios de Finko

> Revisado: 2026-12-26. **Estado: en diseño, nada en la app.** Los dibuja el usuario en Illustrator; los originales están en su computador, no en el repositorio.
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
|  | Antojos | `#c38464` | `#fabe9f` |
| Transporte | Bus, taxi y apps | `#1998cb` | `#7bd1fd` |
|  | Carro | `#1e59cd` | `#6b9efe` |
|  | Moto | `#16426b` | `#5c84ad` |
| Casa y familia | Hogar | `#78204f` | `#bd688f` |
|  | Familia | `#d13d91` | `#fd93c7` |
|  | Mascotas | `#8a5e80` | `#c79bbc` |
| Salud y cuidado | Salud | `#067974` | `#5ab8b2` |
|  | Cuidado personal | `#029e72` | `#6ed8ad` |
| Estudio y gustos | Educación | `#4527b9` | `#7e77fa` |
|  | Entretenimiento | `#8b46df` | `#be9afd` |
|  | Ropa | `#842b98` | `#c474d6` |
|  | Tecnología | `#8784d5` | `#c1c1fe` |
| Otros | Otros | `#5b5f5b` | `#999d99` |

## La forma escogida (2026-12-26)

**Metal del color de su categoría, sin fondo.** La misma regla de la barra: la figura va llena y las líneas son huecos que dejan ver lo que hay detrás.

- **Brillo:** un degradado a 135 grados, de claro a oscuro, con una franja más clara en el 58 %.
- **En claro y en oscuro,** sale del tono de la tabla, aclarado al empezar (26 % de blanco) y oscurecido al final (30 % de negro en claro, 16 % en oscuro).
- El color va solo en el ícono y en su barra. El fondo de "En qué se va" queda neutro.
- **En una lista, las puntas cambian según su lugar** (escogido el 2026-12-26): el primero, los del medio y el último, con las medidas de `styles/aspecto.css` (sección 1b). El dibujo no se voltea: solo se redondean sus esquinas. En "En qué se va" también.
- **Se descartaron:** que cada ícono conserve siempre su propia silueta; el color con las líneas en plata (en oscuro se apaga) y la plata sobre un cuadro (el dibujo sale más pequeño).

## Cómo dibujarlos

- Mesa de 428 por 428. La figura llega hasta el borde, sin el marco blanco y **con las cuatro esquinas rectas:** la app las redondea según el lugar.
- **Nada importante en las esquinas:** la curva más grande se come unos 45 en diagonal, y empieza a 150 de la esquina sobre cada borde.
- **Líneas de 20 o más;** en los cuatro de la barra, de 33 o más. Más delgadas, se cierran en el teléfono.
- Sin letras, brillos ni degradados. Lo importante, lejos de la esquina de abajo a la derecha: ahí va el logo del banco.

| Dibujo | Ajuste |
|---|---|
| Pizza | La masa hasta las esquinas. Separar más el pedazo, menos puntos, sin hilos de queso |
| Claqueta | Abrirla un poco más, sin la cinta de atrás |
| Mercado | Sin destellos, la fruta más grande |
| Casa | La mitad de las tejas |
| Carro | Sin limpiaparabrisas ni espejo. Las luces de abajo, más arriba y al centro |
| Moto | Es un casco: que se note más la visera y que las rejillas de la quijada suban, porque el logo del banco las tapa |
| Birrete | Que la borla no toque el borde |
| Café y salud | Subir el grano y la cruz |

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

**Cuándo:** junto con los íconos, después de Día a día y de unir el PR 150, que toca esas mismas listas. Así cada una estrena su dibujo y los gastos se acomodan una sola vez.

**Al programarlo:** subir la versión de los datos, un ADR nuevo que cambie el [185](../DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) (D3), y revisar que Análisis y Límites sumen igual. Se toca `constants.js`, `storage.js` y `documentos/` (`dictado.js`, `mensajes.js`, `logic.js`). Confirmar otra vez lo de los peajes.

## Lo que falta

- **Dibujos de Día a día:** Antojos, Mascotas, Cuidado personal, Familia, Tecnología y Otros.
- **Los finales de la barra:** Inicio, Gastos, Ahorro y Más, con pocos detalles y línea gruesa.
- **Por definir:** el color de las categorías que crea cada persona y de las que solo están en Fijos.

## Qué cambia de lo ya decidido

| Dónde | Hoy | Con esto |
|---|---|---|
| [ADR 023](../DECISIONS/023-lenguaje-de-iconografia-propio.md) | Íconos de línea con un punto | Figuras llenas |
| [ADR 276](../DECISIONS/276-dia-a-dia-por-piezas.md) | Descartó un color por categoría | Un tono por categoría, dentro de cinco familias, solo en el ícono y su barra |
| [ADR 301](../DECISIONS/301-el-estilo-nuevo.md) | Las puntas cambian en el cuadro de color, nunca en el dibujo (D2) | Sin cuadro, las puntas cambian en el dibujo mismo. Las medidas quedan igual |
| [ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md), D3 | Íconos en línea; descartó el relleno y una luz fuerte | Llenos, con una luz fija y suave |

- **Al programarlo:** las categorías salen también en Inicio, el +, Fijos, Límites, Movimientos y Análisis. Van todas juntas, para no mezclar dos estilos, y después de unir el PR 150, que toca esas listas.
