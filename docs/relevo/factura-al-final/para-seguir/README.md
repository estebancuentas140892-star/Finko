# Gasté: qué está escogido y cómo seguir

> **Para qué sirve este archivo**
> - Seguir el rediseño de Registrar desde otra cuenta, sin preguntar. Lo dejó la cuenta de Carlos Mario el 2026-12-29.
> - Las decisiones y su porqué: [ADR 381](../../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md), D25 a D48.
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
| Hablar, como un audio para Tino | [al abrir](pantallas/10-hablar.webp), [oyendo](pantallas/10b-hablar-oyendo.webp) |

**Para tocar:** `hablar/index.html` (con `python3 -m http.server`). Trae Hablar, cambiar un dato tocándolo, y cómo se arranca y se sella la factura.

## 2. Espera su respuesta

1. Que al leer un documento o pegar un mensaje también salga la factura para corregirla tocándola. Se lo propuso Rediseño, en "Qué encontré".
2. Si el micrófono se enciende solo tras tres usos (D12).

## 3. Lo que falta, en orden

1. **El ícono de "Ver recibo":** el de la imagen es provisional. Se le muestra una página con varias ideas y "Seguir buscando".
   También dos dibujos de "Cambiar una respuesta": la pregunta abierta para corregir, y la conversación con el cambio hecho.
2. Los casos: vacío, valor en cero o exagerado, no le alcanza, volver, cerrar a la mitad, Deshacer, Ver más, celular pequeño y letra grande.
3. Que apruebe la sección. Ahí se trae `main` (choca en 11 archivos; mandan sus reglas), se programa, se prueba todo en los tres niveles y se publica.
4. Después, con el mismo recorrido y de a uno: Recibí, Presté, Retiré y Transferí. El café es de Gasté; en otro formulario va el color de ese.

**Al programar, corregir también:** al hablar, "me fue bien hoy" pone "Bien" como categoría; y en Gasté, Hablar da ejemplos de otros tipos.

## 4. Para hacer más dibujos

El taller cambia la app de verdad en el navegador y le toma la foto.

1. Copiar `taller/` a `/tmp/t/` y servir el repositorio en el puerto 8081.
2. `export MOVI=5,18,7,4,6,1,3,3,8 FO=b NO=l OCHO=A`
3. `node once-tres.mjs t11 g 1 A light` (o `dark`): deja las fotos `g-t11-*.png`. La `g` es la que pinta los globos verdes de día.

| Archivo | Qué dibuja |
|---|---|
| `gaste.mjs` | todo el recorrido, hasta la 8 |
| `ocho.mjs`, `nueve.mjs` | "¿Quieres agregar algo más?" y la factura |
| `diez.mjs`, `once.mjs` | "Escribir qué fue" y cómo se ve ya escrito |
| `doce.mjs` | "Cambiar una respuesta" |
| `trece.mjs` | la factura cuando se abre después (con `MUESTRA=` la ruta de `hablar/`) |
| `mov2.mjs`, `algo-ideas.mjs`, `foto-ideas.mjs`, `fac-ideas.mjs` | los íconos |

Los colores exactos están en el ADR 381, D40, D41, D43 y D45. Al quedar en la app, se borra esta carpeta.
