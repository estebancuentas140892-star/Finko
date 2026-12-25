# Propuesta: los logos con un solo aspecto, y los servicios en su grupo

> Hecha el 2026-12-25. **Falta que el usuario la apruebe.** Si la aprueba, pasa a [README](README.md) y a los textos, cambia el brillo de "Parejos, centrados y con brillo", y este archivo se borra. Si no, manda lo que ya dice el README.
> **Qué pidió:** que todos los logos tengan el aspecto moderno de una imagen de McAfee, con los mismos detalles, y que cada servicio vaya según lo que presta. El diseño completo es el original, y se adapta a cada celular.

## 1. El aspecto

![Un solo aspecto](logos-aspecto-moderno.jpg)

- **Una receta para todos:** dos luces arriba, más color a la derecha y sombra abajo, en los tonos de cada marca. No cambian la forma del dibujo, su medida, su centro ni las puntas.
- **El dibujo ya no lleva sombra,** como en la imagen. Era lo más costoso.
- **Completo,** el original de Finko. **Sencillo,** para celulares limitados: un degradado con los mismos tonos y sin sombra. Cuál sale en cada celular lo define quien mide la rapidez.
- **Lo que cuesta,** medido en el navegador de pruebas, no en un celular: pintar los 53 toma 17 ms con el completo, 19 con el aspecto aprobado antes y 6 con el sencillo.
- **McAfee** lleva el doblez gris de su escudo. **DirecTV y Duolingo** son los dibujos que hizo el usuario, sin los datos que agrega el programa. DirecTV se achicó a la medida de los demás.

```css
.logo{position:relative;display:block;overflow:hidden;width:var(--l);height:var(--l);box-shadow:0 3px 7px #0004}
.logo svg{position:relative;display:block;width:100%;height:100%}
.logo.completo{background:
 radial-gradient(34% 40% at 14% 17%,var(--luz) 10%,transparent),
 radial-gradient(34% 36% at 85% 15%,var(--luz) 10%,transparent),
 radial-gradient(34% 52% at 88% 48%,var(--C),transparent),
 radial-gradient(40% 50% at 10% 90%,var(--hondo),transparent),
 radial-gradient(110% 50% at 50% 112%,var(--hondo),transparent),
 var(--base)}
.logo.completo:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 0 #ffffff59,inset 0 0 0 1px #ffffff1f,inset -1px -1px 2px var(--C)}
.logo.blanco:after{box-shadow:inset 0 0 0 1px #16423a2b!important}
.logo.sencillo{background:linear-gradient(160deg,var(--luz),var(--C) 38%,var(--hondo) 115%);box-shadow:none}
.logo.sencillo.blanco{box-shadow:inset 0 0 0 1px #16423a2b}
.logo.completo.chico{box-shadow:0 1.5px 3.5px #0004}
```

Los tonos de cada marca, ya calculados: `--C`, `--luz`, `--base` y `--hondo`.

