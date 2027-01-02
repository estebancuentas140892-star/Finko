# Changelog - Finko Claude

> Revisado: 2027-01-02.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2027-01)

### feat(primera-impresion): PI.11, anotar el dinero con tarjetas · 2027-01-02

SW v1204. [ADR 411](DECISIONS/411-anotar-el-dinero-con-tarjetas.md). Ficha: [aspecto-telefono](contexto/aspecto-telefono.md).

- Cuatro pantallas pasan a una: cada banco es una tarjeta que se voltea para escribir cuánto hay. También al registrar sin tener cuentas.
- `ui/tarjetas-lugares.js` y `styles/tarjetas-de-lugares.css`, nuevos. Sale `styles/anota.css`, y de la app, los dibujos de Tino con la libreta y escribiendo.
- El teclado de Finko se mide otra vez al girar el celular: antes conservaba el alto de la posición anterior.
- Los colores de los logos salen también en el computador: su regla pasó de `aspecto.css` a `valor.css`.
- Enter en el nombre o en el valor hace lo que dice el botón; antes solo cerraba las teclas.

### chore(limpieza): fuera los estilos, archivos y funciones que nadie usa · 2027-01-02

SW v1203. Aprobada por Astrid el 2026-12-29 (PR 294) y puesta al día sobre el SW v1202. Nada cambia en pantalla.

- Salen los estilos sin uso que quedaban, `ui/hamaca.js`, `ui/inicio-avanzado.js`, el dibujo de la hamaca y unas 50 funciones que solo usaban sus propias pruebas.
- "Importar gastos desde CSV" y su descarga, que ningún botón abría desde el [ADR 265](DECISIONS/265-ajustes-solo-lo-que-sirve.md). Lo ya importado se conserva. El Excel del mes, en Movimientos, sigue igual.
- Quedan 248 piezas: las tocan los PR abiertos y esperan a que se unan.

### feat(primera-impresion): PI.10, "¿Dónde tienes tu dinero?" en Inicio, nueva · 2027-01-01

SW v1202. [ADR 410](DECISIONS/410-donde-tienes-tu-dinero-en-inicio.md). Ficha: [aspecto-telefono](contexto/aspecto-telefono.md).

- `styles/carriel.css`: el paisaje, Tino con el carriel vacío y los seis lugares con su logo. En un celular bajito, la pregunta baja al cuadro; acostado, dos mitades sin Tino.
- La franja de la hora va del color del cielo, acá y en la primera vez: había quedado verde.
- `ui/lugares.js`: `htmlLugaresDeInicio()`. La pregunta que sale al registrar sin cuentas sigue como estaba.
- Salieron los estilos viejos de esta ventana y dos piezas de las calculadoras que nadie usaba.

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
