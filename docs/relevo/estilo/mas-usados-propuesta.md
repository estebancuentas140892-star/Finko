# Propuesta: los más usados primero

> **Para qué sirve este archivo:** guarda la muestra y los textos listos mientras el usuario decide. **No es una regla todavía.** Si la aprueba, cada parte pasa a su lugar (sección 4) y este archivo se borra.
> Revisado: 2026-12-25.

El usuario sintió los grupos de logos muy llenos y pidió ver primero los más usados, y el resto al tocar un "más" o un desplegable.

![Bancos, al entrar y abierto](mas-usados-bancos.jpg)

![Suscripciones, en claro](mas-usados-suscripciones-claro.jpg)

![Suscripciones, en oscuro](mas-usados-suscripciones-oscuro.jpg)

---

## 1. Cómo funciona

1. **Un grupo de ocho o más** muestra los cinco más usados y una casilla con cuántos faltan: "8 más". Van en dos renglones de tres. Hasta siete, completo: esconder uno o dos no ayuda.
2. **Al tocarla se abre ahí mismo,** siempre de a tres por renglón, para que los cinco primeros no se muevan. "Menos", al final, los recoge. Las puntas se acomodan.
3. **Una página con más de tres grupos** muestra abiertos los dos primeros. Los demás son desplegables: el nombre, debajo lo que traen y la flecha. Cada uno se abre y se cierra solo.
4. **La casilla** mide lo mismo que un logo, sigue sus puntas y va en tono neutro, con borde y sin brillo: claro #EAF0EA, borde #D5DFD6 y flecha #16423A; oscuro #26312E, #3A4743 y #CFE3DA. Lleva la flecha hacia abajo, no el +, que es de Registrar.
5. **No dice "Más",** porque así se llama la ventana de la barra.
6. **Un desplegable** mide 52 o más, con el nombre en 15 y lo que trae en 13, en una línea. Forma parte de la misma figura.
7. **Al corregir algo guardado,** si su logo era de los que no se ven, ocupa el quinto puesto. En Deudas, los bancos que la persona ya tiene van primero.

---

## 2. El orden

| Grupo | A la vista | Al abrir |
|---|---|---|
| Bancos y billeteras | Nequi, Daviplata, Bancolombia, Davivienda y Nu | BBVA, Bogotá, Popular, AV Villas, Occidente, Lulo Bank, PayPal y Mercado Pago |
| Series, películas y fútbol | Netflix, Disney+, Prime Video, HBO Max y Apple TV+ | Paramount+, Crunchyroll, YouTube, Win+ Fútbol y ViX |

