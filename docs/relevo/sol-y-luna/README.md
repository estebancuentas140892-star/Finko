# El sol y la luna: escoger el tema al empezar

**Para qué sirve este archivo**

- Decir qué escogió Carlos Mario el 2026-12-30. **Escogido no es aprobado:** a la app no va hasta que lo diga.
- Dejar lista la esquina para que toda captura del lienzo la lleve.
- Decir qué se borra el día que llegue a la app.

## Qué escogió

1. **Sol dorado en claro, luna plateada en oscuro,** en la esquina de arriba a la derecha de la Primera impresión, **menos en "¿Cómo te llamas?"**: Esteban lo quitó de ahí el 2026-12-31. Falta que diga si también de las demás. Muestra el tema en que está; al tocarla, cambia al otro y queda guardado.
2. **La esquina es el mismo cielo, un poco más oscuro.** De noche ya era así. De día reemplaza al verde, que llamaba demasiado, y al azul, al azul profundo y al blanco, que tampoco le gustaron.
3. **Volver y la X de "Otro lugar" y del código familiar van igual,** con la flecha y la X en verde oscuro de día.

[Cómo se ve](../../aprobado/sol-y-luna.jpg). En el lienzo: ventana 1, "Escoger el tema, claro u oscuro".

## Para una captura del lienzo

Los valores y los dibujos están en [`esquina.mjs`](esquina.mjs). Después de los toques de la persona:

```js
import { ponerEsquina } from '../../docs/relevo/sol-y-luna/esquina.mjs';
await ponerEsquina(page);
```

## Al programarla

1. Los cuatro valores de la primera parte de `esquina.mjs` van a `styles/themes.css`. Contraste sobre el cielo: la flecha, 7,3 a 1; el borde del sol, 5,2 a 1.
2. El botón cambia el tema con lo que ya hace `ui/shell.js` y dice qué hace: "Cambiar a tema oscuro".
3. **En ese mismo cambio se borra lo último que queda de la regla de la hora:** en `infra/llegada.js`, `loPusoLaHora` y su línea que quita el "oscuro" guardado; su prueba en `tests/e2e/primer-uso.test.js`; y el D4 del [ADR 399](../../DECISIONS/399-finko-abre-como-el-celular.md). Si se quedara, le borraría el oscuro a quien lo acaba de escoger con la luna. Antes no se quita: quien quedó en oscuro por la hora no tendría cómo cambiarlo ahí.
4. Acostado y anotando un valor, el paisaje mide 62 px y solo cabe Volver: el sol no sale.
