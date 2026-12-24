# Pedido a Claude Design: Ahorro

> Revisado: 2026-12-24. **Estado: por pegar, espera el estilo.** Orden en [RELEVO](../RELEVO.md), sección 3.
> **Se pega con** las cuatro imágenes `03-ahorro` (la app de hoy con datos inventados).
> **Al pegarlo se aceptan tres propuestas:** "Sacar" pasa del + a la sección Fondo ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md) ya lo prevé), el aviso de "completa primero tu fondo" pasa a Inicio ([ADR 284](../DECISIONS/284-los-avisos-viven-en-inicio.md) D6 lo dejó pendiente), y un CDT vencido pregunta qué pasó con ese dinero (BUG-047).
> **Al programar:** "Empezar mi fondo" no sale de la app hasta que el + pregunte los meses ([ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Las imágenes adjuntas son la sección como está hoy, con datos inventados. Sirven para saber qué hay, no para copiar su aspecto ni sus cifras.

QUÉ QUIERO
Ahorro todavía no tiene el diseño nuevo. Quiero entender en segundos cuánto tengo guardado, para qué es y cuánto me falta, y poder aportar ahí mismo.

VAMOS POR PARTES
Son cuatro pestañas. Haz solo la primera y detente. Cuando te escriba "sigue", haces la siguiente: 1. Fondo. 2. Reservas. 3. Metas. 4. Inversión.

REGLAS DE AHORRO (súmalas a "Contexto")
- Aportar al fondo no saca dinero de ninguna cuenta: solo lo aparta. Aportar a una reserva, una meta o una inversión sí lo saca.
- Completa no es gastada: una meta o una reserva completa sigue contando hasta que la persona toca "Ya la usé".
- Aquí se aporta, se saca, se corrige y se ve el historial. Crear una nueva es del +, que ya está dibujado en Registrar: no lo repitas.
- La sección es tranquila: dice cómo va cada cosa, sin tarjetas de aviso. "Conviene completar tu fondo primero", que hoy sale en Metas y en Inversión, pasa a ser un consejo de "Finko te aconseja". Dime cómo quedaría, sin cambiar Inicio.

1. FONDO
Es el dinero para una emergencia. Se mide en meses de gastos fijos.
- No se puede perder: cuántos meses cubre y de cuántos; hasta qué fecha alcanzaría; cuánto tiene y cuánto falta; "Este dinero sigue en tus cuentas"; el compromiso del mes (cuánto lleva, cuántos días quedan y cambiarlo); la lista de aportes; y qué parte de lo que recibe le queda.
- Acciones: "Aportar", "Sacar", que hoy solo está en el +, y "Ajustar" (cuántos meses, con cuánto empezó, dónde lo guarda, desactivarlo).
- Al aportar se ofrece su compromiso o lo que falta, con fecha y nota. Al sacar se ve cuántos meses quedan cubiertos. Dime cómo queda el + de Fondo sin "Sacar", sin cambiarlo.
- Casos: sin empezar, con un mes, tres o seis para elegir; sin gastos fijos anotados, porque no se puede medir en meses; completo; después de sacar una parte; guardado donde no está a la mano, que no cuenta en el disponible.

2. RESERVAS
Es dinero para un gasto que ya se sabe que viene: el SOAT, la matrícula.
- No se puede perder: el total reservado; "Listas para usar" y "Más adelante"; de cada una, cuánto lleva, para cuándo es y en cuántos días; dónde debería ir hoy; "Vas 2 aportes atrás", sin regañar.
- Al tocar una: su avance, el plan de aportes, cuánto falta, si se repite cada año, aportar, corregir y eliminar.
- "Ya la usé": dice que queda como un gasto en Otros y que no toca las cuentas, porque ese dinero ya había salido. Si se repite, vuelve a empezar.
- Casos: vacía, con el puente a Límites para quien quería un tope; una sola; ocho; atrasada; lista y con la fecha encima; la fecha pasó y no se completó.

3. METAS
- No se puede perder: cuánto ha reunido entre todas y qué parte es; las que tienen plazo, de la más cercana a la más lejana, con cuánto falta, en cuántos días y cuánto aportar; las que no tienen plazo; las logradas.
- Al tocar una: cuánto necesita, para cuándo, qué es, dónde lo guarda, una nota y sus aportes. Se corrige tocando el dato.
- Al aportar: de qué cuenta sale y cuánto queda en ella, su cuota o lo que falta, y cómo sube el avance.
- Casos: vacía, con el puente a Reservas; una sola; muchas; atrasada; sin plazo; recién lograda, con "Ya la usé"; la cuenta no alcanza para aportar.

4. INVERSIÓN
- No se puede perder: cuánto puso y cuánto ganaría al vencer; cuánto puso la persona y cuánto pone el tiempo; en qué etapa va; de cada una, su tasa, su plazo y cuándo vence; y "Son cálculos con la tasa y el plazo que registraste, no una promesa".
- Aquí no se aporta ni hay barra de avance: una inversión se registra completa. "Tasa efectiva anual" se explica en una línea.
- Caso nuevo, un CDT que ya venció: la fila lo dice y pregunta qué pasó con ese dinero. "Lo renové", "Me lo devolvieron", y a qué cuenta llegó, o "Todavía no sé".
- Casos: vacía; una sola; sin plazo; la que gana menos que la inflación, dicho sin asustar.

LOS TRES NIVELES
- Principiante: una frase que le diga qué sigue. No ve Inversión, salvo que ya tenga una.
- Intermedio: todo lo de arriba.
- Avanzado: porcentajes, tasas y lo que rinde de verdad después de la inflación. Sin consejos.

CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Prueba nombres largos y cifras grandes. Ninguna palabra se parte y ninguna cifra se corta. Usa a las mismas personas y datos del lienzo; lo que inventes, súmalo a "Contexto". Lo guardado aquí debe dar igual en Inicio, Mis cuentas, Movimientos y Análisis.

AL TERMINAR CADA PESTAÑA
Trabaja en la misma pantalla y borra lo que reemplaces. Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y qué otras pantallas se afectan, sin cambiarlas. Detente ahí y espera mi visto bueno.
```
