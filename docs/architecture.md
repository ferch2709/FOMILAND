# Arquitectura de Fomistock

Este documento describe el estado actual del workspace de la rama `FS-23-Catalogo-principal`.

## Que hace el sistema

Fomistock hoy tiene dos superficies principales:

- un catalogo publico para clientes
- un dashboard admin para inventario

El catalogo ya permite navegar productos, agregarlos al carrito, revisar un resumen de pedido y cerrar la conversacion por WhatsApp. El dashboard admin mantiene login, listado, alta, edicion y visibilidad de productos.

## Vista general

- `client/` contiene la app React con rutas publicas y admin.
- `server/` expone una API Express separada entre rutas publicas y rutas admin.
- `Supabase` cumple tres roles:
  - auth para admin
  - PostgreSQL para tablas de negocio
  - storage para imagenes

## Rutas y superficies

### Catalogo publico

- `/catalogo`
- `/catalogo/producto/:id`
- `/catalogo/pedido`
- `/cuenta/login` como punto de integracion para auth de cliente futuro

### Admin

- `/admin/login`
- `/admin/inventario`
- `/admin/inventario/crear`
- `/admin/inventario/:id/editar`

## Auth y clientes API

Ya no existe una sola capa global de auth.

### Frontend

- `AdminAuthProvider` y `useAdminAuth()` viven solo alrededor de `/admin`
- `CustomerSessionProvider` y `useCustomerSession()` viven alrededor de `/catalogo`
- `publicApi` consume endpoints publicos sin token
- `adminApi` adjunta la sesion de Supabase para admin
- `customerApi` queda reservado para la futura sesion del cliente

### Backend

- `/api/catalogo` es publico
- `/api/admin/auth/me` es solo admin
- `/api/productos` y `/api/storage` quedan detras de `requireAdminAuth`
- `resolveAuthenticatedActor` resuelve el actor autenticado desde el bearer token
- `requireAdminAuth` valida que el actor exista en `usuario` con rol `A`

## Flujo del catalogo y pedido

1. El cliente navega el listado publico en `/catalogo`.
2. El frontend consulta `GET /api/catalogo` y `GET /api/catalogo/facetas`.
3. El usuario agrega productos al carrito.
4. El carrito se guarda en `localStorage`.
5. Desde el drawer pasa a `/catalogo/pedido`.
6. El resumen permite:
   - generar PDF
   - copiar mensaje
   - abrir WhatsApp con el pedido resumido
7. Si el cliente no esta autenticado, el sistema guarda el retorno pendiente y redirige a `/cuenta/login`.
8. El login real de cliente todavia no existe; la ruta solo deja lista la reanudacion del pedido.

## Flujo admin

1. El admin entra por `/admin/login`.
2. Supabase Auth crea la sesion.
3. `AdminAuthProvider` consulta `GET /api/admin/auth/me`.
4. Si el usuario tiene rol admin, React habilita las rutas bajo `/admin`.
5. Las pantallas de inventario consumen `/api/productos`.
6. El backend valida datos y delega persistencia multi-tabla a RPCs.

## Capas y responsabilidades

### Frontend

- `App.jsx`: separa shells de catalogo y admin.
- `context/AdminAuthContext.jsx`: auth admin.
- `context/CustomerSessionContext.jsx`: estado del cliente y redirect post-login.
- `pages/CatalogPage.jsx`: shell del catalogo, carrito y acciones de pedido.
- `pages/CatalogCheckoutPage.jsx`: resumen del pedido.
- `lib/checkout.js`: payload del pedido, PDF, texto copiable y WhatsApp.
- `pages/ProductListPage.jsx` y `pages/ProductFormPage.jsx`: inventario admin.

### Backend

- `routes/catalog.routes.js`: contrato publico del catalogo.
- `routes/auth.routes.js`: perfil admin autenticado.
- `routes/product.routes.js`: CRUD del inventario.
- `middleware/resolveAuthenticatedActor.js`: resuelve bearer token.
- `middleware/requireAdminAuth.js`: valida admin.
- `services/product.service.js`: resuelve producto, subtablas y URLs de imagen.

## Zonas delicadas

- Catalogo y checkout dependen de contratos publicos estables en `/api/catalogo`.
- Inventario depende de RPCs SQL para crear y editar productos.
- El auth de cliente esta preparado solo como costura; todavia no hay login real, perfil ni historial.
- El flujo de WhatsApp y PDF es informativo; no registra una venta final.
