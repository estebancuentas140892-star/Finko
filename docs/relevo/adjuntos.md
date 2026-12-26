# Pedido a Claude Design: adjuntar la foto o el documento

> Revisado: 2026-12-24. **Estado: por pegar, sin dibujar.** Va después de los que ya esperan en el lienzo (orden en [RELEVO](../RELEVO.md), sección 3).
> **Qué cambió hoy:** el detalle de un gasto y el de un pago fijo ya tienen "Factura", y el de una deuda, "Extracto", dibujados y aprobados. Los documentos entran por ahí, no por un bloque nuevo.
> Tarjeta MEJ.7, ADR 296 reservado, [PR 122](https://github.com/estebancuentas140892-star/Finko/pull/122). Plan elegido: varios documentos por gasto, deuda o cuenta, guardados sin leerlos.
> Base: el almacén del lector de recibos ([ADR 232](../DECISIONS/232-guardar-documentos-en-el-telefono.md)). Ese ADR borra un documento con una confirmación; este pedido usa Deshacer, como manda [DISENO](../DISENO.md), sección 3.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Escríbeme en español sencillo.

ANTES DE DIBUJAR
- Lee completa la página "Contexto", en Sistema Finko, y revisa el detalle de un gasto en Día a día, con "Factura" y "Con factura", el de una deuda, con "Extracto", el de una cuenta y la hoja del escáner con "Tus documentos".
- Lo dibujado y aprobado manda: mismo estilo, componentes, textos y datos de las personas de ejemplo.
- Si no puedes editar este lienzo, dímelo y detente.
Trabaja en las mismas pantallas y borra lo que se reemplaza. Usa la plantilla de "Contexto": los pasos son un grupo más en la página de Día a día, en claro y oscuro, con máximo cinco teléfonos. No abras páginas nuevas.

QUÉ SE QUIERE Y PARA QUÉ
Guardar la foto o el documento de un gasto, una deuda o una cuenta, para tenerlo a mano cuando se necesite: la factura de la nevera por la garantía, el contrato y el pagaré de un préstamo, el certificado del banco. Finko ya guarda los recibos que escanea al registrar; esto es lo mismo, pero desde el gasto, la deuda o la cuenta, y sin leerlos.

REGLAS NUEVAS (agrégalas a "Contexto")
- Los documentos se guardan solo en este teléfono: no van a la nube ni a la copia de seguridad. Se dice una vez, en una línea, donde se adjunta.
- Adjuntar nunca cambia el valor, la fecha ni nada del gasto, la deuda o la cuenta.
- Borrar el gasto, la deuda o la cuenta borra también sus documentos. Se puede deshacer, como todo lo que se borra.

1. Dónde y cómo
- Empieza por el detalle de un gasto. La entrada es la ficha "Factura" que ya está dibujada. No agregues otro bloque.
- Sin documentos, dice "Factura". Al tocarla: "Tomar una foto" o "Elegir un archivo" (una foto o un PDF).
- Con uno dice "Con factura"; con más, "3 documentos". Al tocarla se abre una hoja con la lista y "Agregar otro". Cada uno va en una fila: cómo se ve en pequeño, su nombre, el día en que se guardó y cuánto pesa. Al tocarlo se ve grande, con "Descargar" y "Quitar".
- El recibo escaneado al registrar el gasto es uno más de la lista.
- Lo mismo irá en una deuda y en una cuenta. No las dibujes: dime qué cambiaría en cada una. En una deuda, "Extracto" lee los valores del mes; el contrato y el pagaré solo se guardan. Dime cómo se distinguen.

2. Los casos
- Sin documentos: solo la ficha, sin caja vacía.
- Con muchos (6 o más): se ven 3 y "Ver los 6".
- Un PDF de más de 5 MB no se guarda: dile por qué y que guarde una captura de pantalla.
- Un documento que ya no está en este teléfono (el gasto llegó de otro teléfono por la nube): la fila lo dice en una línea, sin rojo.
- Quitar un documento: se quita al instante y sale "Deshacer" unos segundos.
- Mientras se guarda una foto grande: que se note que está guardando.
- En Principiante, la ficha sale solo si ya hay un documento, como está dibujado. En los otros dos niveles, siempre.

3. "Tus documentos", en la hoja del escáner
- Cada documento dice de qué es: "Del gasto Nevera" o "De la deuda Préstamo del carro". Al tocar eso, se abre ese gasto o esa deuda.
- Los que no son de nada siguen como hoy.

4. Muéstrame
Un gasto sin documentos, adjuntar una foto, el gasto con dos documentos (una foto y un PDF), uno visto en grande, quitarlo y deshacer, el PDF que pesa demasiado, el documento que no está en este teléfono y "Tus documentos" con a qué pertenece cada uno.

AL TERMINAR
- Revisa claro y oscuro, 320, 360, 393 y 430 px, letra al 130 % y nombres de archivo larguísimos: baja como los demás nombres (punto 11 de "Contexto") y el tipo de archivo siempre se ve. Ninguna otra palabra se parte.
- Cada dato en su línea y sin punto final, máximo dos por ficha o aviso; el resto, al tocar. Una comparación, como "$186.000 de $150.000", es un solo dato.
- Actualiza las versiones para tocar y "Contexto".
- Dime qué decidiste, qué choca y una lista numerada con lo que cambia en las demás ventanas y lo que se repite en otra. Detente ahí. Si escribo "sigue", apruebo todo: aplícalo en cada una y borra lo anterior. No empieces otra sección.
```
