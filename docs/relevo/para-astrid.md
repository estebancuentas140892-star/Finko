# Para la cuenta de Astrid

> **La cuenta de Carlos Mario ya tiene uso otra vez y sigue lo suyo** (2026-12-29, 11:10 p. m.). Reemplaza el aviso anterior, que decía que lo podías tomar todo. Se borra cuando "Otro lugar" quede lista.
> **Hecho el 2026-12-30:** los tres puntos, en el lienzo y en la rama `claude/project-thread-qj7g1a` (PR 309). Falta el visto de Astrid.
> Revisado: 2026-12-30.

## 1. El lienzo corta lo que pase de 8.000 px

La ventana 1 medía 23.680 px de alto y Carlos Mario solo veía el principio. Ya está partida en seis cuadros, uno por función: `P-seccion` y `P-seccion-2` a `P-seccion-6`. **`scripts/lienzo.mjs` todavía arma uno solo:** antes de volver a correrlo, que escriba uno por función. Si no, se corta otra vez y quedan repetidos.

## 2. "Decir dónde está tu dinero", en cada celular

Carlos Mario pidió cuatro correcciones y cambiar Inicio después de "Lo hago después". Ya está dibujado en el lienzo; el arreglo, listo para llevar: [`lugares-que-se-acomodan/`](lugares-que-se-acomodan/README.md).

## 3. La lista de "Otro lugar"

**En tu ventana 1, la lista que abre "Otro lugar"** pasa a "Curvas y puntas", la regla que Carlos Mario escogió para toda cuadrícula. Hoy su fila del medio va toda curva. "¿Dónde tienes tu dinero?" ya cumple.

- En las esquinas, curva afuera y en la contraria.
- En los lados, las dos puntas hacia afuera.
- En la columna del medio, curva en las cuatro.
- Si un botón cierra el conjunto, la última fila lleva sus dos puntas en el borde de afuera, y el botón, puntas arriba y curvas abajo.
- Curva de 28 y punta de 14.

Está en Contexto, punto 9, y en el ADR 397. Cambia el D12 del ADR 385.

## 4. La franja del tema claro, "verde de las lomas"

Carlos Mario la escogió el 2026-12-30: la franja entre el paisaje y la hoja o el teclado, **solo en claro**. El oscuro queda igual. Ya está en el lienzo, en las ventanas 1 y 3. **No está aprobada: a la app no va hasta que lo diga.** Toda captura nueva en claro la lleva.

En `styles/themes.css`, tema claro:

```css
--fk-saludo-hueco: #a9d3a0;
--fk-teclas-separa: #a9d3a0;
--fk-saludo-flota: 0 4px 12px rgba(13, 60, 44, .32);
--fk-saludo-abajo-luz: inset 0 16px 20px -14px rgba(255, 212, 100, .6), 0 -3px 11px rgba(13, 60, 44, .24);
```

La esquina de arriba, donde va el sol, es otra cosa y la lleva otro hilo.

## Lo que sigue la cuenta de Carlos Mario

Si ya habías empezado algo de esto, déjalo escrito en el PR para que no se haga dos veces.

| Qué | Dónde | En qué va |
|---|---|---|
| Registrar | PR 281, `claude/registrar-me-llego` | Gasté ya tiene sus casos dibujados y falta su visto; después, Recibí, Presté, Retiré y Transferí |
| Íconos y manual | PR 298 | en la app desde el 2026-12-30 (SW v1188) |

Lo escogido en Registrar no está aprobado. De esta lista, solo los íconos están en la app.
