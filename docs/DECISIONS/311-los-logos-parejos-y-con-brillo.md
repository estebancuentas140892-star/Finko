# ADR 311 - Los logos, parejos, centrados y con brillo

**Estado:** Aceptada y aplicada (2026-12-25, SW v1088).
**Fecha:** 2026-12-25
**Autores:** el usuario (vio que unos logos tocaban las esquinas y otros quedaban pequeños, y aprobó el aspecto nuevo) y Claude Opus 5.6.
**Relación:** en el teléfono **cambia** el [025](025-logotipos-de-marca-y-tejas.md) D5 (ni sombras ni brillos) y la medida de los logos de la sección 6 de [`assets/svg/README.md`](../../assets/svg/README.md). **Extiende** a todas las marcas el [304](304-la-portada-de-inicio-verde-noche.md) D5 (el archivo trae solo el dibujo; el color lo pone el cuadro). **Conserva** las formas del [301](301-el-estilo-nuevo.md). El computador no cambia.

---

## Contexto

Con los sellos plateados del [309](309-inicio-por-grupos.md), los logos se veían planos al lado. Además no pesaban lo mismo: Netflix, HBO Max y Spotify casi tocaban las esquinas de su cuadro.

## Decisión

### D1. Todos ocupan lo mismo

El dibujo cabe en un cuadro de 12,6 por lado dentro de los 24 de su cuadro, sin pasar de 17,4 de ancho ni de 13 de alto. Cuánto se achica cada uno está en `_ESCALA` (`infra/marcas.js`); el que no sale ahí va en 0,79.

**Centrados a la vista:** ocho pesan más de un lado (Apple Music, Nequi, Starlink, Apple, iCloud, PlayStation, Deezer y Banco Popular) y se corren entre 1,4 y 2,7 px en un cuadro de 54, hasta que se ven en el centro. Está en `_CORRIDO`. Una palabra no se corre: el ojo la lee por sus bordes.

### D2. El cuadro tiene luz

- El color de la marca va de claro (arriba a la izquierda) a oscuro (abajo a la derecha), con un borde fino que brilla. Es igual en los dos temas.
- Uno blanco se queda blanco, con un borde suave. Uno casi negro se aclara un poco en el medio, para que no se pierda en el tema oscuro.
- Lo blanco del dibujo lleva el plateado de la barra. **La forma y los demás colores de la marca no cambian.**
- Sin logo, van las iniciales sobre el mismo cuadro.

### D3. El archivo trae solo el dibujo

Salió el rectángulo de fondo de 22 logos: repetía el `color` del catálogo y tapaba la luz. El de Disney+, que era un degradado, pasó a su `fondo`.

### D4. Dónde vale

En todos los logos de empresas y bancos del teléfono: Inicio, Gastos, Movimientos, Mis cuentas y Registrar. No cambian las casillas de "¿Dónde tienes tu dinero?", donde el logo va suelto sobre su color, ni el perfil de niño.

En una lista el cuadro es pequeño: lleva la mitad de la sombra, y su dibujo ninguna, para que treinta renglones bajen igual de rápido en un Android económico.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Un solo tamaño para todos | los anchos, como Uber o Claro, quedaban más pequeños que los cuadrados |
| Cambiar la medida en cada archivo | cambiaba también el computador y las casillas del primer uso, donde el logo va en grande |
| Pintar los logos de un solo color, como los sellos | la gente reconoce una marca por su color |

## Cómo se verifica

`tests/unit/marcas.test.js`: ningún dibujo trae fondo, cada logo lleva su medida, y uno blanco o casi negro, su propia luz. A la vista: Inicio, Fijos y Mis cuentas, en claro y en oscuro.
