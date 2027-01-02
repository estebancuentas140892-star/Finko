# "¿Cómo te llamas?": propuesta para escoger

> Pedida por Astrid el 2027-01-02. **Nada está en la app.** Lo publicado sigue siendo el [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md).
> Se borra cuando esté en la app.

## Le gustó a Astrid (2027-01-02); falta pasarlo al lienzo

- **"Continuar" se ve apagado** y se llena de verde, una vez, cuando hay nombre y aceptación. Se toca igual: avisa qué falta o sale la mano de Tino. Así respeta la razón del [ADR 271](../../DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md), que pedía no apagarlo.
- **Con el nombre escrito, la pregunta pasa a "¡Mucho gusto, Laura!"** y las rayitas de la voz de Tino salen una vez. Hoy dice "¡Hola, Laura!" y sigue preguntando "¿Cómo te llamas?".
- **En un celular bajito el paisaje va más pequeño:** las palmeras no quedan detrás del saludo.

## Falta escoger: el espacio de abajo

Hoy "Es para un niño" y "Tengo un código familiar" llevan a lo mismo: el teléfono de un niño. Una lo crea ahí y la otra lo une a su familia. Por eso queda una sola entrada, y el código se escribe en la casilla del nombre: al ver números, muestra sus ocho lugares y "Entrar".

| Idea | Cómo es | En contra |
|---|---|---|
| **1. Una sola franja** (recomendada) | la misma de "Lo hago después", que sale en la ventana siguiente: hundida, de un color, con la ruana | ocupa 72 px |
| 2. Abajo, solo "Continuar" | la entrada es la ruana en la esquina, pareja con el sol | el dibujo solo no dice qué es, y quita el logo |

**Descartado por Astrid** (2027-01-02):

- Dos enlaces subrayados: "es lo mismo de todas las apps".
- La frase "Este Finko es para mí" con una tecla clara, una entrada con dos tarjetas grandes, y dos tarjetas de color que se asoman: "llaman demasiado la atención", quitan la vista de lo principal y pierden la identidad de la app.

## Con qué choca

- **[ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D8,** de Esteban: la idea 1 la conserva, con una opción en vez de dos. La 2 la quita.
- **"Anota dónde está tu dinero"** ya saluda con "¡Mucho gusto, Laura!": ahí se quitaría.
- **Las dos** reemplazan la ventana del niño y la hoja "Entra con tu familia" ([394](../../DECISIONS/394-la-primera-vez-con-paisaje.md)), y acortan el texto que acepta quien lo cuida: revisarlo antes de programar. Las teclas de "Pegar" del código se conservarían.

## Cómo se ve

`python3 docs/relevo/como-te-llamas/arma.py <carpeta>` arma la muestra con los estilos de la app; después, servir esa carpeta. Lo propuesto está en `marco.html`.

**Se miró** simulado: 320x568, 360x640, 393x852 y 780x360, de día; de noche, en 393x852. **Falta:** que se note que ahí se escribe el código antes de tocar la franja, un celular de verdad, letra al 130 % y contraste alto.
