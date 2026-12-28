# El formulario fácil y la factura al final

> Revisado: 2026-12-28. **Estado: muestra por aprobar.** Nada de esto está en la app. Reserva el ADR 381.

## Para qué sirve este archivo

- Dice qué se pidió, qué se propone y qué cambia si se aprueba.
- Quien lo programe empieza por acá.

## Lo que se pidió (2026-12-28)

Llenar la factura en el teléfono no se siente bien. Se quiere un formulario fácil de entender y que la factura salga al final, al aprobar, con una animación y un sello de Finko. Al tocarla después, en Movimientos o en su sección, se ve esa factura, con el aspecto de hoy.

## Lo que se propone

1. **Tres preguntas a la vista,** en orden: cuánto, en qué y con qué. Lo que se toca para responder (teclado, categorías o cuentas) va siempre abajo, en el mismo lugar.
2. **Al responder una, se abre la siguiente.** Tocar una ya respondida la corrige. La cuenta de siempre llega puesta.
3. **"Aprobar" guarda primero y anima después:** cerrar la app a mitad de la animación no pierde nada.
4. **La factura sale impresa,** con el papel del ADR 347, y recibe el sello.
5. **La animación completa sale una vez al día.** Las demás veces la factura aparece casi de una vez. Un toque la salta. Con "reducir movimiento", queda quieta.
6. **El sello dice "Anotado", no "Aprobado",** y el papel aclara que no es comprobante de pago: Finko no confirma pagos, y un papel que diga lo contrario se prestaría para engañar a alguien.
7. **La factura se guarda enrollándose en su renglón** de la lista, y al tocar ese renglón se desenrolla otra vez, ya sellada. Ahí se corrige o se borra.

## Qué cambia de lo decidido

| Decisión | Qué pasa |
|---|---|
| [347](../DECISIONS/347-la-factura-de-papel-termico.md) D1, el papel | se queda, para el final |
| [347](../DECISIONS/347-la-factura-de-papel-termico.md) D2, todo se llena adentro | se cambia |
| [366](../DECISIONS/366-se-nota-que-se-puede-llenar.md), el resaltador de lo que falta | sale: ya no se llena sobre el papel |
| [324](../DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md), Hablar y Leer documento | siguen, con el mismo peso |
| [276](../DECISIONS/276-dia-a-dia-por-piezas.md), el recibo de color al tocar un gasto | lo reemplaza la factura sellada; conserva Corregir, Borrar, la foto y Pasar a Fijos |
| [375](../DECISIONS/375-registrar-cabe-sin-deslizar.md), sin deslizar | se conserva |

## Qué toca en la app

- **El + en todas partes:** Inicio y Día a día (`ui/apunte.js`), y las demás secciones (`ui/mano.js`, `ui/anotar.js`) usan la misma factura.
- **Lo que llega por voz, foto o mensaje:** hoy cae en la factura; pasaría a las tres preguntas ya respondidas.
- **"Quedó en ...":** Deshacer y Anotar otro van con la factura (`ui/quedo-en.js`).
- **Lo que se abre al tocar:** en Día a día y Movimientos (`ui/recibo-gasto.js`), y lo mismo para ingresos, préstamos y transferencias. Lo anotado antes también se vería con sello.
- **No cambian:** el pago de Fijos y Deudas, ni el computador.

## Sin resolver

- La muestra está en la cuenta de Astrid. Su código se pasa al aprobarla.
- Otra moneda, cuotas y "Fue para alguien más" no están en la muestra.
- El [PR 243](https://github.com/estebancuentas140892-star/Finko/pull/243) cambia el mismo formulario: se programa después de que se una.
