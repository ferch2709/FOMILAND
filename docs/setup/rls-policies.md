# Politicas de Row Level Security

RLS esta habilitado en las 9 tablas del proyecto.

## Resumen funcional

- el catalogo publico puede leer productos visibles y sus subtablas relacionadas
- el dashboard admin trabaja con backend y `service role`
- `cliente`, `venta`, `abonos` y `venta_producto` siguen siendo datos internos

## Helper `is_admin()`

Funcion reutilizada por las policies de administracion. Busca al usuario autenticado en `usuario` y valida `rol = 'A'`.

```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.usuario
    WHERE supabase_uid = auth.uid()
      AND rol = 'A'
  );
$$;
```

## producto

- lectura publica para productos con `oculto = false`
- CRUD completo solo para admin

## foami, libro, didactico

- lectura publica heredada desde el producto padre visible
- CRUD completo solo para admin

## usuario, cliente, venta, abonos, venta_producto

- sin acceso publico
- acceso solo para usuarios admin autenticados

## Nota importante sobre el frontend actual

- el catalogo actual del frontend es publico y solo consume informacion visible de producto
- el auth de cliente todavia no esta implementado
- por eso `cliente`, `venta` y `venta_producto` aun no participan en un flujo publico autenticado

## Nota importante sobre el backend

- el backend usa `supabaseAdmin` con `service role`
- eso bypassa RLS para las operaciones del servidor
- las policies siguen siendo importantes para acceso directo con `anon key` o tokens que no sean admin
