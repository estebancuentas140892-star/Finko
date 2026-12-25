# Mensaje a Claude Design: la barra de abajo, "Moneda dorada"

> Revisado: 2026-12-25. **Estado: no pegar todavía.** El usuario aprobó el boceto tal cual, con sus íconos (2026-12-25), y ahora la va a ver en su celular, en una copia de prueba. Se le pasa cuando la confirme y Claude Design termine [`fijos.md`](fijos.md).
> **Se pega con** la imagen `barra-de-abajo`, que se saca de esa copia de prueba.
> **Lo que pidió el usuario** (2026-12-25): que la barra parezca parte del teléfono y no un cuadro encerrado, que los nombres se lean bien, otro botón del centro y que se note de una dónde está: esa ventana en dorado, con una luz apenas visible, y las demás en plateado, con íconos gruesos.
> **Lo que reemplaza:** la barra blanca que flotaba, que es la que todavía tiene el lienzo, y la del [ADR 305](../DECISIONS/305-la-barra-de-abajo-verde-noche.md), que nunca llegó al lienzo. También la marca en crema, el ícono relleno y las ventanas apagadas de los bocetos anteriores.
> **Las formas, los grosores, las medidas y los colores son los del boceto aprobado.** Se arma en el PR 145 (ADR 307). Si en la copia de prueba algo no se puede dejar igual (320 px, letra al 130 %), se corrige acá antes de pasarle el texto.
> **Falta resolver ahí:** en Principiante la palabra "Registrar" va escrita, y el boceto no la muestra. Con la moneda de 56 no caben las dos en la misma altura.
> **La luz de la moneda y de la ventana actual** es la excepción a "sin brillos" ([DISENO](../DISENO.md), sección 5): apenas se nota, sin resplandor, porque una más fuerte le molestó a la vista.

```
Un cambio en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Es la barra de abajo, que es la misma en todas las ventanas. Ya la vi en mi teléfono y queda aprobada. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 9 y 12. Te adjunto una imagen de cómo se ve en la app.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". Lo demás no cambia.

1. CÓMO QUEDA
- Ya no flota: es parte del teléfono. Va de borde a borde y pegada al fondo, sin recuadro. El verde llega hasta el borde, también en la franja de gestos.
- Es verde noche, más claro a la izquierda: linear-gradient(100deg, #1F4B44, #143C35 38%, #0E2C26). Arriba lleva una línea fina, #5D8A7E, y una sombra suave. Igual en claro y en oscuro.
- Cinco puestos del mismo ancho: Inicio, Gastos, Registrar, Ahorro y Más. El ícono es de 32, de línea gruesa y pareja, con un degradado plateado que baja de #FFFFFF, arriba a la izquierda, a #B9BFBC. El nombre va en blanco pleno, de 13,5 y en 600.
- Los íconos son estos, solo para la barra. Van en línea, nunca rellenos, y sin el punto verde. Úsalos tal cual, en un cuadro de 24 por 24, con trazo de 2,7 y puntas redondas:
  Inicio: <path d="M2.5 12L12 3l9.5 9M5 10.5V21h14V10.5M9.5 21v-6.5h5V21"/>
  Gastos: <path d="M5 2.5h14v19l-3.5-2.3L12 21.5l-3.5-2.3L5 21.5zM9 8h6M9 13h3.5"/>
  Ahorro: <path d="M7.5 2.5h9V7h-9zM7.5 7L5 10v11.5h14V10l-2.5-3M9 14.5h6"/>
  Más: <path d="M4.5 12h.01M12 12h.01M19.5 12h.01" stroke-width="5.2"/>
- Donde está la persona, todo en dorado: el mismo ícono en línea, con un degradado de #FFDC7A a #E0A92A; el nombre en #F3C03C y en 700; y una marca del mismo #F3C03C pegada al borde de arriba, de 38 por 5. Debajo de la marca cae una luz que apenas se nota, sin resplandor. Al cambiar de ventana, la marca y su luz se deslizan en 0,3 segundos. Lo que se abre desde Más marca Más. Ya no toma el color de cada sección.
- Registrar es una moneda dorada: un círculo de 56, radial-gradient(circle at 35% 28%, #FFE08A, #F3C03C 55%, #D79F1C), con un aro claro de 3 por dentro y sin luz alrededor. El + mide 28, con trazo de 2,8, en #16423A. No sobresale de la barra. Solo en Principiante lleva escrito "Registrar". Lo que se toca es todo el puesto.

2. LOS CASOS
- Con la letra al 130 %, los nombres crecen hasta 15 y la barra mide lo mismo.
- El aviso con "Deshacer" queda 12 por encima. La última ficha de una lista termina 16 antes de la barra: nunca la tapa.
- No sale donde hoy no sale, como en las preguntas del comienzo o con el + abierto.
- Si el teléfono pide menos movimiento, la marca cambia de puesto sin deslizarse.

3. DÓNDE CAMBIA
- En todos los teléfonos que hoy la llevan, de 1 Primera impresión a 5 Fijos, y en sus "Tócalo".
- La fila "Hoy" no se toca. Deudas y las que siguen la toman cuando les llegue su turno: no las cambies ahora.
- Sistema Finko: "La barra de abajo", en "Piezas", se cambia por la nueva, con y sin "Registrar". En "Letra, forma y espacio", corrige "Barra de abajo", "El +" y "La barra de abajo flota".

4. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Los nombres caben en un renglón y ninguno toca al de al lado. Al cambiar de ventana se mueve la marca y cambia el color de esos dos puestos, nada más.

5. AL TERMINAR
- Borra lo que reemplazaste. Las ventanas aprobadas siguen aprobadas.
- En el punto 9 de "Contexto", en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es parte del teléfono: verde noche, de borde a borde y pegada al fondo. La ventana donde estás va en dorado, con una luz apenas visible; las demás, con íconos plateados de línea gruesa y nombres en blanco. Esos íconos son solo de la barra. Registrar es una moneda dorada, y solo en Principiante lleva su nombre".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```
