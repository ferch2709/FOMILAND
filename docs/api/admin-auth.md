# Auth admin

La autenticacion admin es distinta del flujo futuro del cliente.

## Resumen

- el login admin usa Supabase Auth desde el frontend
- el backend expone `GET /api/admin/auth/me`
- `requireAdminAuth` valida token y rol admin

## `GET /api/admin/auth/me`

Devuelve el perfil minimo del administrador autenticado.

### Headers

- `Authorization: Bearer <access_token>`

### Respuesta

```json
{
  "data": {
    "id_usuario": 1,
    "correo": "admin@fomistock.com",
    "rol": "A"
  }
}
```

## Flujo actual

1. el admin entra a `/admin/login`
2. Supabase crea la sesion
3. `AdminAuthProvider` consulta `/api/admin/auth/me`
4. si el backend confirma rol `A`, se habilitan las rutas de `/admin`

## Notas

- este endpoint no sirve para cliente
- la ruta futura `/cuenta/login` no consume este contrato
- el auth del cliente todavia no esta implementado
