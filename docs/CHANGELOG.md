# Changelog - Finko Claude

> Revisado: 2027-01-01.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2027-01)

### fix(primera-impresion): el triángulo de los avisos salía gris · 2027-01-01

SW v1201. En "¿Cuánto tienes?", "Escribe cómo lo llamas", "¿Son $50 o $50.000?" y "Es un valor muy alto" usaban el triángulo de líneas, que se veía gris. Ahora llevan el naranja con sombrero, como "¿Cómo te llamas?" ([ADR 394](DECISIONS/394-la-primera-vez-con-paisaje.md) D8).

### feat(primera-impresion): PI.9, "Anota dónde está tu dinero", nueva · 2027-01-01

SW v1200. [ADR 409](DECISIONS/409-anota-donde-esta-tu-dinero-en-la-app.md). Ficha: [aspecto-telefono](contexto/aspecto-telefono.md).

- `styles/anota.css`: la frase en dos líneas con su saludo, Tino con la libreta y los seis lugares sin casilla. En un celular bajito, la frase baja al cuadro.
- "Lo hago después" es una franja, con el pocillo de la cuenta de Astrid (PR 309).
- Salieron las puntas de los cuadros sobre "Lo hago después" y el arreglo de la flecha en celulares pequeños: ya no se usan.
- La pregunta que sale al registrar sin cuentas e Inicio sin cuentas siguen como estaban.

### feat(primera-impresion): PI.8, "¿Cuánto tienes?", nueva · 2027-01-01

SW v1199. [ADR 408](DECISIONS/408-cuanto-tienes-en-la-app.md). Ficha: [aspecto-telefono](contexto/aspecto-telefono.md).

- `styles/valor.css`: el valor y las teclas en relieve, en una sola pieza, con Tino apoyando la libreta. Parado y acostado, en claro y oscuro.
- La pregunta nombra el lugar. "Listo" en blanco vale $0. Sin caneca: se borra el valor y se toca Volver, con "Deshacer".
- `infra/logo-suelto.js`: el logo sin cuadro, de la cuenta de Astrid (PR 309).
- Salieron estilos sin uso de tres hojas, los mismos que quita su rama de limpieza.
