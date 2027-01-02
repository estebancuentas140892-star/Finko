# "Borrar" como una tecla más

> Para qué sirve: qué cambia en las teclas de "¿Cuánto tienes?" y cómo llevarlo a la app.
> **Escogido por Astrid el 2027-01-02. Ya va así en todo el lienzo; la app no ha cambiado.** [Imagen](../../aprobado/borrar-como-una-tecla.jpg). En el lienzo: "¿Cuánto tienes?, el teclado".

- **El problema:** de día, Borrar era la tecla más oscura y llamaba más que "Listo".
- **Lo que cambia:** Borrar va sin relleno, con la palabra y el mismo relieve de los números. "Listo" es la única llena y **conserva su color de hoy**. Nada se mueve de sitio.
- **Descartado:** "Listo" en un verde más fuerte, Borrar con flecha en cobre, y "Listo" ancho en la última fila.
- **Revisado** sobre la app real, de día y de noche: con valor, vacío, al borrar, al dividir entre cero, 320x568, 393x873, 430x932, letra al 130 % y acostado. Falta un celular de verdad.
- **En el lienzo:** Agregar otro lugar, Registrar (Gasté y Recibí), la cuota de manejo en Mis cuentas y el tema oscuro. Las teclas de otra forma la conservan: solo cambió "Borrar", que va como un número. La versión anterior, para volver, en `project/antes/borrar/` del lienzo, con las mismas rutas.

**Para llevarlo a la app, cuando alguien diga "aprobado"** (nadie se lo pide)

1. **Ya está en las tarjetas de la primera vez** (411). En las demás ventanas, en `styles/valor.css`, `[data-tecla="borrar"]`: quitar `background` y `color`. Después, quitar `--fk-val-borrar` y `--fk-val-borrar-letra` de `tokens.css` y `themes.css` si nadie más los usa.
2. Las mismas teclas van en los demás valores (PR 308).
3. Cambiar la imagen de `aprobado/dime-cuanto-hay.jpg` y borrar esta carpeta.
