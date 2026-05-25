# Diagramas

## Arquitectura general

```text
Cliente o admin
`- Navegador
   `- Frontend React + Vite
      |- Catalogo publico
      |  |- publicApi
      |  `- CustomerSessionProvider
      `- Dashboard admin
         |- Supabase Auth
         `- adminApi
            `- API Express
               |- /api/catalogo
               |- /api/admin/auth
               |- /api/productos
               |- /api/storage
               |- Supabase Postgres
               |  |- usuario
               |  |- producto
               |  `- subtablas
               `- Supabase Storage
                  `- bucket productos
```

## Flujo de autenticacion admin

```text
Usuario admin
`- LoginPage
   `- Supabase Auth
      `- Devuelve sesion
         `- AdminAuthProvider
            `- Llama GET /api/admin/auth/me
               `- requireAdminAuth
                  |- resolveAuthenticatedActor valida token
                  `- verifica rol A en tabla usuario
                     `- AuthGuard habilita /admin
```

## Flujo del catalogo y pedido

```text
CatalogPage
|- GET /api/catalogo
|- localStorage guarda carrito y nota
`- CatalogCartDrawer
   `- Procesar pedido
      |- si no hay sesion cliente
      |  `- /cuenta/login con redirect a /catalogo/pedido
      `- si hay sesion o despues del handoff
         `- CatalogCheckoutPage
            |- Genera PDF
            |- Copia mensaje
            `- Abre WhatsApp
```

## Flujo de inventario

```text
ProductListPage
`- adminApi
   `- GET /api/productos
      `- product.routes.js
         `- product.service.getProductos()
            |- consulta producto
            |- resuelve detalle por subtabla
            `- devuelve data + pagination
```

## Flujo de alta o edicion

```text
ProductFormPage
|- valida con Zod cliente
|- construye FormData
`- POST/PUT /api/productos
   |- validacion servidor
   |- RPC create/update_product_with_subtable
   `- si hay imagen
      `- storage.service sube al bucket productos
```
