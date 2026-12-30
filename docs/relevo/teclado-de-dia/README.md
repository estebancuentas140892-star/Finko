# El fondo del teclado de día

- **2026-12-30:** Carlos Mario vio el verde intenso (el del ADR 401) y sintió que no funciona en el tema claro. **No se publicó.** El de noche, azul del cielo, sigue escogido.
- **Falta escoger:** A, B o C ([imagen](fondos-claros.jpg)). Recomendado, el A: es el verde de la franja que escogió ese día.
- **Sigue:** cambiar `--fk-kp-fondo`, `--fk-kp-signo` y `--fk-kp-relieve` en `themes.css`, ponerlo en el lienzo y, cuando lo apruebe, corregir el ADR 401, pasar la E2E completa y publicar el PR 308.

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
