# Frases que parecen decir que Finko movió dinero

> **Para qué sirve este archivo:** es la lista de lo que hoy dice la app y lo que diría, según la regla de [DISENO](../DISENO.md), sección 3. Se revisó toda la app el 2026-12-25 (SW v1088). Lo de la portada y la tarjeta de un pago ya se cambió ([ADR 314](../DECISIONS/314-puedes-gastar-en-grande.md)).
> **Estado: propuesta.** El usuario no la ha confirmado y en la app no se ha cambiado nada. Al publicarla, se borra este archivo.

**La regla:** Finko anota y guía. Cada frase explica de dónde sale el número o qué hacer, para que la persona sepa cuánto tiene de verdad disponible. Lo que hizo la persona o su banco sí se dice así.

---

## 1. Lo que cambiaría

| Dónde | Hoy | Propuesta | Archivo |
|---|---|---|---|
| Inicio, "Ver por qué" del consejo de guardar | "Ya sin lo que falta pagar" | "Al descontar tus pagos hasta el 31" | `ui/consejos-cuales.js:280` |
| Inicio, guardar para una emergencia | "Siguen en Nequi. Finko los aparta en tu fondo." | "Siguen en Nequi" y "En Finko cuentan como tu fondo" | `ui/consejos.js:184` |
| Fijos, Deudas y Calendario: el botón que confirma | "Pagar $410.000", "Pagar los 2" | "Ya lo pagué", "Ya los pagué" | `infra/cuenta-helper.js` (`_botonPagarCuenta`), `compromisos/views/lote.js`, `lista.js`, `dashboard.js`, `agenda/telefono.js`, `agenda/view.js` |
| La hoja de ese botón | "¿Desde qué cuenta pagas?", "Total a pagar" | "¿De qué cuenta lo pagaste?", "Pagaste en total" | `infra/cuenta-helper.js`, `compromisos/views/lote.js` |
| Deudas: abrir y guardar un abono | "Abonar $200.000" | "Anotar abono" y, al final, "Guardar abono", como en el + | `compromisos/views/detalle.js:448`, `lista.js`, `formularios.js` |
| Mis cuentas, mover entre cuentas | "Transferir $200.000", "Retirar $200.000" | "Guardar transferencia", "Guardar retiro" | `tesoreria/acciones/transferencias.js` (`_actualizarBotonTransferir`) |
| El 4x1000 | "Se descontarán $800 de 4x1000" | "Tu banco te cobra $800 de 4x1000, además de los $200.000." | `tesoreria/acciones/transferencias.js:121` |
| Un fijo o una deuda que cobra el banco | "Activar pago automático", "Pago automático desde Nequi" | "El banco lo descuenta solo", como ya dice Fijos en el + | `infra/cuenta-helper.js:162`, `agenda/telefono.js:248`, `compromisos/views/detalle.js` |
| La hoja de lo que el banco ya cobró | "Movimientos automáticos", "Total a mover", "Confirmar 2 movimientos" | "Lo que tu banco cobra o recibe solo", "Suman $135.000", "Sí, ya pasaron". Arriba: "Marca los que ya viste en tu banco." | `index.html:1816`, `agenda/index.js`, `agenda/view.js` |
| Un préstamo o una inversión | "Se descontará de esa cuenta", "Finko se la descuenta" | "En Finko esa cuenta baja, porque ya entregaste ese dinero. Cuando te paguen, vuelve a subir." En una inversión: "porque ya lo invertiste." | `personales/view.js:500` y `587`, `inversiones/view.js:601` y `768` |
| Repartir el ingreso, al terminar | "Movido a otras cuentas" | "Para pasar a otras cuentas" y, debajo, "Hazlo en la app de tu banco: Finko solo lo anota." | `tesoreria/views/distribucion.js:340` |

**Solo lo oye quien usa el lector de pantalla,** y cambia igual:

- "Préstamo guardado. Se descontaron $200.000 de tu cuenta." pasa a "Anotaste el préstamo. Nequi queda en $142.500 en Finko." Lo mismo en una inversión y en una transferencia.
- "Inversión eliminada. Se devolvieron $200.000 a tu cuenta." pasa a "Borraste la inversión. Nequi vuelve a $342.500 en Finko."

---

## 2. Lo que se queda

- "Pagaste la cuota de Davivienda", "Abonaste", "Transferiste": lo hizo la persona.
- "El banco lo descuenta solo", "Ya lo descontaron", "Lo que el banco te descuenta cada mes": lo hace el banco.
- "Finko no mueve dinero: tú se la entregas", "Registrarlo no descuenta tus cuentas": ya lo aclaran.

---

## 3. Qué toca y en qué orden

1. La portada de Inicio y la tarjeta de un pago ya cambiaron.
2. Las demás, juntas y en un solo cambio, cuando el usuario las confirme: son palabras, no mueven nada de su sitio.
3. **Lo que ya está aprobado:** Fijos usa "Ya lo pagué" y "Ya lo descontaron", así que no cambia. Deudas (1i) lleva "Abonar" y se corrige en su texto antes de entregarlo.
4. Hay 29 archivos de pruebas que buscan esas palabras: se actualizan en el mismo cambio, sin borrar ninguna.
