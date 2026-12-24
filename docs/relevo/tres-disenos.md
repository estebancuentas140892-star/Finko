# Diseño nuevo de Finko: revisión y ajustes

> Revisado: 2026-12-24. **Estado: dibujado y corregido, sin aprobar.** Claude recomienda aprobarlo. El usuario lo aprueba al pegar el texto de la sección 3.
> **Lienzo:** ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S). "Propuesta" trae Inicio y Día a día ya corregidos; "Ideas", una segunda ronda de mejoras; "Niveles", "Comparar" y "Pruebas" los acompañan.
> **Hasta que se apruebe, manda lo de hoy** ([DISENO](../DISENO.md), sección 1). La primera revisión y sus ajustes están en la historia de este archivo.

## 1. "Propuesta": cumple los diez puntos pedidos

Medido con las pantallas del lienzo en 320, 360, 393 y 430 px, con la letra al 100 y al 130 %, en claro y oscuro, y en los tres niveles.

| Lo pedido | Cómo quedó |
|---|---|
| Colores con vida | portada con degradado en verde y en durazno, piezas, íconos y barras con degradado suave |
| Un color para cada parte ([272](../DECISIONS/272-un-color-para-cada-parte.md)) | el arriendo en cielo, el calendario en lila. Las categorías ya no llevan color propio |
| Una protagonista y un solo botón lleno | la cuota vencida, con "Ya la pagué" |
| "En qué se va" por piezas ([276](../DECISIONS/276-dia-a-dia-por-piezas.md)) | volvió |
| Sin huecos | Inicio mide 1.881 px; el de hoy, 1.983 |
| Textos de corrido | ninguna palabra sola en su renglón |
| Forma del logo e íconos de Finko ([023](../DECISIONS/023-lenguaje-de-iconografia-propio.md)) | volvieron |
| Celular pequeño con letra grande | nada se corta ni se monta. En la barra de abajo quedan pegados "Gastos", "Registrar" y "Ahorro" (3 px) |
| Contraste y lo que se toca | mínimo 5 a 1 en textos, medido sobre los degradados. Todo de 44 px o más |
| Movimientos cortos y daltonismo | dibujados en "Pruebas" |

**Las sumas cuadran** en las dos pantallas y después de pagar la cuota.

**Velocidad:** una sola letra de 19 KB (hoy, 76). En un celular lento simulado, cargar y bajar por el Inicio de "Ideas" cuesta cerca de 10 % más de dibujo que el de hoy: 241 contra 218 ms en total. Se mide otra vez al programarlo (`pnpm perf:fluidez`). Si pesa, lo primero que sale son las sombras.

**Distinto de lo pedido, y conviene dejarlo:** en "Ten cuidado" cada fila lleva el color de su sección y el ámbar pasa al triángulo del título. Antes el ámbar iba en cada ícono.

## 2. "Ideas": qué entra y qué no

| Idea | Recomendación | Por qué |
|---|---|---|
| "Te faltan $852.500" sube a la portada | sí, con otro texto | explica por qué tiene $3.307.500 y le falta dinero. "Tu fondo alcanza" invita a gastar lo de emergencias: mejor "sin tocar tu fondo" |
| Calendario, un renglón al final de los pagos | sí, con su nombre | la tarjeta repetía la suma de los dos pagos de encima |
| El consejo, corto y sin "avalancha" | sí, y conserva "Ver por qué" | el usuario lo pidió, y no todos los consejos tienen un plan ([286](../DECISIONS/286-finko-te-aconseja-en-inicio.md)) |
| Después de pagar, el arriendo es lo principal | sí | siempre hay un solo paso claro |
| Quitar Novedades | no del todo | sale solo si hay algo útil hoy. El agua de enero va en Calendario |
| Barra en Mercado y "Te pasaste $36.000" | sí | dice cuánto, sin hacer la resta |
| Quitar las barritas por semana | sí | dejaban un hueco y no ayudan a decidir |
| "Lo de siempre" en el + | después | es de Registrar. Finko ya sabe detectar lo que se repite (`gastosFrecuentes()`) |

