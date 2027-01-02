# "¿Cómo te llamas?": propuesta para escoger

> Pedida por Astrid el 2027-01-02. **Es una propuesta: no está escogida ni va en la app.** Lo publicado sigue siendo el [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md).
> Se borra si no se escoge, o cuando esté en la app.

## Qué cambia

| Parte | Hoy | Propuesta |
|---|---|---|
| "Continuar" | siempre verde | apagado; se llena de verde, una vez, cuando hay nombre y aceptación |
| Arriba, con el nombre escrito | "¡Hola, Laura!" y sigue preguntando "¿Cómo te llamas?" | la pregunta pasa a "¡Mucho gusto, Laura!", y las rayitas de la voz de Tino salen una vez |
| "Es para un niño" y "Tengo un código familiar" | franja hundida, partida en dos | dos enlaces subrayados, de 48 px de alto |
| Celular bajito | las palmeras quedan junto a la pregunta | el paisaje va más pequeño, y no quedan detrás del saludo |

## Con qué choca, si la escogen

- **[ADR 271](../../DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md):** "el botón nunca está apagado: uno gris no explica qué falta". Por eso acá solo se ve apagado: se toca igual, y avisa o sale la mano de Tino.
- **[ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D8,** de Esteban: lo secundario va en una franja hundida.
- **"Anota dónde está tu dinero"** ya saluda con "¡Mucho gusto, Laura!": quedaría dos veces seguidas. Ahí se quitaría.

## Cómo se ve

`python3 docs/relevo/como-te-llamas/arma.py <carpeta>` arma la muestra con los estilos de la app; después, servir esa carpeta. Lo propuesto está en `marco.html`, en "LA PROPUESTA".

**Se miró** simulado, en 320x568, 360x640, 393x852, 430x932 y 780x360: nombre largo, vacío, un mensaje pegado, sin aceptar y completa. De noche, solo en 393x852. **Falta:** un celular de verdad, letra al 130 %, contraste alto y la ventana del niño.
