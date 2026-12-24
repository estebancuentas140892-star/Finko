# ADR 297 - Finko dice cuánto puede subir el arriendo (ARR.1)

**Estado:** Aceptada y aplicada (2026-12-24, SW v1070).
**Fecha:** 2026-12-24
**Autores:** Esteban (pedido del 2026-12-23: que Finko diga cada año cuánto puede subir el arriendo; el IPC del año va a mano cada enero; programarlo con las piezas que ya existen, sin esperar el dibujo). Claude Opus 5.5 (análisis e implementación).
**Relación:** **Suma** una fila a "Por resolver" del [284](284-los-avisos-viven-en-inicio.md) y una ficha a la del fijo del [277](277-fijos-se-pagan-contandolo.md). **Respeta** el [225](225-inflacion-y-usura-al-dia.md) D5: la inflación mensual sigue sin cifra fija (ver D1). **Usa** la fecha del primer pago del [187](187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md) D4. Especificación: [`relevo/tope-del-arriendo.md`](../relevo/tope-del-arriendo.md).

---

## Contexto

1. Ley 820 de 2003, art. 20: el arriendo de vivienda urbana sube una vez al año, al cumplir doce meses el contrato, y como máximo el IPC del año calendario anterior. Mucha gente no lo sabe y paga de más; otra olvida cambiar el valor en Finko y sus cuentas quedan mal.
2. El IPC del año lo publica el DANE cerca del 8 de enero. Sin una fuente que responda ([225](225-inflacion-y-usura-al-dia.md), Contexto), no hay cómo traerlo solo.
3. El lienzo no tenía un dibujo de esto. El usuario eligió no esperarlo y usar "Por resolver" y la ficha del fijo como ya están.

## Decisión

### D1. El IPC del año va a mano, como el salario mínimo

`IPC_ARRIENDO_POR_ANIO` en `constants.js`, con fuente y fecha de revisión. Es una cifra al año que fija la ley: entra en la parte "anuales" de la regla 12. No es la inflación mensual de Inversiones, que sigue sin mostrarse ([225](225-inflacion-y-usura-al-dia.md) D5). Sin la cifra del año, el tope es `null` y Finko dice que la espera: nunca calcula con la del año anterior.

### D2. Cuándo se cumple el contrato

- El mes del contrato es `contratoDesde` ('YYYY-MM') si la persona lo dijo; si no, el de `fechaInicio`. El día es el de pago.
- Sin ninguno de los dos, "Por resolver" lo pide como un dato que falta ("Falta el mes en que empezó tu arriendo"), con "Ahora no" y "Agregar". La hoja pide mes, año y si es para vivir.
- La ficha del fijo dice "Contrato: cada 30 de diciembre" y lo deja cambiar. El 30 de febrero se dice 28.
- El primer aumento llega al cumplir doce meses.

### D3. Solo el arriendo de vivienda

Cuenta un fijo o un ingreso con categoría "Arriendo", activo y en pesos. No cuenta si la persona dijo "Local u oficina" (`noEsVivienda`) ni si el nombre dice administración, local, oficina, bodega, parqueadero, garaje o consultorio: la ley 820 no les pone tope.

### D4. El aviso, en "Por resolver"

- Sale 30 días antes de la fecha y sigue 30 después, hasta que se resuelve (`aumentoRevisado` = el año).
- "Tu arriendo puede subir hasta $1.418.850 desde el 30 de diciembre", con "Otro valor" y "Actualizar". El que se cobra (un ingreso), con su nombre: "El arriendo apartamento puede subir hasta…".
- Va después del interés muy alto y antes de los datos que faltan. Sin color: no es un pago vencido.
- Antes de que salga el IPC: "puede subir desde el 10 de enero" y cuándo se sabe, con "Ahora no". Al llegar la cifra cambia la clave y vuelve a salir.

| Nivel | Debajo de la frase |
|---|---|
| Principiante | Nada |
| Intermedio | "Sube 5,10 %, lo que subieron los precios en 2025." |
| Avanzado | Cómo se calcula y la Ley 820 de 2003 |

### D5. El tope sale del valor de antes

`tope = valor + piso(valor × IPC)`: hacia abajo, para no pasar de lo que permite la ley. El valor es lo último que se pagó antes de la fecha; sin pagos, el anotado. Si la persona ya cambió el valor por otro lado y no pasa el tope, el aviso no sale. Si lo pasa, sale en ámbar con "Revisar".

### D6. Lo de antes se paga con el valor de antes

Mientras haya un pago sin hacer anterior a la fecha, el aviso espera: ese pago va primero en la lista y conserva su valor. Al actualizar, el valor nuevo rige para el pago de la fecha y los que siguen; lo ya pagado no cambia.

### D7. Actualizar, otro valor y deshacer

- "Actualizar" pone el tope de un toque.
- "Otro valor" abre una hoja con el valor anotado. Si lo escrito pasa el tope, lo dice en ámbar ("Es más de lo que permite la ley… Puedes mostrarle a tu arrendador la Ley 820 de 2003") y deja guardar igual. Guardar el mismo valor es "no me lo subieron".
- La hoja trae "Es un local u oficina" y "Ahora no" (otro mes).
- Todo deja "Deshacer".

## Lo que no cambia

El valor de los pagos ya hechos, los vencimientos y el computador: "Por resolver" y la ficha nueva del fijo viven en el teléfono (284, 277). No hay bump de esquema: los tres campos son opcionales.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Esperar el dibujo de Claude Design | el usuario eligió verlo funcionando con las piezas aprobadas |
| Traer el IPC de una API | no hay fuente que responda (225); el DANE publica una cifra al año |
| Guardar un valor programado para la fecha (`montoDesde`) | 68 lugares leen el valor del fijo: el aviso espera a que lo de antes esté pagado y logra lo mismo |
| Calcular el tope sobre el valor anotado siempre | si la persona ya lo cambió, el tope crecería con él |
| Preguntar si es vivienda a todos | casi todos arriendan para vivir: se pregunta solo al pedir el mes, y el nombre descarta los obvios |
| Tres botones en la fila ("Ahora no" incluido) | en 320 px con la letra al 130 % no caben; "Ahora no" va en la hoja |

## Pendiente

- Cargar el IPC de 2026 cuando el DANE lo publique (enero de 2027): [OPERACION](../OPERACION.md), runbook de constantes anuales.
- El computador y la corrección del mes en el ingreso que se cobra: sin pantalla todavía.
- El tope del art. 18 (el 1 % del valor del inmueble) no se calcula: Finko no sabe cuánto vale la vivienda.