- **Bancos, por clientes:** Nequi, 27 millones, y Bancolombia, 16 ([Semana](https://www.semana.com/economia/empresas/articulo/con-27-millones-de-usuarios-nequi-ya-supera-a-bancolombia-en-numero-de-clientes-y-se-prepara-para-operar-como-financiera-independiente/202632/), marzo de 2026); Daviplata, 19 ([Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/colombia/daviplata-suma-19-millones-de-clientes-en-colombia-y-alista-nuevas-funciones-para-el-comercio/), julio de 2025); Nu, 5 ([Rankia](https://www.rankia.co/blog/mejores-cdts/3449454-mejores-bancos-colombia), mayo de 2026). Davivienda, 25,3 (noviembre de 2026), sin aclarar cuántos son de Daviplata: va cuarto, como en "¿Dónde tienes tu dinero?".
- **De BBVA a AV Villas,** por el ahorro de las personas ([Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/colombia/nubank-y-banco-caja-social-se-pelean-el-top-4-de-cuentas-de-ahorro-en-colombia/), junio de 2025). De los demás no hay un dato comparable. Mercado Pago cierra porque su nombre es el más largo.
- **Series:** cuota de JustWatch en Colombia ([La República](https://www.larepublica.co/ocio/por-primera-vez-disney-empata-a-netflix-en-cuota-de-mercado-en-el-streaming-4281327), tercer trimestre de 2025, y [Agencia PI](https://www.agenciapi.co/noticia/estilo-de-vida/apple-tv-lidera-el-crecimiento-del-streaming-en-colombia), primer semestre de 2026). No mide YouTube pagado ni Win+.

**Scotiabank Colpatria sale de las opciones.** [Se fue de Colombia](https://www.infobae.com/colombia/2026/04/15/importante-banco-colombiano-se-despide-del-pais-tras-casi-70-anos-asi-anuncio-su-salida-en-redes-sociales/), pasó a llamarse DAVIbank y [sus clientes pasaron a Davivienda](https://www.elcolombiano.com/negocios/clientes-davibank-pasaron-a-davivienda-integracion-novedades-MA43254080) el 1 de noviembre de 2026. Quien ya tenga esa cuenta o esa deuda la conserva, con su logo.

**Falta Banco Caja Social,** cuarto en ahorro: Finko no lo tiene ni hay logo.

---

## 3. Probado

En 320, 360, 393 y 430 px, con la letra normal y al 130 %, en claro y en oscuro: ningún nombre baja a otra línea, se corta ni se toca con otro. En 320 px con la letra al 130 %, los puestos se cierran y quedan un poco distintos, como ya estaba aprobado. En Suscripciones se ven 10 logos al entrar, en vez de 30.

---

## 4. Si se aprueba

**En [`barra-de-abajo.md`](../barra-de-abajo.md),** parte 6, en vez de "En la cuadrícula, cuatro bancos van con su nombre corto...":

```
- Los grupos no se muestran llenos, como en las imágenes "mas-usados-bancos" y "mas-usados-suscripciones". Uno de ocho o más muestra los cinco más usados y una casilla neutra con la flecha hacia abajo y cuántos faltan: "8 más" en Bancos y billeteras, "5 más" en Series, películas y fútbol. Al tocarla se abre ahí mismo, de a tres por renglón, sin mover los cinco primeros, y "Menos" lo recoge. Hasta siete, el grupo va completo.
- En "¿Cuál suscripción es?" quedan abiertos Series, películas y fútbol, y Música. Los demás son desplegables: el nombre, debajo lo que traen ("Duolingo y Platzi") y la flecha. Ya no van dos lado a lado.
- El orden es el de las imágenes. Tres bancos van con su nombre corto: Bogotá, Occidente y Popular. Scotiabank Colpatria sale de las opciones, aquí y en "¿En qué otro lugar?": ya no opera en Colombia.
- "No está aquí" va al final, en su propio renglón, con el lápiz.
```

**Ahí mismo:**

- En "Las tarjetas de los grupos forman una sola figura", sale lo de las que van lado a lado. En "Cada servicio va en el grupo de lo que presta", sale "al lado de Aprender".
- En "Contexto", punto 9, al final de lo que habla de los logos: "Un grupo de ocho o más muestra los cinco más usados y cuántos faltan, y se abre ahí mismo. Con más de tres grupos en una página, los dos primeros van abiertos y los demás son desplegables".
- Las imágenes que se pegan pasan de seis a ocho: se suman la de bancos y la de suscripciones en claro.

**En el [README](README.md),** "En una cuadrícula": las reglas de la sección 1, el orden y el cambio de los bancos. **En [`fijos.md`](../fijos.md),** "Al revisarlo", un punto 10. **En [`logos-de-empresas.txt`](logos-de-empresas.txt),** el orden de Series y de Bancos. **En [`deudas.md`](../deudas.md) y [`mis-cuentas.md`](../mis-cuentas.md),** los bancos de esta forma.

**Al programar:**

- La casilla y los desplegables son botones con `aria-expanded`. Al abrir, el foco se queda en su lugar; al recoger, vuelve a la casilla.
- El orden va en un solo lugar, junto a `MARCAS` y `BANCOS_CO`, en `modules/core/constants.js`.
- Scotiabank Colpatria conserva su registro en `BANCOS_CO`, para que se siga leyendo lo guardado. Solo sale de las listas donde se escoge: `OTROS_LUGARES` (`modules/ui/lugares.js`) y la entidad de una deuda (`modules/dominio/compromisos/views/formularios.js`).
