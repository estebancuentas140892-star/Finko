# Para la cuenta de Astrid: por dónde seguir

> **Lo que dejó la cuenta de Carlos Mario el 2026-12-29, a las 11 p. m., al quedarse sin uso.** Se borra cuando todo esté retomado.
> Revisado: 2026-12-30.

## Para qué sirve este archivo

- Decir qué escogió hoy Carlos Mario, qué falta y en qué orden.
- Decir en qué rama está cada cosa.

**Escogido no es aprobado.** Nada de esto está en la app ni se le hicieron las pruebas completas. Se ve en el lienzo, "3 Registrar" y "Otras ventanas".

## 1. En tu ventana, Primera impresión

- **La lista que abre "Otro lugar"** pasa a "Curvas y puntas": hoy su fila del medio va toda curva. "¿Dónde tienes tu dinero?" ya cumple.
- La regla: en las esquinas, curva afuera y en la contraria; en los lados, las dos puntas hacia afuera; en la columna del medio, curva en las cuatro. Si un botón cierra, la última fila lleva sus dos puntas en el borde de afuera, y el botón, puntas arriba y curvas abajo. Curva de 28 y punta de 14.
- Está en Contexto, punto 9, y en el ADR 397 (PR 298). Cambia el D12 del ADR 385.

## 2. Registrar

**Rama** `claude/registrar-me-llego`, PR 281, ADR 381. En el lienzo, el tablero `project/R-seccion.dc.html`. **Se empieza por** [la guía](https://github.com/estebancuentas140892-star/Finko/blob/claude/registrar-me-llego/docs/relevo/factura-al-final/para-seguir/README.md): trae las imágenes, la muestra para tocar y las herramientas para dibujar más.

**Escogido por Carlos Mario,** todo en "Anotar un gasto":

- Gasté como una conversación con Tino, y el aspecto de cada pregunta.
- "¿Quieres agregar algo más?" (D42) y "Escribir qué fue", como un mensaje a Tino (D46).
- La factura: sale sin sello, y "Anotar gasto" la arranca y la sella (D44).
- Hablar como un audio, y corregir tocando la factura (D45).
- "Bus, taxi y apps" pasa a llamarse "Transporte" (D30).

**Falta, en este orden:**

1. Cómo se ve lo ya escrito y el recibo guardado. Hay tres opciones y se recomienda la 1, con su chulito (`para-seguir/pantallas/por-escoger-ya-escrito.webp`); no ha escogido.
2. "Cambiar una respuesta", con el aspecto nuevo: tres opciones, sin empezar.
3. Que decida si al leer un documento o pegar un mensaje también sale la factura, como al hablar. Se recomienda que sí.
4. La factura cuando se abre después. Y los casos: dejar vacío, valor en cero o exagerado, no le alcanza, volver, cerrar a la mitad, Deshacer, Otro día, Ver más, celular pequeño y letra grande.
5. Su visto: "apruebo Anotar un gasto".
6. Recibí, Presté, Retiré y Transferí, de a uno. En el lienzo dicen "DISEÑO ANTERIOR".
7. Con la sección aprobada, traer `main` a la rama (choca en 11 archivos), programar y probar. Mandan las reglas de `main`: el cuidado en naranja o ámbar (ADR 395). De íconos queda una sola línea en DISENO, la del PR 298.

## 3. Íconos y manual de marca

**Rama** `claude/project-thread-e1z3gw`, PR 298, ADR 396 y 397. En qué va cada ícono: `docs/relevo/iconos-una-familia/README.md`, en esa rama.

- **Escogidos:** las ocho categorías de Mercado a Salud y los nueve de Registrar. Y, con el número de su idea: Hogar 6, Mascotas 7, Cuidado personal 4, Familia (tu ruana), Educación 1, Entretenimiento 2, Ropa 2, Tecnología 9, Otros 9, Administración 1, Servicios públicos 3, Internet y TV 1 y Celular 3.
- **Por escoger, ya dibujados** (entre paréntesis, la sugerida): Arriendo (14), Streaming (7), Suscripciones (3), Seguros (8), Medicina prepagada (7) y Seguridad social (7). Se ven en `docs/relevo/iconos-una-familia/escoger-hoy.html`, abierto en el navegador, o en `grupo-4.jpg`.
- **Por dibujar:** Impuestos, Gimnasio, Servicio doméstico, Cuota de manejo y Transporte escolar; después, Parqueadero, Ayuda a la familia y Donaciones; al final, las partes de Más.
- **Sus tres condiciones** (ADR 396 D6): que se relacione con Colombia; que sea totalmente distinto a los demás; y, la más importante, que se vea muy bien en pequeño. Nada solo por ser llamativo.
- **Cómo se dibuja:** `dibujos.mjs` tiene los dibujos y `armar.mjs` arma la hoja y la página, en esa misma carpeta.
- **El manual,** en `docs/marca/`: falta su visto.
- Llegan a la app todos juntos.

## 4. Las reglas

**Rama** `claude/project-thread-9fkvli`, PR 300, solo documentos. Completa tu regla del lienzo: lo que se escoge se aplica apenas se escoge, y toda muestra parte del lienzo, no de la app publicada.

## Qué espera a Carlos Mario

- El visto de "Anotar un gasto" y las decisiones 1, 2 y 3 de Registrar. También, si el micrófono se enciende solo tras tres usos.
- Arriendo y el grupo 4 de íconos.
- Unir los PR 298 y 300. El 281 no se une hasta aprobar y probar.
