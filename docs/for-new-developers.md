# Onboarding tecnico

## Que debes entender primero

Fomistock ya no es solo un dashboard de inventario. Hoy tiene:

- un catalogo publico para cliente
- un dashboard admin para operacion interna

La forma mas rapida de entender el repo es seguir primero el flujo publico y luego el flujo admin.

## Recorrido recomendado

1. Leer `README.md` y `docs/architecture.md`.
2. Abrir `client/src/App.jsx` para ver las dos superficies.
3. Seguir el catalogo:
   - `client/src/pages/CatalogPage.jsx`
   - `client/src/pages/CatalogListPage.jsx`
   - `client/src/pages/CatalogProductDetailPage.jsx`
   - `client/src/pages/CatalogCheckoutPage.jsx`
   - `client/src/lib/checkout.js`
4. Revisar la costura de auth cliente:
   - `client/src/context/CustomerSessionContext.jsx`
   - `client/src/lib/customerAuth.js`
   - `client/src/pages/CustomerAuthEntryPage.jsx`
5. Revisar auth admin:
   - `client/src/context/AdminAuthContext.jsx`
   - `client/src/components/AuthGuard.jsx`
6. Cambiar al backend:
   - `server/src/index.js`
   - `server/src/routes/catalog.routes.js`
   - `server/src/routes/auth.routes.js`
   - `server/src/routes/product.routes.js`
   - `server/src/services/product.service.js`
7. Terminar con `docs/setup/*.md` si vas a tocar Supabase.

## Modelo mental del producto

- Existe una tabla base `producto`.
- El tipo define si tambien existe fila en `foami`, `libro` o `didactico`.
- El catalogo publico solo consume productos visibles.
- El dashboard admin consume inventario completo y operaciones protegidas.
- El pedido del cliente hoy no registra venta; genera un resumen para cerrar por WhatsApp.

## Auth actual

### Admin

- login real con Supabase Auth
- verificacion de rol admin en backend
- rutas protegidas bajo `/admin`

### Cliente

- no existe login real todavia
- si el usuario intenta procesar pedido sin sesion, el sistema guarda el retorno pendiente
- `/cuenta/login` queda listo para conectar auth futuro y reanudar `/catalogo/pedido`

## Como correrlo localmente

- usa la version de Node indicada en `.nvmrc`
- instala dependencias con `npm run install:all`
- completa el `.env` raiz
- levanta todo con `npm run dev`

Servicios:

- frontend: `http://localhost:5173`
- backend: `http://localhost:3000`

## Reglas practicas para tocar codigo

- si tocas catalogo, revisa tambien `docs/api/catalog.md`
- si tocas auth admin, valida `GET /api/admin/auth/me`
- si tocas checkout, valida persistencia de carrito, nota y WhatsApp
- si tocas inventario, revisa schemas cliente y servidor
- si cambias rutas, variables o contratos HTTP, actualiza `README.md` y `docs/`

## Riesgos comunes

- asumir que el auth de cliente ya existe
- mezclar rutas admin con rutas publicas
- romper contratos compartidos del catalogo
- olvidar que el pedido actual es informativo, no una venta persistida
- cambiar nombres de campos sin alinear frontend, backend y RPCs
