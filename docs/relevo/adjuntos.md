# Pedido a Claude Design: adjuntar la foto o el documento

> Revisado: 2026-12-23. **Estado: por pegar, sin dibujar.** Va después de los que ya esperan en el lienzo (orden en [RELEVO](../RELEVO.md), sección 3).
> Tarjeta MEJ.7, ADR 296 reservado, [PR 122](https://github.com/estebancuentas140892-star/Finko/pull/122). Plan elegido: varios documentos por gasto, deuda o cuenta, guardados sin leerlos.
> Base: el almacén del lector de recibos ([ADR 232](../DECISIONS/232-guardar-documentos-en-el-telefono.md)). Ese ADR borra un documento con una confirmación; este pedido usa Deshacer, como manda [DISENO](../DISENO.md), sección 3.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Escríbeme en español sencillo.

ANTES DE DIBUJAR
- Lee completa la página "Contexto", en Sistema Finko, y revisa la ficha de un gasto en Día a día, la ficha de una deuda en Deudas, la de una cuenta y la hoja del escáner con "Tus documentos".
- Lo dibujado y aprobado manda: mismo estilo, componentes, textos y datos de las personas de ejemplo.
- Si no puedes editar este lienzo, dímelo y detente.
Trabaja en las mismas pantallas y borra lo que se reemplaza.

QUÉ SE QUIERE Y PARA QUÉ
Guardar la foto o el documento de un gasto, una deuda o una cuenta, para tenerlo a mano cuando se necesite: la factura de la nevera por la garantía, el contrato y el pagaré de un préstamo, el certificado del banco. Finko ya guarda los recibos que escanea al registrar; esto es lo mismo, pero desde el gasto, la deuda o la cuenta, y sin leerlos.

REGLAS NUEVAS (agrégalas a "Contexto")
- Los documentos se guardan solo en este teléfono: no van a la nube ni a la copia de seguridad. Se dice una vez, en una línea, donde se adjunta.
- Adjuntar nunca cambia el valor, la fecha ni nada del gasto, la deuda o la cuenta.
- Borrar el gasto, la deuda o la cuenta borra también sus documentos. Se puede deshacer, como todo lo que se borra.

1. Dónde y cómo
- Empieza por la ficha de un gasto. Al final, un bloque "Documentos" con "Adjuntar foto o documento". Al tocarlo: "Tomar una foto" o "Elegir un archivo" (una foto o un PDF).
- Varios por gasto. Cada uno en una fila: cómo se ve en pequeño, su nombre, el día en que se guardó y cuánto pesa. Al tocarlo se ve grande, con "Descargar" y "Quitar".
- El recibo escaneado al registrar el gasto es uno más de la lista. Hoy sale como "Ver el documento": reemplázalo.
- Lo mismo irá en la ficha de una deuda y en la de una cuenta. No las dibujes: dime qué cambiaría en cada una.

2. Los casos
- Sin documentos: solo el botón, sin caja vacía.
- Con muchos (6 o más): se ven 3 y "Ver los 6".
- Un PDF de más de 5 MB no se guarda: dile por qué y que guarde una captura de pantalla.
- Un documento que ya no está en este teléfono (el gasto llegó de otro teléfono por la nube): la fila lo dice en una línea, sin rojo.
- Quitar un documento: se quita al instante y sale "Deshacer" unos segundos.
- Mientras se guarda una foto grande: que se note que está guardando.
- Los tres niveles lo ven igual: no es información que dependa del nivel.

3. "Tus documentos", en la hoja del escáner
- Cada documento dice de qué es: "Del gasto Nevera" o "De la deuda Préstamo del carro". Al tocar eso, se abre ese gasto o esa deuda.
- Los que no son de nada siguen como hoy.

4. Muéstrame
Un gasto sin documentos, adjuntar una foto, el gasto con dos documentos (una foto y un PDF), uno visto en grande, quitarlo y deshacer, el PDF que pesa demasiado, el documento que no está en este teléfono y "Tus documentos" con a qué pertenece cada uno.

AL TERMINAR
- Revisa claro y oscuro, 320, 360, 393 y 430 px, letra al 130 % y nombres de archivo largos. Ninguna palabra se parte.
- Actualiza las versiones para tocar y "Contexto".
- Dime qué decidiste, qué choca y qué otras pantallas se afectan, sin cambiarlas. Detente y espera mi visto bueno. No empieces otra sección.
```
