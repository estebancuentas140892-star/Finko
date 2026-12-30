# El fondo del teclado de día

- **2026-12-30:** Carlos Mario vio el [verde intenso](verde-intenso-descartado.jpg) (el del ADR 401) y sintió que no funciona en el tema claro. **No se publicó.** El de noche, azul del cielo, sigue escogido.
- **2026-12-30, escogió A, "Verde de las lomas"** ([imagen](fondos-claros.jpg)), por ser el de la franja de ese día. El verde intenso, B y C quedan descartados. **Escogido no es aprobado.**
- **Ya está en `styles/themes.css`** de la rama `claude/project-thread-vmou19` (PR 308), con las letras que se leen (`teclado-colores.test.js`, 8 de 8). Sin E2E.
- **Sigue, en orden:**
  1. Que lo revise en el lienzo. Ya está en la ventana 1 desde el 2026-12-30, 9:42 a. m.: las 19 pantallas de día con teclas. Las de noche ya iban con el azul.
  2. Cuando diga "aprobado": corregir el [ADR 401](../../DECISIONS/401-el-teclado-con-relieve.md) D2, traer `main`, tomar el SW siguiente, pasar la E2E completa y publicar el PR 308.
  3. Registrar, cuando salga de la pausa.

## Cómo se puso en el lienzo, por si hay que repetirlo

`node docs/relevo/teclado-de-dia/capturar-teclas.mjs` saca las teclas en cada tamaño, a 1,5, en `/tmp/k/`. Se pegan en estas imágenes de `project/p9/`, desde la altura "arriba" hasta el borde de abajo, con la punta redonda de 28 px y `#a9d3a0` detrás. Medidas en px de pantalla:

| Imagen | Pantallas (x) | Tamaño | Arriba | Captura |
|---|---|---|---|---|
| `cuadro2-claro-0` | 0, 393, 786 | 393x873 | 560 | `n393` |
| `cuadro3-claro-0` | 0 | 430x932 | 618,7 | `n430` |
| `cuadro3-claro-0` | 430, 823, 1216, 2395 | 393x873 | 560 | `n393` |
| `cuadro3-claro-0` | 1609 (divide por cero) | 393x873 | 560 | `cero` |
| `cuadro3-claro-1` | 0, 393, 786, 1965 | 393x873 | 560 | `n393` |
| `cuadro3-claro-2` | 1179 | 360x640 | 366,7 | `n360` |
| `cuadro3-claro-2` | 1539 | 320x568 | 290 | `n320` |
| `cuadro3-claro-2` | 1859 y 2639, acostado | 780x360 y 568x320 | la columna derecha completa | `a780` y `a568` |
| `cuadro4-claro-0` | 786, 1572 | 393x873 | 560 | `n393` |

En 568x320, "Listo" y "000" se salen de su tecla en `main`; la rama de Astrid ya lo corrige. La captura los achica para el lienzo.

```
A. Verde de las lomas
--fk-kp-fondo:radial-gradient(110% 60% at 50% 0,#d6efcb,transparent 75%),linear-gradient(180deg,#b9deb0,#a4d09b 55%,#8dc085)
--fk-kp-relieve:inset 0 1.5px 0 #fff,inset 0 -2.5px 0 rgb(13 74 40/.15),0 3px 7px rgb(24 74 34/.3)
--fk-kp-signo:linear-gradient(165deg,#e9f6e0,#d6ecca 50%,#bcdcae)

B. Verde muy claro
--fk-kp-fondo:radial-gradient(110% 60% at 50% 0,#f6fcf3,transparent 75%),linear-gradient(180deg,#e6f4e0,#d6ebcf 55%,#c2dfba)
--fk-kp-relieve:inset 0 1.5px 0 #fff,inset 0 -2.5px 0 rgb(13 74 40/.15),0 3px 7px rgb(24 74 34/.26)
--fk-kp-signo:linear-gradient(165deg,#d8eecd,#c5e2b8 50%,#a9d09b)

C. Verde hoja
--fk-kp-fondo:radial-gradient(110% 60% at 50% 0,#b4dca6,transparent 75%),linear-gradient(180deg,#92c786,#7bb670 55%,#64a35c)
--fk-kp-relieve:inset 0 1.5px 0 #fff,inset 0 -2.5px 0 rgb(13 74 40/.16),0 3px 7px rgb(20 66 28/.34)
--fk-kp-signo:linear-gradient(165deg,#e6f5dd,#d3eac7 50%,#b9d9ab)
```
