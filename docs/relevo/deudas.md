# Mensaje a Claude Design: Deudas

> Revisado: 2026-12-25. **Estado: en preparación.** Es la parte 6 de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md). Va después de [`fijos.md`](fijos.md), que ya lleva las cinco opciones de "¿A quién le debes?" y los formularios de Almacén y de Tienda.
> Todavía no hay texto para pegar: acá está lo que ya se decidió, para que entre completo.

## Lo que decidió el usuario

- **Cuatro opciones,** más la persona: Banco, Almacén, Tienda y Otra (2026-12-25). El almacén da crédito; la tienda fía.

## Lo que falta dibujar en Deudas

1. **Un fiado en la lista:** cuánto debe y, debajo, "Pagas el 31" o "Sin fecha". Nunca "Falta su interés", porque no cobra.
2. **"Qué pagar primero":** un fiado sin interés va al final en Avalancha y por su tamaño en Bola de nieve. Si pasó la fecha que la persona puso, sube al principio, como todo lo vencido.
3. **Un almacén que no cobra interés** dice "Sin interés". Si no se sabe, "Falta su interés", como hoy.
4. **Al corregir una deuda,** "¿A quién le debes?" se puede cambiar. Quien guardó un fiado como almacén lo pasa a Tienda sin perder sus pagos.
5. **La tarjeta de un almacén** (Éxito, Falabella, Alkosto) es una tarjeta de crédito: va con las tarjetas, no como Almacén ([`tarjeta-de-credito.md`](tarjeta-de-credito.md)).

6. **Al límite** ([`telefonos.md`](../contexto/telefonos.md)): hoy el texto de "Qué pagar primero" se sale de la pantalla si el nombre de la deuda viene pegado.

## Cómo está hoy en la app

| Lo que elige la persona | Cómo queda guardado | Qué muestra |
|---|---|---|
| "Almacén o tienda", desde el + | `deuda-entidad`, `Compra a cuotas` | "Sin fecha. Falta su interés", aunque sea un fiado |
| Dice "me fiaron 45 mil en la tienda" | `deuda-personal`, `Fiado` | "Sin fecha", sin pedir nada |

Con un fiado del primer modo, "Ver mi plan" no puede comparar cuánto ahorra la persona (`comparable`, en `logic/deudas-plan.js`). Con el segundo, sí.
