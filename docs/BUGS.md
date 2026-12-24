# Registro de errores

> Revisado: 2026-12-16.

**Para qué sirve este archivo**

- Guarda los errores **verificados** contra el código: archivo, función y línea.
- Una sospecha sin verificar no va aquí: es una tarjeta de investigación en [`BOARD.md`](BOARD.md).
- Al solucionar un error, se **borra** de aquí y el arreglo queda en el [`CHANGELOG.md`](CHANGELOG.md) con su ID.

**Error que se repite: fechas fijas en los tests**

- **Síntoma:** un test se pone rojo según el día en que se corre, casi siempre a principio de mes.
- **Causa:** fechas escritas a mano, o un día calculado con `% 28`.
- **Regla:** derivar las fechas del reloj y **fijar el reloj** (`vi.setSystemTime`) cuando el test mide una distancia exacta.
- Ha pasado 5 veces (3 el 2026-08-01 y 2 el 2026-10-16).

---

## Cómo registrar un error

```markdown
### BUG-NNN - <título corto>
- Estado    : pendiente | en proceso | solucionado
- Prioridad : alta | media | baja
- Problema  : qué se ve mal, con pasos para reproducirlo
- Causa     : causa raíz, si ya se identificó (si no, "sin investigar")
- Archivo   : ruta completa desde la raíz del proyecto
- Función   : función, componente o módulo afectado
- Líneas    : rango aproximado
- Secciones : secciones de la app afectadas
```

- Numerar `BUG-001`, `BUG-002`... de forma consecutiva.
- No reutilizar un número aunque su error se haya borrado. El último usado es `BUG-039`.

---

## Pendientes

Ninguno. El último, BUG-027, se cerró el 2026-11-15 reconstruyendo el [ADR 059](DECISIONS/059-interfaz-de-escritorio.md).
