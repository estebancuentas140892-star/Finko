# El estilo nuevo de Finko: qué se aprobó

> Revisado: 2026-12-24. **Estado: aprobado por el usuario el 2026-12-24.** Lo aprobó al pegar el texto final, que dice "Apruebo el estilo", y Claude Design ya lo aplicó completo.
> **Lienzo:** ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), página "Propuesta". **Cómo se ve y sus valores exactos:** [`estilo/`](estilo/README.md).
> **La app sigue como está** hasta que se programe. Lo que se dibuje desde hoy usa este estilo ([DISENO](../DISENO.md), sección 5).

## 1. Qué se aprobó

**El estilo, para todo Finko**

- Una sola letra, Onest, en vez de dos.
- La portada con degradado del color de su sección, y encima la hoja con su curva.
- Tarjetas blancas con sombra suave. Sus puntas se acomodan al lugar ([DISENO](../DISENO.md), sección 5). Los botones son redondos, también el +.
- Íconos de Finko sobre un degradado suave del color de su sección. Los logos, con la misma forma.
- La barra de abajo flota, blanca y redonda.
- Un color para cada parte: el arriendo en cielo (Fijos), el calendario en lila.
- Todo hecho con CSS: sin imágenes de fondo, sin vidrio borroso y con movimientos de 0,12 a 0,3 segundos.

**Lo que cambia en Inicio**

- "Te faltan $852.500 para tus pagos hasta el 31, sin tocar tu fondo" sube a la portada. Si no falta dinero, no aparece.
- "Por resolver" muestra hasta tres. "Ver todos" sale solo si hay más.
- Calendario es el último renglón de "Por resolver", con su nombre.
- Después de "Ya la pagué", el siguiente pago pasa a ser lo principal, con el único botón lleno.
- El consejo lleva título corto y explicación corta, y conserva "Ver por qué".
- Novedades sale solo si hay algo que sirva hoy.
- En "Ten cuidado", cada fila lleva el color de su sección, y el ámbar va en el triángulo del título.

**Lo que cambia en Día a día**

- Mercado lleva la barra de su límite. Restaurantes dice "Te pasaste $36.000".
- Las semanas van sin barritas, y "Ver todo en Movimientos" es un renglón.

## 2. Qué se revisó

Las nueve pantallas (los tres niveles, y antes y después de pagar) en 320, 360, 393 y 430 px, con la letra al 100 y al 130 %, y en claro y oscuro.

- Nada se corta ni se monta, y todo lo que se toca mide 44 px o más.
- Contraste mínimo de 5,3 a 1 en textos, medido sobre los degradados.
- Las sumas cuadran, también después de pagar.
- Inicio mide 1.787 px; el de hoy, 1.983.

## 3. Lo que sigue

1. **Llevarlo a "Finko · Rediseño",** ventana por ventana: [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md). Sistema Finko e Inicio ya están allá.
   - "Lo de siempre", un toque para anotar lo que la persona repite, no se dibuja de nuevo: ya existe en el + de Día a día como "Lo que más anotas" (`loQueMasAnotas()`). Solo sube, antes de "¿Con qué pagaste?".
   - Mis cuentas y Me deben se parecían con daltonismo. En el lienzo, Mis cuentas quedó más oscuro: fondo `#8FA9E6` a `#7996DB` en claro y `#15127A` a `#0A0756` en oscuro, con el ícono oscuro en `#627FE1`. Se aprueba con esa parte. En la app es `--fk-parte-tesoreria`.
2. **Programarlo,** con su ADR. Cambia el [127](../DECISIONS/127-identidad-bosque-y-sol.md) (la letra), el [285](../DECISIONS/285-el-aspecto-del-telefono.md) (hojas, botones y barra), el [287](../DECISIONS/287-inicio-es-un-cartel.md) (Calendario, Novedades y "Te faltan"), el [286](../DECISIONS/286-finko-te-aconseja-en-inicio.md) (el texto del consejo) y el [276](../DECISIONS/276-dia-a-dia-por-piezas.md) (la barra y las semanas).
   - Medir con `pnpm perf:fluidez` antes y después. En el dibujo, Inicio costaba cerca de 10 % más que hoy en un celular lento simulado. Si pesa, lo primero que sale son las sombras.
   - Con el ojo cerrado, la barra de Mercado también se calla (276, D8).
   - Sumarle el € a la letra: Finko muestra cobros en euros.