```
Netflix: #E50914 #fe7a6c #b10009 #5b0000
Prime Video: #0c7aff #7bb0ff #005bc7 #00296a
Disney+: #0f5a69 #498594 #024350 #001e26
HBO Max: #1B1F21 #6E777B #0E1112 #000000
YouTube: #FF0000 #fe9686 #c50000 #640000
Paramount+: #0064ff #6aa0ff #004ac6 #001e6d
Apple TV+: #1B1F21 #6E777B #0E1112 #000000
Crunchyroll: #FF5E00 #feb59a #c44600 #651d00
ViX: #ffffff #ffffff #EDF1F0 #BFCAC7
Win+ Fútbol: #ffffff #ffffff #EDF1F0 #BFCAC7
Spotify: #1ed760 #9dffaf #01a545 #00531e
Apple Music: #FA243C #fe9792 #c40127 #65000c
Deezer: #ffffff #ffffff #EDF1F0 #BFCAC7
YouTube Music: #ff0000 #fe9686 #c50000 #640000
Amazon Music: #ffffff #ffffff #EDF1F0 #BFCAC7
Claude: #D97757 #feae95 #ac5639 #592514
ChatGPT: #1B1F21 #6E777B #0E1112 #000000
Gemini: #8E75B2 #bba4df #6d578c #352747
iCloud: #3693F3 #92c4fd #156fc4 #003568
Google: #4285F4 #8eb8fe #2763c5 #092e69
Microsoft 365: #ffffff #ffffff #EDF1F0 #BFCAC7
McAfee: #D9140E #ff6d5c #a80001 #560000
PlayStation: #0070D1 #4fa0fd #0054a1 #002654
Xbox: #0f7c10 #53a94f #005f00 #002d00
Roblox: #1B1B1B #616161 #121212 #050505
Duolingo: #50c800 #8cf865 #3c9903 #184c00
Platzi: #121F3D #5b6882 #0a152f #020514
Rappi: #f04e46 #ffa095 #c02d2a #65080a
Claro: #cc2229 #fc645d #a20014 #530003
Movistar: #019DF4 #90ccfe #0077bc #003a60
Tigo: #27348b #4e62b5 #1a2270 #070a3a
ETB: #ffffff #ffffff #EDF1F0 #BFCAC7
Móvil Éxito: #f7e036 #ffee7c #dcaf0a #695200
Virgin Mobile: #ffffff #ffffff #EDF1F0 #BFCAC7
Kalley Móvil: #ffffff #ffffff #EDF1F0 #BFCAC7
EPM: #008237 #52af68 #006327 #002f0d
PayPal: #002991 #5a82d3 #001876 #00043e
Mercado Pago: #00B1EA #98ddff #0987b3 #00425b
Uber: #1B1F21 #6E777B #0E1112 #000000
DirecTV: #031742 #4c6186 #000e34 #000317
Starlink: #1B1F21 #6E777B #0E1112 #000000
Nequi: #1f0020 #644763 #160017 #070007
Daviplata: #f5001a #fe8b7f #bc0010 #610001
Bancolombia: #ffd400 #ffeba5 #e0a50b #6b4d00
Davivienda: #d30f1a #fe655a #a4000c #540000
Nu: #6c05b0 #9550db #520089 #270047
Lulo Bank: #1f2639 #686f80 #141a2b #050812
Banco de Bogotá: #003576 #6085bb #00255f #000c30
BBVA: #001491 #4e77d1 #000077 #01003f
Scotiabank Colpatria: #ed111b #ff8477 #b7010e #5e0000
Banco de Occidente: #002d70 #5a7db4 #001e5a #00092d
Banco Popular: #105163 #477c8d #003d4d #001b24
AV Villas: #ec1b30 #fe867f #b9001d #5f0007
```

Los tres dibujos nuevos:

