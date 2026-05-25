# Configuracion de Supabase

## Proyecto

- Project ID: `coffbhrfjkneprubdgmp`
- Region: `us-east-1`
- Dashboard: https://supabase.com/dashboard/project/coffbhrfjkneprubdgmp

## Tablas

`usuario`, `cliente`, `producto`, `venta`, `abonos`, `venta_producto`, `foami`, `libro`, `didactico`

Tipos de producto:

- Foami (`F`)
- Libro (`L`)
- Didactico (`D`)
- Mandil (`M`)

Cada tipo extiende `producto` mediante subtabla, excepto Mandil.

## Storage

- bucket: `productos`
- el path del archivo se guarda en `producto.imagen`

## Variables de entorno

| Variable                    | Descripcion                          |
| --------------------------- | ------------------------------------ |
| `SUPABASE_URL`              | URL del proyecto                     |
| `SUPABASE_ANON_KEY`         | Clave publica                        |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave privada del backend            |
| `CLIENT_URL`                | URL permitida por CORS               |
| `VITE_WHATSAPP_NUMBER`      | Numero usado por el checkout publico |

Las credenciales se obtienen desde Project Settings -> API.

## Admin seed de desarrollo

| Campo    | Valor                 |
| -------- | --------------------- |
| Email    | `admin@fomistock.com` |
| Password | `Admin123!`           |
| Rol      | `A`                   |

## Estado funcional actual

- `usuario` participa en auth admin
- `producto` y subtablas participan tanto en catalogo publico como en inventario admin
- `cliente`, `venta` y `venta_producto` existen en base, pero todavia no forman parte de un flujo autenticado de cliente en frontend
- el pedido actual del catalogo es informativo y se cierra por WhatsApp; no persiste una venta final

## RLS

RLS esta habilitado en las 9 tablas. Ver `docs/setup/rls-policies.md`.
