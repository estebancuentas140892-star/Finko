# "¿Cómo te llamas?": propuesta para escoger

> Pedida por Astrid el 2027-01-02. **Nada está en la app.** Lo publicado sigue siendo el [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md).
> Se borra cuando esté en la app.

## Le gustó a Astrid (2027-01-02); falta pasarlo al lienzo

- **"Continuar" se ve apagado** y se llena de verde, una vez, cuando hay nombre y aceptación. Se toca igual: avisa qué falta o sale la mano de Tino. Así respeta la razón del [ADR 271](../../DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md), que pedía no apagarlo.
- **Con el nombre escrito, la pregunta pasa a "¡Mucho gusto, Laura!"** y las rayitas de la voz de Tino salen una vez. Hoy dice "¡Hola, Laura!" y sigue preguntando "¿Cómo te llamas?".
- **En un celular bajito el paisaje va más pequeño:** las palmeras no quedan detrás del saludo.

## Falta escoger: el espacio de abajo

Dos enlaces, "Es para un niño" y "Tengo un código familiar": **descartado,** "es lo mismo de todas las apps". Hoy las dos opciones llevan a lo mismo: el teléfono de un niño. Una lo crea ahí y la otra lo une a su familia.

| Idea | Cómo es | En contra |
|---|---|---|
| **1. La frase que se completa** (recomendada) | "Este Finko es para **mí**". Al tocar "mí" pasa a "un niño" y toda la ventana cambia con él. El código se escribe en la misma casilla: al ver números, muestra sus ocho lugares y "Entrar" | quien recibió un código debe tocar "mí" para ver la pista |
| 2. Una sola entrada | "Es para un niño", con la ruana. En el mismo cuadro pregunta "¿Ya tiene código?" | un toque más para quien tiene código |
| 3. Tarjetas que se asoman | dos tarjetas de color que salen por debajo, como de un bolsillo | pesan más que "Continuar", y casi nadie las usa |

## Con qué choca

- **[ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D8,** de Esteban: lo secundario va en una franja hundida.
- **"Anota dónde está tu dinero"** ya saluda con "¡Mucho gusto, Laura!": ahí se quitaría.
- **Idea 1:** reemplaza la ventana del niño y la hoja "Entra con tu familia" ([394](../../DECISIONS/394-la-primera-vez-con-paisaje.md)), y acorta el texto que acepta quien lo cuida: revisarlo antes de programar. Las teclas de "Pegar" del código se conservarían.

## Cómo se ve

`python3 docs/relevo/como-te-llamas/arma.py <carpeta>` arma la muestra con los estilos de la app; después, servir esa carpeta. Lo propuesto está en `marco.html`.

**Se miró** simulado: 320x568, 360x640, 393x852 y 780x360, de día; de noche, en 393x852. **Falta:** un celular de verdad, letra al 130 % y contraste alto.