```
McAfee
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="mcafee-p" gradientUnits="userSpaceOnUse" x1="12" y1="0" x2="14.25" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="0" stop-color="#cbcbcb"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path fill="url(#mcafee-p)" fill-rule="evenodd" d="M6.32 5.73Q6.32 5.46 6.55 5.57L11.78 8.01Q12 8.11 12.22 8.01L17.45 5.57Q17.68 5.46 17.68 5.73V15.68Q17.68 15.9 17.47 15.99L12.18 18.45Q12 18.54 11.82 18.45L6.53 15.99Q6.32 15.9 6.32 15.68ZM8.67 9.4V14.17Q8.67 14.39 8.89 14.49L11.82 15.84Q12 15.93 12.18 15.84L15.1 14.49Q15.3 14.39 15.3 14.17V9.4Q15.3 9.15 15.1 9.25L12.19 10.6Q12 10.69 11.81 10.6L8.87 9.25Q8.67 9.15 8.67 9.4Z"/></svg>
DirecTV
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-181 -184 1137 1137"><defs><linearGradient id="Degradado_sin_nombre_4" x1="96.36" y1="376.49" x2="502.48" y2="420.85" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05ade9"/><stop offset="1" stop-color="#0069c4"/></linearGradient></defs><path d="M235.93,692.4c6.47-2.7,13.39-4.47,20.76-5.3,150.46-29.2,257.36-162.7,248.76-316.66-9.06-162.28-143.46-278.91-299.98-291.63l-1.71-1.52c-.63,0-.71-.23-.25-.69l144.94.35c43.15.1,85.08,11.86,123.52,30.78,73.48,36.17,129.9,100.11,156.8,177.42,11.88,34.16,17.03,69.9,16.7,106.05-.8,87.7-38.45,171.11-104.4,228.87-33.73,29.54-73.8,51.24-117.32,62.61-24.63,6.44-49.07,9.8-74.58,9.83l-105,.14-8.24-.26Z" fill="#01b7f5"/><path d="M137.55,77.31c21.74-.7,44.54-.6,66.21-.03,4.74,0,8.39.32,13.2.94,51.07,6.62,100.59,22.61,144.03,50.24l4.75,3.02c22.5,14.31,42.65,31.32,61.03,50.83,63.42,67.31,91.06,160.29,77.14,251.61-16.61,108.93-89.48,197.88-191.18,238.39-24.99,9.96-50.06,15.74-76.8,20.08l-96.89.14c-7.96.01-13.06-7.07-12.19-14.45,1.51-12.76,5.15-24.48,10.43-36.09,24.2-53.22,76.78-88.08,135.38-89.87l67.53-.42c57.81-1.8,107.76-35.41,134.98-85.53,18.91-34.81,24.48-74.8,15.42-113.4-16.97-72.32-78.9-127.15-154.13-127.34l-67.65-.17c-71.35-1.85-126.77-58.13-140.97-126.22-.9-4.3-1.43-8.31-.59-12.37,1.05-5.11,5.13-9.37,10.3-9.37Z" fill="url(#Degradado_sin_nombre_4)"/><circle cx="343.05" cy="388.6" r="103.27" fill="#01b6f4"/><path d="M203.51,76.6l.25.69-66.21.03c-.01-.4.49-.78,1.39-.78l64.58.06Z" fill="#01aaef"/></svg>
Duolingo
<svg fill="none" viewBox="-.016 0 250.024 250.024" xmlns="http://www.w3.org/2000/svg"><g clip-rule="evenodd" fill-rule="evenodd"><path d="m250.008 161.499v-72.314a56.656 56.656 0 0 0 -12.182-18.36c.464-7.764-1.27-15.625-5.298-22.632-2.637-4.59-9.009-5.249-12.573-1.294l-8.081 8.96c-.049-.024-.098-.024-.147-.048 1.05-8.18-.342-16.626-4.346-24.17-2.49-4.688-7.885-5.518-11.596-1.71l-38.819 39.332c-.439.415-.903.854-1.342 1.294-.025.024-.074.048-.098.073-16.87 15.283-43.164 15.918-59.229 1.88a55.108 55.108 0 0 0 -3.15-3.174l-38.89-39.38c-3.712-3.809-9.107-2.978-11.597 1.71-3.98 7.519-5.396 15.917-4.37 24.047-.074.024-.147.024-.22.049l-7.984-8.863c-3.564-3.955-9.936-3.296-12.597 1.294-3.955 6.86-5.689 14.551-5.323 22.168a57.148 57.148 0 0 0 -12.182 17.7v74.585c8.765 19.996 28.735 33.985 51.953 33.985h2.49c23.023 0 42.847-13.745 51.709-33.472 8.521-.049 14.697-.073 18.531-.073 8.3-.024 14.77-.024 19.409-.024 8.838 19.775 28.711 33.569 51.757 33.569h1.758c23.658 0 43.921-14.527 52.417-35.132z" fill="#8ee000"/><path d="m55.453 74.219c21.777 0 39.453 17.65 39.453 39.453v23.364c0 21.777-17.652 39.453-39.453 39.453-21.778 0-39.454-17.651-39.454-39.453v-23.364c0-21.802 17.676-39.453 39.454-39.453zm138.599 0c21.777 0 39.453 17.65 39.453 39.453v23.364c0 21.777-17.652 39.453-39.453 39.453-21.778 0-39.454-17.651-39.454-39.453v-23.364c0-21.802 17.652-39.453 39.454-39.453z" fill="#fff"/><path d="m61.532 96.875c10.327 0 18.725 8.374 18.725 18.726v19.995c0 10.327-8.374 18.725-18.725 18.725-10.327 0-18.726-8.374-18.726-18.725v-19.995c0-10.352 8.399-18.726 18.726-18.726z" fill="#4b4b4b"/><path d="m125.01 142.266c11.84 0 21.435 9.595 21.435 21.435v7.447c0 11.841-9.595 21.435-21.435 21.435-11.841 0-21.436-9.594-21.436-21.435v-7.447c0-11.84 9.595-21.435 21.436-21.435z" fill="#f48000"/></g><path d="m95.42 165.752c2.563-13.671 15.234-23.535 30.395-23.535 13.794 0 26.27 10.108 28.784 23.535v1.099c0 .855-.293 1.196-1.074 1.099l-27.685 4.931h-1.636l-27.71-4.956c-.781.098-1.074-.244-1.074-1.098z" fill="#ffc200"/><path clip-rule="evenodd" d="m120.468 146.953a19.25 19.25 0 0 1 4.419-.537c1.587 0 3.199.196 4.786.611a7.285 7.285 0 0 1 5.468 7.055 4.83 4.83 0 0 1 -4.834 4.834h-10.595a4.83 4.83 0 0 1 -4.834-4.834c-.025-3.369 2.295-6.323 5.59-7.129z" fill="#ffe747" fill-rule="evenodd"/><path clip-rule="evenodd" d="m187.972 96.875c10.328 0 18.726 8.374 18.726 18.726v19.995c0 10.327-8.374 18.725-18.726 18.725-10.327 0-18.725-8.374-18.725-18.725v-19.995c.024-10.352 8.398-18.726 18.725-18.726z" fill="#4b4b4b" fill-rule="evenodd"/><path d="m45.711 119.58c6.675 0 12.085-5.389 12.085-12.036s-5.41-12.036-12.085-12.036c-6.674 0-12.085 5.389-12.085 12.036s5.411 12.036 12.085 12.036zm124.61 0c6.674 0 12.085-5.389 12.085-12.036s-5.411-12.036-12.085-12.036c-6.675 0-12.085 5.389-12.085 12.036s5.41 12.036 12.085 12.036z" fill="#fff"/></svg>
```