**Falta en "Ideas":** "Ver todos (3)" muestra dos. La regla es mostrar hasta tres.

## 3. Texto final para Claude Design (listo para pegar)

```
Trabaja en el lienzo "Finko · Tres diseños": https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S
Escríbeme en español sencillo.

APRUEBO EL ESTILO
El estilo de la página "Propuesta" queda aprobado: la letra, los colores, las portadas, las piezas, las formas, los íconos, los botones y la barra de abajo. No lo cambies.
Falta pasar a "Propuesta" lo bueno de la página "Ideas", para que quede una sola versión.

1. PASA A "PROPUESTA" TAL COMO ESTÁ EN "IDEAS"
- Al tocar "Ya la pagué" sale la confirmación con "Deshacer", y el arriendo pasa a ser lo principal, con el único botón lleno.
- En Día a día: la barra de Mercado, "Te pasaste $36.000" en Restaurantes, las semanas sin barritas y "Ver todo en Movimientos" en un renglón.

2. PASA CON UN CAMBIO
- "Te faltan $852.500" va en la portada. Cambia "Tu fondo alcanza" por este texto: "Te faltan $852.500 para tus pagos hasta el 31, sin tocar tu fondo". El fondo es para emergencias y no debe parecer una invitación a gastarlo. Si no falta dinero, ese espacio no aparece.
- "Finko te aconseja" queda con el título corto y la explicación corta, y conserva "Ver por qué", porque no todos los consejos tienen un plan. Van "Ver mi plan", "Ver por qué" y "Ahora no".
- Calendario es un renglón al final de los pagos, sin tarjeta. Dice "Calendario" y debajo "2 pagos hasta el 31".
- "Novedades" sale solo si hay algo que sirva hoy. "El agua vuelve en enero" va en Calendario, así que en este ejemplo Novedades no aparece.
- "Por resolver" muestra hasta tres. "Ver todos" sale solo si hay más de tres. Ahora dice "Ver todos (3)" y muestra dos: muestra también el que falta.

3. NO ENTRA AHORA
"Lo de siempre, en el +" es buena idea, pero es de Registrar. Quítala de aquí. Se dibuja cuando le toque a esa sección.

4. UN DETALLE
En 320 px con la letra al 130 %, "Gastos", "Registrar" y "Ahorro" quedan pegados en la barra de abajo. Sepáralos, sin cortar palabras.

5. UNA SOLA VERSIÓN
- Aplica todo en Inicio y Día a día: claro y oscuro, los tres niveles y las pruebas de 320 px. Cada nivel conserva lo que ya ve.
- Actualiza "Niveles", "Comparar" y "Pruebas". Borra la página "Ideas" y lo que reemplaces.

CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. Contraste mínimo de 4,5 a 1. Las sumas cuadran antes y después de pagar.

AL TERMINAR
Dime en pocas líneas qué cambió. Detente ahí: no empieces otra sección.
```

## 4. Cuando se apruebe

- **ADR nuevo.** Cambia el [127](../DECISIONS/127-identidad-bosque-y-sol.md) (una letra en vez de dos), el [285](../DECISIONS/285-el-aspecto-del-telefono.md) (hojas, botones y barra de abajo), el [287](../DECISIONS/287-inicio-es-un-cartel.md) (Calendario, Novedades y "Te faltan"), el [286](../DECISIONS/286-finko-te-aconseja-en-inicio.md) (el texto del consejo) y el [276](../DECISIONS/276-dia-a-dia-por-piezas.md) (la barra y las semanas). Con el ojo cerrado, la barra de Mercado también se calla (276, D8).
- **Pantallas:** todas las del teléfono que ya usan el aspecto de hoy.
- **La letra** (Onest, licencia abierta) viene recortada y le falta el signo €. Al programar se incluye, porque Finko muestra cobros en euros.
- **Al siguiente pedido** ([`correcciones-del-lienzo.md`](correcciones-del-lienzo.md)), en su parte 2, se le suman dos cosas: "Lo de siempre" en el +, y separar la claridad de Mis cuentas y Me deben, que con daltonismo se parecen y en Más salen juntas.
