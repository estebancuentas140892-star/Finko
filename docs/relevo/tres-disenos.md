# Pedido a Claude Design: tres diseños para elegir

> Revisado: 2026-12-24. **Estado: pedido el 2026-12-24, falta ver lo dibujado.** Va en una conversación aparte y en su propio lienzo, así que no espera a los demás pedidos.
> **Alcance, decidido por el usuario (2026-12-24):** una muestra, no todas las secciones. Son Inicio y Día a día, porque una alerta y la otra guarda el historial: con las dos se imagina el resto.
> **Qué toca:** solo cómo se ve Finko ([DISENO](../DISENO.md), sección 5). Qué hace cada sección, los textos y los datos no cambian. Hasta que el usuario elija, manda lo aprobado.
> **Si elige uno:** se escribe un ADR que cambia el [285](../DECISIONS/285-el-aspecto-del-telefono.md) y, si aplica, el [272](../DECISIONS/272-un-color-para-cada-parte.md). Los pedidos sin dibujar se hacen ya con ese estilo.
> **De dónde salen los límites:** abrir en 1,1 s ([ADR 294](../DECISIONS/294-los-archivos-se-juntan-al-publicar.md)), la lista prohibida y los 25 KB de dibujos ([ADR 033](../DECISIONS/033-direccion-visual-premium.md)), y las dos letras de hoy, que pesan 76 KB. Al programar el elegido se mide con `pnpm perf:fluidez` antes y después.

```
Quiero ver tres diseños para Finko, totalmente diferentes entre sí y con el nivel de una neofintech. Es una muestra para comparar y elegir uno: solo dos pantallas por diseño, y la app todavía no cambia. Escríbeme en español sencillo.

ANTES DE DIBUJAR
- Crea un lienzo nuevo, "Finko · Tres diseños". No edites "Finko · Rediseño": https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
- De "Finko · Rediseño", lee completa la página "Contexto" (en Sistema Finko) y mira "Inicio · Pantalla principal" y "Día a día · Pantalla principal". De ahí salen los textos y los datos de Laura. No inventes otros.
- Si no puedes abrirlo, dímelo y detente.

QUÉ ES FINKO Y QUÉ NO CAMBIA
Una app gratis para que cualquier persona en Colombia entienda su dinero, sobre todo quien no sabe de finanzas. Se usa en el celular, también sin internet.
- Inicio alerta: muestra lo importante y lo que hay que resolver.
- Cada sección es el historial de lo que se hizo ahí.
- El + del centro es para registrar: se llenan los datos y queda en el historial de su sección.
- De "Contexto" vale todo menos el punto 9, "Cómo se ve". Eso es lo que quiero reinventar.
- Del punto 9 sí se quedan: rojo solo para lo vencido, ámbar para tener cuidado y verde para lo que va bien; claro y oscuro; los logos de los bancos; y Tino, máximo uno por pantalla y con su dibujo original. Si no lo puedes copiar, deja su espacio marcado. No lo redibujes.

LOS TRES DISEÑOS
Cada uno responde distinto a "¿qué manda en la pantalla?".

1. Manda la cifra
- Sin tarjetas ni cajas. Los números son la imagen: enormes, en una letra con carácter. El orden se entiende por el tamaño y el espacio.
- Un solo color de marca, usado poco.
- Se siente seguro, claro y adulto.

2. Mandan el color y la forma
- Cada parte de Finko es una figura propia y grande. Son de tamaños distintos y encajan entre sí: la sección se reconoce por su silueta antes de leer.
- Color en toda la pantalla y letra gruesa y redonda.
- Se siente cercano, alegre y joven. Sin filas de cajas iguales de color plano: eso ya se veía anticuado.

3. Manda el tiempo
- Una sola línea recorre la pantalla: lo vencido, hoy y lo que viene. En Inicio mira hacia adelante; en cada sección, hacia atrás, y ese es el historial.
- Compacto y preciso, con gráficas pequeñas. Pensado primero en oscuro.
- Se siente en control.

Puedes mejorar cada idea si me dices por qué, pero sin acercarla a las otras dos.

QUE DE VERDAD SEAN DIFERENTES
- Entre los tres no se repite ninguna de estas siete cosas: cómo se organiza la pantalla, la letra, los colores, la forma de las piezas, la barra de abajo con su +, cómo es una fila y cómo se ve la cifra principal.
- Haz esta prueba: sin logo y en blanco y negro debo reconocer cuál es cuál. Si dos se parecen, rehaz uno.
- Ninguno puede ser el diseño de hoy con otros colores (portada con degradado y una hoja clara y curva encima).
- Evita lo que ya hacen todas: negro con verde neón, degradado de morado a azul, vidrio borroso, tarjetas flotando en 3D y fondo crema con letra de periódico.
- Que no se confunda con Nu, Nequi, Daviplata, Bancolombia ni Davivienda.
- Los tres igual de terminados, ninguno de relleno.

QUE NO PONGA LENTA LA APP
Finko abre en cerca de 1 segundo en un Android lento y debe seguir así. Si una idea no cumple esto, cámbiala:
- Todo se puede hacer con HTML y CSS sencillos. Sin librerías, videos, 3D, fotos ni texturas de fondo.
- Letras: máximo dos por diseño, gratuitas y de licencia abierta, de 80 KB entre las dos. Reemplazan a las de hoy, no se suman.
- Dibujos nuevos: vectores simples, máximo 25 KB por diseño.
- Degradados: máximo uno por pantalla, de dos colores y quieto.
- Sombras: pocas y pequeñas, nunca en las filas de una lista.
- Prohibido: vidrio, desenfoques, brillos, capas que mezclan colores y fondos que se mueven.
- Movimiento: solo al tocar o al entrar, una vez y en máximo 0,3 segundos. Las piezas solo se mueven, crecen o aparecen. Nada se anima al deslizar ni queda en bucle.
- Una fila de lista es ícono o logo, nombre, detalle y valor. Piensa en alguien con 3.000 gastos.

QUÉ DIBUJAR
Solo dos pantallas por diseño, seis en total, con Laura en Intermedio y en 393 px:
1. Inicio completo, con todo lo que tiene hoy y en el mismo orden.
2. Día a día, con su historial. Muestra cómo se verían las demás secciones.
En las dos se ve la barra de abajo con el +. A Laura no le alcanza para sus pagos: es a propósito, para ver cómo se porta cada diseño en un mal momento.
No dibujes otras secciones, formularios ni tamaños. Eso va después, solo del que yo elija. Pero cada diseño debe poder verse en claro y en oscuro, en 320 px y con la letra al 130 %: si algo no serviría ahí, dímelo.

Y una página "Comparar":
- El Inicio de hoy y los tres nuevos, uno al lado del otro y del mismo tamaño.
- Una tabla: qué se siente, a quién le sirve más, qué tan fácil es para quien no sabe de finanzas, cuánto pesan sus letras y dibujos, qué es lo más pesado de dibujar con su versión liviana, y cuánto cambia frente a la app de hoy.
- Una línea por diseño: qué cambiaría en Principiante y en Avanzado.

AL TERMINAR
- Revisa que ninguna palabra se parta ni una cifra se corte, que lo que se toca mida al menos 44 px, y el contraste: 4,5 a 1 en textos y 3 a 1 en gráficas.
- Las cuentas son las mismas en los tres: disponible $3.307.500, libre $907.500 y fondo $2.400.000.
- Dime cuál recomiendas y por qué, y qué regla de "Contexto" rompería cada uno.
- Detente ahí y espera a que yo elija.
```
