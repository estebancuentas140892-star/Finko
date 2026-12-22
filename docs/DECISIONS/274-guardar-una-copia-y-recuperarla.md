# ADR 274 - Guardar una copia y recuperarla en otro celular

**Estado:** Aceptada y aplicada (2026-12-22, SW v1043).
**Fecha:** 2026-12-22
**Autores:** el lienzo de Claude Design (páginas "Copia" y "Celular nuevo" de Ubicarse), dentro del pedido de llevar ese lienzo a la app. Claude Opus 5.6 (implementación).
**Relación:** **sustituye** el [ADR 273](273-ubicarse-mas-y-buscar.md) D5 y, en el teléfono, la ventana de contraseña del [043](043-sincronizacion-multidispositivo-y-cuentas.md) D2.3. **Conserva** el cifrado, el PIN antes de exportar ([063](063-candado-de-acceso-local.md)) y el computador como estaba. Usa el [272](272-un-color-para-cada-parte.md).

---

## Contexto

La copia quedaba en el celular, que es justo lo que se pierde. La contraseña se activaba en otra parte de Ajustes y recuperar era una ventana del navegador sin explicación.

## Decisión

### D1. Una sola hoja, desde Más, el buscador y Ajustes

"Ponerle contraseña" está ahí mismo y es la misma preferencia de Ajustes. La contraseña se escribe una vez y se puede mirar: verla evita el error que antes evitaba escribirla dos veces. Se dice sin suavizar que sin ella nadie abre la copia.

### D2. Guardada no es a salvo

Al terminar dice dónde quedó y ofrece enviarla. El lienzo pone "a mi correo" y "en la nube" por separado; las dos abrirían el mismo menú del celular, así que es un solo renglón. Android no comparte archivos `.json` desde el navegador: viaja como `.txt`, con el mismo contenido. Donde no hay menú, se dice que está en Descargas.

### D3. En iPhone se elige el lugar de una vez

El archivo sale por "Compartir", que incluye correo, Archivos y nube. Por eso no se ofrece enviarla después.

### D4. Recuperar

Se escoge el archivo, se escribe la contraseña si la tiene y Finko vuelve a abrir en Más con "Tus datos volvieron": ahí se ven el total y dónde está todo, sin una pantalla aparte. Un archivo que no es de Finko se rechaza antes de tocar nada. Si el celular ya tiene datos, la hoja avisa que se reemplazan (el lienzo no lo decía). La copia lleva su propia fecha.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Enviar el correo desde Finko | Pide servidor, y la copia saldría del celular sin que la persona elija a dónde |
| Guardar sola en la nube | Es la cuenta opcional ([096](096-finko-en-la-nube-con-supabase.md)); esto sirve sin cuenta |

## Cómo se verifica

`tests/e2e/ubicarse.test.js`: guardar y enviar, el viaje completo con contraseña a un celular nuevo, archivo ajeno, contraseña errada, 320 px con la letra al 130 % y axe.
