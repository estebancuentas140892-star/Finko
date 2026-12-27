# ADR 346 - La pantalla del nombre queda fija

**Estado:** Aceptada (2026-12-27, SW v1130). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (el error y la regla). Claude Opus 5.6 (causa e implementación).
**Relación:** **completa** el [324](324-registrar-y-la-primera-vez-como-inicio.md) y ajusta el [115](115-el-pie-se-apoya-sobre-el-teclado.md) (alto de la ventana con teclado).

---

## Contexto

En "¿Cómo te llamas?", al deslizar se llegaba a Inicio y a la barra de abajo sin haber escrito el nombre. Eran dos causas:

- La página de atrás se podía mover mientras la pregunta estaba abierta.
- Con el teclado, la ventana se achica a lo que se ve. Al cerrarse, quedaba un momento corta, o sin medida, y dejaba ver la página.

## Decisión

- **D1. Mientras se pregunta, la página de atrás no se mueve.** Rige en el nombre y en "¿Dónde tienes tu dinero?".
- **D2. El fondo de la pregunta cubre toda la pantalla,** mida lo que mida la ventana.
- **D3. Sin medida del teclado, toda ventana ocupa la pantalla entera,** en vez de desaparecer.
- **D4. El campo mide siempre lo mismo:** un nombre largo baja de letra antes que de renglón. La pantalla no cambia de alto cuando el navegador esconde su barra (`svh`).

## Alternativas descartadas

- **Que la ventana no se achique con el teclado:** "Continuar" quedaría debajo de él.
- **Bloquear el deslizar con JavaScript:** en una pantalla pequeña hay que poder bajar dentro de la pregunta.

## Verificación

Pruebas fijas en `primer-uso.test.js`: deslizar, teclado abierto y cerrándose, cambiar de sección y volver atrás; letra al 100, 115 y 130 %. El teclado se simula: falta un celular real.