## 2. Los grupos

![Los servicios en su grupo](logos-en-sus-grupos.jpg)

| Grupo | Qué lleva | Quién lo dijo |
|---|---|---|
| Internet y TV del hogar | Claro, Movistar, Tigo, ETB, DirecTV y Starlink | El usuario pidió Starlink con los operadores, y los operadores también en el hogar. DirecTV y el nombre, propuesta |
| Celular | Claro, Movistar, Tigo, ETB, Móvil Éxito, Virgin Mobile y Kalley Móvil | Propuesta: une "Operadores" y "Operadores virtuales" |
| Domicilios y viajes | Rappi y Uber | Propuesta. Con "transporte" el nombre no cabe junto a Aprender |
| Series, películas y fútbol | Los diez de hoy | Propuesta: Win+ Fútbol no es de series |
| Bancos y billeteras | Los doce, más Mercado Pago y PayPal | Propuesta |

**Al programar:**

- **Hogar o celular ya se guarda:** es la categoría del gasto fijo, "Internet y TV" o "Celular". Los grupos solo cambian cómo se muestran: `_GRUPO_MARCAS` y `_gruposPlataforma()`, en `formularios.js`. En "Internet y TV", `telefonia`, `tv` e `internet` salen juntos; en "Celular", `telefonia` y `movil`.
- **Uber** no sale hoy en Fijos: falta `transporte` en "Suscripciones", dentro de `TAGS_CATEGORIA_AGENDA` (`constants.js`), y hay que revisar que un viaje suelto no quede como suscripción.
- **Mercado Pago y PayPal** no son lugares donde hoy se pueda tener dinero: hay que agregarlos a `BANCOS_CO` y a `LUGARES`. PayPal guarda dólares, y eso va aparte.
- **Apple** no sale en ningún grupo: solo se reconoce al escribirla. Queda igual.
