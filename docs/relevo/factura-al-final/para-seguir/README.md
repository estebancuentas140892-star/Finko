# Gasté: qué está escogido y cómo seguir

> **Para qué sirve este archivo**
> - Seguir el rediseño de Registrar desde otra cuenta, sin preguntar. Lo dejó la cuenta de Carlos Mario el 2026-12-29.
> - Las decisiones y su porqué: [ADR 381](../../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md), D25 a D51.
> - **Nada de esto está en la app.** Son dibujos: no se han corrido las pruebas.

## 1. Escogido por Carlos Mario

Escoger no es aprobar: falta su visto en Rediseño, donde la función se llama "Anotar un gasto". Cada imagen trae claro y oscuro.

| Paso | Imagen |
|---|---|
| ¿Qué quieres anotar? | [ver](pantallas/1-que-quieres-anotar.webp) |
| Cómo lo anota | [ver](pantallas/2-como-lo-anotas.webp) |
| ¿Para qué fue? | [ver](pantallas/3-en-que-te-lo-gastaste.webp) |
| ¿Fue una necesidad o un deseo? | [ver](pantallas/4-necesidad-o-deseo.webp) |
| ¿Cuánto fue? | [ver](pantallas/5-cuanto-fue.webp) |
| ¿Con qué pagaste? | [ver](pantallas/6-con-que-pagaste.webp) |
| ¿Cuándo fue? y Otro día | [ver](pantallas/7-cuando-fue.webp), [otro día](pantallas/7b-otro-dia.webp) |
| ¿Quieres agregar algo más? | [ver](pantallas/8-algo-mas.webp) |
| Escribir qué fue | [al abrir](pantallas/8b-escribir-que-fue.webp), [con el teclado](pantallas/8c-escribiendo.webp) |
| Ya escrito, con su chulito, y con el recibo | [ver](pantallas/8d-ya-escrito.webp) |
| Cambiar una respuesta: tocas tu globo | [ver](pantallas/8e-cambiar-una-respuesta.webp) |
| La factura: sin sello, se arranca y se sella | [antes](pantallas/9-factura-sin-anotar.webp), [después](pantallas/9b-factura-anotada.webp) |
| La factura cuando se abre después: tocas el dato | [ver](pantallas/9c-factura-abierta-despues.webp) |
| No alcanza en la cuenta: Tino pregunta qué pasó | [ver](pantallas/11-no-alcanza.webp) |
| Hablar, como un audio para Tino | [al abrir](pantallas/10-hablar.webp), [oyendo](pantallas/10b-hablar-oyendo.webp) |

**Para tocar:** `hablar/index.html` (con `python3 -m http.server`). Trae Hablar, cambiar un dato tocándolo, y cómo se arranca y se sella la factura.

**Propuestos, sin su visto** (D49): [el valor, volver y cambiar una respuesta](pantallas/11b-casos-del-valor.webp), [cerrar, Deshacer y Ver más](pantallas/11c-cerrar-deshacer-ver-mas.webp), [celular pequeño](pantallas/11d-celular-pequeno.webp), [letra grande](pantallas/11e-letra-grande.webp), [lo que sigue si no alcanza, la factura con dos cuentas y tocar un dato](pantallas/11f-lo-que-sigue-y-factura.webp), [la factura en pequeño y con letra grande](pantallas/11g-factura-pequeno-y-letra-grande.webp) y [Otro día](pantallas/7b-otro-dia.webp), que se rehízo con el aspecto de hoy.

**Leer un documento o pegar un mensaje** termina en la misma factura de Hablar, y se corrige tocándola (D50). Cómo empiezan, qué pasa mientras lee y si no entiende: [propuesta, sin su visto](pantallas/12-leer-y-mensaje.webp) (D51).

## 2. Espera su respuesta

Pidió que en Hablar todo pase en el micrófono, sin botón abajo (2026-12-30): lo tocas, hablas y el mismo micrófono se vuelve "enviar". Se le mostraron dos maneras de darlo a entender: con una palabra debajo (recomendada) o como en un chat, donde solo cambia el ícono. Las dos traen Repetir y Cancelar. Se dibujan con `taller/hablar-mic.mjs`. El micrófono lo enciende siempre la persona (D12).

## 3. Lo que falta, en orden

1. Que apruebe la sección en Rediseño. Ahí se trae `main` (choca en 11 archivos; mandan sus reglas), se programa, se prueba todo en los tres niveles y se publica.
2. Después, con el mismo recorrido y de a uno: Recibí, Presté, Retiré y Transferí. El café es de Gasté; en otro formulario va el color de ese.

**Al programar, corregir también:** al hablar, "me fue bien hoy" pone "Bien" como categoría; y en Gasté, Hablar da ejemplos de otros tipos.

## 4. Para hacer más dibujos

El taller cambia la app de verdad en el navegador y le toma la foto.

1. Copiar `taller/` a `/tmp/t/` y servir el repositorio en el puerto 8081.
2. `export MOVI=5,18,7,4,6,1,3,3,8 FO=b NO=l OCHO=A`
3. `node once-tres.mjs t11 g 11 R light` (o `dark`): deja las fotos `g-t11-*.png`. La `g` es la que pinta los globos verdes de día.

| Archivo | Qué dibuja |
|---|---|
| `gaste.mjs` | todo el recorrido, hasta la 8 |
| `ocho.mjs`, `nueve.mjs` | "¿Quieres agregar algo más?" y la factura |
| `diez.mjs`, `once.mjs` | "Escribir qué fue" y cómo se ve ya escrito |
| `doce.mjs` | "Cambiar una respuesta" |
| `ver-ideas.mjs`, `ver-hoja.mjs`, `armar-ver.mjs` | el ícono de "Ver recibo" (escogido: 2) |
| `casos-tres.mjs`, `casos.mjs`, `hoja.py` | los casos: `CASOS=5` (o 6, 8, 3, 7, `vermas`, `cerrar`, `otro`) `node casos-tres.mjs c g 11 R light`. Al final van ancho, alto y letra: `360 740 1.3`. `hoja.py` los junta; `vermas-iconos.mjs` saca los íconos de "Ver más" |
| `leer.mjs` | Leer documento y Mensaje (`CASOS=leer node casos-tres.mjs c g 11 R light`) |
| `catorce.mjs` | la factura: tocar un dato, dos cuentas, en pequeño y con letra grande |
| `trece.mjs` | la factura cuando se abre después (con `MUESTRA=` la ruta de `hablar/`) |
| `mov2.mjs`, `algo-ideas.mjs`, `foto-ideas.mjs`, `fac-ideas.mjs` | los íconos |

Los colores exactos están en el ADR 381, D40, D41, D43 y D45. Al quedar en la app, se borra esta carpeta.
