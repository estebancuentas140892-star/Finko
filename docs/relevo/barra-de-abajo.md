# Mensaje a Claude Design: la barra de abajo, "Moneda dorada"

> Revisado: 2026-12-25. **Estado: no pegar todavía.** El usuario la escogió en un boceto con seis opciones y la va a ver en su celular, en una copia de prueba, antes de confirmarla. Se le pasa cuando la confirme y Claude Design termine [`fijos.md`](fijos.md).
> **Se pega con** la imagen `barra-de-abajo`, que se saca de esa copia de prueba.
> **Lo que pidió el usuario** (2026-12-25): que la barra parezca parte del teléfono y no un cuadro encerrado, que los nombres se lean bien y otro botón del centro.
> **Lo que reemplaza:** la barra blanca que flotaba, que es la que todavía tiene el lienzo, y la del [PR 144](https://github.com/estebancuentas140892-star/finko/pull/144) (ADR 305), con el dorado en la ventana actual y el + en crema. Esa nunca llegó al lienzo.
> **Las medidas salen del boceto.** Antes de pasarle el texto, se cambian por las de la copia de prueba, en los tres niveles, a 320, 360, 393 y 430 px y con la letra al 130 %.
> **Falta resolver ahí:** en Principiante la palabra "Registrar" va escrita, y el boceto no la muestra. Con la moneda de 56 no caben las dos en la misma altura.
> **La luz de la moneda y de la marca** es la excepción a "sin brillos" ([DISENO](../DISENO.md), sección 5): el usuario la escogió así, y no se mueve ni pesa.

```
Un cambio en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Es la barra de abajo, que es la misma en todas las ventanas. Ya la vi en mi teléfono y queda aprobada. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 9 y 12. Te adjunto una imagen de cómo se ve en la app.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". Lo demás no cambia.

1. CÓMO QUEDA
- Ya no flota: es parte del teléfono. Va de borde a borde y pegada al fondo, sin recuadro. El verde llega hasta el borde, también en la franja de gestos.
- Es verde noche, más claro a la izquierda: linear-gradient(100deg, #25564F, #16423A 38%, #0F3029). Arriba lleva una línea fina, #7FA89B, y una sombra suave. Igual en claro y en oscuro.
- Cinco puestos del mismo ancho: Inicio, Gastos, Registrar, Ahorro y Más. El ícono es de 27, con el trazo de 2,4 y un degradado plateado, de #FFFFFF a #C4D6CD. El nombre va en blanco, de 13,5 y en 600. El ícono va de un solo color, sin el punto verde, que ahí se pierde.
- Donde está la persona: una marca en crema, #FFFDF5, pegada al borde de arriba, de 42 por 5, con un poco de luz hacia abajo. Al cambiar de ventana se desliza en 0,3 segundos. Lo que se abre desde Más marca Más. Ya no toma el color de cada sección.
- Registrar es una moneda dorada: un círculo de 56, radial-gradient(circle at 35% 28%, #FFE08A, #F3C03C 55%, #D79F1C), con un aro claro por dentro, una luz suave alrededor y el + en #16423A. No sobresale de la barra. Solo en Principiante lleva escrito "Registrar". Lo que se toca es todo el puesto.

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
En 320, 360, 393 y 430 px, y con la letra al 130 %. Los nombres caben en un renglón y ninguno toca al de al lado. Al cambiar de ventana solo se mueve la marca.

5. AL TERMINAR
- Borra lo que reemplazaste. Las ventanas aprobadas siguen aprobadas.
- En el punto 9 de "Contexto", en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es parte del teléfono: verde noche, de borde a borde y pegada al fondo. Una marca en crema dice dónde estás. Registrar es una moneda dorada, y solo en Principiante lleva su nombre".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```
