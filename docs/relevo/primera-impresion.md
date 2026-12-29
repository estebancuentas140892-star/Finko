# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-29.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app (ADR 388) | nada |
| ¿Dónde tienes tu dinero? | en la app, con el Tino que anota | su dibujo: [boceto](tino/boceto-donde.webp), [ventana vacía](tino/ventana-donde.webp) y prompt 35 de [`prompts-de-tino.md`](prompts-de-tino.md). Falta su visto al boceto. ADR 389 |
| Dime cuánto hay | aprobada: Tino anota y, con la calculadora, queda el saludo (ADR 390) | publicar el PR 276 (abajo). Después, solo las cejas: [dibujo](tino/tino-escribe.svg), [boceto](tino/boceto-cejas.webp) y prompt 39 |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | aprobada: 8 números, verde hasta "Entrar" y X en la esquina | todo: [`codigo-de-familia/`](codigo-de-familia/README.md) |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

## Pasos, en orden

1. **Publicar el PR 276,** si sigue abierto: pasar las pruebas del navegador (las demás ya pasaron), `node scripts/e2e-sello.js`, quitarle el borrador y unirlo.
2. **Lienzo:** sacar "Dime cuánto hay" de lo pendiente en "1 Primera impresión" ([cómo](lienzo-al-dia.md)).
3. **PR 253:** traer `main`. Choca en `saludo.css` ([cómo se resuelve](dime-cuanto-hay/README.md)), y su caneca usa `--fk-esquina-*`.
4. **El código con números:** pegar [`005`](../../supabase/005-codigo-solo-numeros.sql) en Supabase, con el sí del usuario, y después [`pruebas-seguridad.sql`](../../supabase/pruebas-seguridad.sql). Luego, la ventana, encima del PR 253.
5. **Cada dibujo que llegue** se mide y va directo a la app ([cómo](dibujos-de-tino.md)).
6. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.
