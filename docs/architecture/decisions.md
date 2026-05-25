# Decisiones de arquitectura

Decisiones técnicas tomadas durante Sprint 4.

## API-01: Formato de error estándar

Todos los endpoints retornan errores con este shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "El precio debe ser mayor o igual a 0",
    "details": [{ "field": "precio", "message": "Debe ser >= 0" }]
  }
}
```

| Situación            | Status | Code               |
| -------------------- | ------ | ------------------ |
| Validación           | 400    | `VALIDATION_ERROR` |
| No autenticado       | 401    | `UNAUTHORIZED`     |
| No es admin          | 403    | `FORBIDDEN`        |
| No encontrado        | 404    | `NOT_FOUND`        |
| Error de Supabase/DB | 500    | `INTERNAL_ERROR`   |
| Fallo en upload      | 422    | `UPLOAD_ERROR`     |

## API-02: Respuesta de paginación

```json
{
  "data": [...],
  "pagination": { "total": 47, "limit": 20, "offset": 0, "hasMore": true }
}
```

Se usa `count: 'exact'` en el query de Supabase para obtener el total sin query extra.

## AUTH-01: Autenticación híbrida

Supabase Auth maneja login, JWT y sesiones. La tabla `usuario` tiene `supabase_uid UUID UNIQUE` para mapear `auth.users.id` con el rol del usuario.

El middleware del backend valida el JWT con `supabase.auth.getUser(token)` y consulta `usuario` por `supabase_uid` para obtener el rol.

## AUTH-02: JWT storage

Supabase JS client usa `localStorage` con `autoRefreshToken: true`. Tradeoff aceptado para Sprint 4 (admin-only, no datos financieros reales).

## DB-01: Transacciones vía funciones PostgreSQL

Operaciones multi-tabla se implementan como funciones PL/pgSQL:

- `create_product_with_subtable` → crea producto + subtabla atómicamente
- `update_product_with_subtable` → actualiza producto + maneja swap de subtabla
