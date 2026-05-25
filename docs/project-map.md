# Mapa del proyecto

## Estructura logica

```text
Fomistock/
|- client/
|  |- src/
|  |  |- components/      Componentes de catalogo, carrito e inventario
|  |  |- context/         Auth admin y sesion de cliente
|  |  |- layouts/         Shell del dashboard admin
|  |  |- lib/             API clients, checkout, auth placeholder y utilidades
|  |  |- pages/           Catalogo, checkout, login admin e inventario
|  |  |- schemas/         Validacion del lado cliente
|  |  |- App.jsx
|  |  `- main.jsx
|  |- vite.config.js
|  `- package.json
|- server/
|  |- src/
|  |  |- config/          Entorno y clientes de Supabase
|  |  |- middleware/      Auth admin, uploads y manejo de errores
|  |  |- routes/          Catalogo publico, auth admin, inventario y storage
|  |  |- schemas/         Validacion del lado servidor
|  |  |- services/        Logica de catalogo, inventario y storage
|  |  `- index.js
|  `- package.json
|- docs/
|  |- api/
|  |- architecture/
|  `- setup/
`- package.json
```

## Archivos para entender primero

- `README.md`: panorama general y comandos base.
- `client/src/App.jsx`: rutas publicas y admin.
- `client/src/context/AdminAuthContext.jsx`: auth del dashboard.
- `client/src/context/CustomerSessionContext.jsx`: placeholder de sesion del cliente.
- `client/src/pages/CatalogPage.jsx`: shell del catalogo.
- `client/src/pages/CatalogCheckoutPage.jsx`: resumen y salida por WhatsApp.
- `client/src/lib/checkout.js`: ticket PDF y mensaje del pedido.
- `server/src/index.js`: composicion de la API.
- `server/src/routes/catalog.routes.js`: contrato del catalogo publico.
- `server/src/routes/product.routes.js`: inventario admin.
- `docs/architecture.md`: arquitectura actual.

## Dependencias entre modulos

- `App.jsx` depende de shells separados para catalogo y admin.
- `CatalogPage.jsx` depende de `publicApi`, `useCustomerSession` y `checkout.js`.
- `CatalogCheckoutPage.jsx` depende del carrito en contexto de ruta y del handoff a `/cuenta/login`.
- `AdminAuthContext.jsx` depende de `adminApi` y Supabase Auth.
- `api.js` separa `publicApi`, `adminApi` y `customerApi`.
- `catalog.routes.js` depende de `product.service.js`.
- `product.routes.js` y `storage.routes.js` dependen de `requireAdminAuth`.

## Donde tocar segun el cambio

- Cambio en catalogo publico:
  - `client/src/pages/CatalogPage.jsx`
  - `client/src/pages/CatalogListPage.jsx`
  - `client/src/pages/CatalogProductDetailPage.jsx`
  - `server/src/routes/catalog.routes.js`
- Cambio en checkout o WhatsApp:
  - `client/src/pages/CatalogCheckoutPage.jsx`
  - `client/src/components/CatalogCartDrawer.jsx`
  - `client/src/lib/checkout.js`
  - `client/src/lib/customerAuth.js`
- Cambio en auth admin:
  - `client/src/context/AdminAuthContext.jsx`
  - `client/src/components/AuthGuard.jsx`
  - `server/src/middleware/requireAdminAuth.js`
  - `server/src/routes/auth.routes.js`
- Cambio en costura de auth cliente:
  - `client/src/context/CustomerSessionContext.jsx`
  - `client/src/pages/CustomerAuthEntryPage.jsx`
  - `client/src/lib/customerAuth.js`
- Cambio en inventario:
  - `client/src/pages/ProductListPage.jsx`
  - `client/src/pages/ProductFormPage.jsx`
  - `server/src/routes/product.routes.js`
  - `server/src/services/product.service.js`
