# Fomistock

Sistema de catálogo público B2B e inventario para **Fomi de Veracruz** — tienda de foami, libros, material didáctico y mandiles al mayoreo.

Proyecto universitario UCC — 6to semestre, equipo de 5.

**Producción:** [fomiver.emilioaguirre.dev](https://fomiver.emilioaguirre.dev)

---

## Stack

| Capa          | Tecnología                                    |
| ------------- | --------------------------------------------- |
| Frontend      | React 19 + Vite + Tailwind CSS 3              |
| Backend       | Node.js 22 + Express (CommonJS)               |
| Base de datos | Supabase (PostgreSQL 17 + Auth + Storage)     |
| Deploy        | Vercel (frontend) — backend local en Sprint 4 |
| PDF           | `jspdf` + remisión personalizada              |
| Animaciones   | `motion/react` + `@number-flow/react`         |

---

## Superficies

### Catálogo público

| Ruta              | Descripción                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `/`               | Home con hero carousel, banners promocionales y categorías                                   |
| `/productos`      | Listado con búsqueda, filtros por tipo y facetas (tamaño, temporada, personaje, grado, etc.) |
| `/producto/:slug` | Detalle de producto con galería de imágenes                                                  |
| `/pedido`         | Resumen del carrito, generación de ticket PDF y cierre por WhatsApp                          |

### Dashboard admin

| Ruta                   | Descripción                                                                       |
| ---------------------- | --------------------------------------------------------------------------------- |
| `/admin/login`         | Login del administrador (Supabase Auth + rol `A`)                                 |
| `/admin`               | Dashboard con KPIs, gráfica de ventas, distribución por categoría y top productos |
| `/admin/inventario`    | Tabla de inventario con búsqueda, orden y toggle de visibilidad                   |
| `/admin/ventas`        | Registro y gestión de ventas, generación de remisión PDF                          |
| `/admin/adeudos`       | Control de adeudos de clientes con abonos                                         |
| `/admin/clientes`      | Directorio de clientes                                                            |
| `/admin/configuracion` | Configuración de cuenta del administrador                                         |

---

## Tipos de producto

| Código | Tipo       | Campos extra                                                                  |
| ------ | ---------- | ----------------------------------------------------------------------------- |
| `F`    | Foami      | tamaño, coloreado (impreso/aerografía), temporada, personaje, banderas de uso |
| `L`    | Libros     | tipo (apoyo/lectura), grado (K1–K3, 1°–6°), editorial                         |
| `D`    | Didácticos | tipo_didáctico                                                                |
| `M`    | Mandiles   | talla (CH/M/G/U)                                                              |

Cada tipo extiende la tabla `producto` mediante una subtabla (`foami`, `libro`, `didactico`, `mandil`). Las operaciones de creación y edición son atómicas via RPCs de PL/pgSQL (`create_product_with_subtable`, `update_product_with_subtable`).

---

## API

### Pública (`/api/catalogo`)

| Método | Ruta                    | Descripción                             |
| ------ | ----------------------- | --------------------------------------- |
| `GET`  | `/api/catalogo`         | Listado paginado con búsqueda y facetas |
| `GET`  | `/api/catalogo/:id`     | Detalle de producto con galería         |
| `GET`  | `/api/catalogo/facetas` | Valores disponibles de filtros por tipo |

### Auth de cliente (`/api/auth`, `/api/me`)

| Método | Ruta                 | Descripción                     |
| ------ | -------------------- | ------------------------------- |
| `POST` | `/api/auth/register` | Registro de cliente             |
| `GET`  | `/api/me/orders`     | Pedidos del cliente autenticado |

### Admin — requieren JWT con rol `A`

| Método   | Ruta                                   | Descripción                |
| -------- | -------------------------------------- | -------------------------- |
| `GET`    | `/api/admin/auth/me`                   | Perfil del admin           |
| `GET`    | `/api/productos`                       | Listado de inventario      |
| `GET`    | `/api/productos/:id`                   | Detalle de producto        |
| `POST`   | `/api/productos`                       | Crear producto             |
| `PUT`    | `/api/productos/:id`                   | Editar producto            |
| `PATCH`  | `/api/productos/:id/visibility`        | Toggle oculto/visible      |
| `POST`   | `/api/storage/productos/:id/imagen`    | Subir imagen               |
| `DELETE` | `/api/storage/productos/:id/imagen`    | Eliminar imagen            |
| `GET`    | `/api/ventas`                          | Listado de ventas          |
| `GET`    | `/api/ventas/:id`                      | Detalle de venta           |
| `POST`   | `/api/ventas`                          | Crear venta                |
| `PUT`    | `/api/ventas/:id`                      | Editar venta               |
| `DELETE` | `/api/ventas/:id`                      | Eliminar venta             |
| `POST`   | `/api/ventas/:id/abonos`               | Registrar abono            |
| `GET`    | `/api/clientes`                        | Listado de clientes        |
| `POST`   | `/api/clientes`                        | Crear cliente              |
| `PATCH`  | `/api/clientes/:id`                    | Editar cliente             |
| `POST`   | `/api/clientes/:id/password`           | Resetear contraseña        |
| `GET`    | `/api/adeudos`                         | Adeudos activos            |
| `GET`    | `/api/dashboard/kpis`                  | KPIs del dashboard         |
| `GET`    | `/api/dashboard/sales-timeseries`      | Serie temporal de ventas   |
| `GET`    | `/api/dashboard/category-distribution` | Distribución por categoría |
| `GET`    | `/api/dashboard/top-products`          | Top productos              |
| `GET`    | `/api/dashboard/critical-debts`        | Adeudos críticos           |

---

## Arquitectura

```
Fomistock/
├── client/                  # App React
│   └── src/
│       ├── components/      # UI reutilizable (ProductCard, ProductTable, drawers, etc.)
│       ├── components/admin/ # Componentes exclusivos del dashboard
│       ├── components/ui/   # Primitivos (Badge, Select, Skeleton, etc.)
│       ├── context/         # AdminAuthContext, CustomerSessionContext
│       ├── hooks/           # Hooks personalizados
│       ├── layouts/         # AdminLayout, shells
│       ├── lib/             # api.js, catalog.js, constants.js, remisionPdf.jsx, salePdf.js
│       ├── pages/           # Páginas del catálogo público
│       ├── pages/admin/     # Páginas del dashboard
│       └── schemas/         # Validación con Zod (productSchema, etc.)
├── server/                  # API Express
│   └── src/
│       ├── config/          # supabase.js, env.js
│       ├── middleware/      # requireAdminAuth, requireCustomerAuth, errorHandler
│       ├── routes/          # Un archivo por recurso
│       ├── schemas/         # Validación con Zod (server-side)
│       └── services/        # Lógica de negocio (product, venta, dashboard, etc.)
├── docs/                    # Documentación técnica adicional
├── CONTRIBUTING.md
└── package.json             # Scripts raíz con concurrently
```

**Clientes HTTP:** `publicApi` (sin token), `adminApi` (JWT admin), `customerApi` (JWT cliente).

**Auth:** Supabase Auth emite el JWT. El backend valida con `supabase.auth.getUser(token)` y comprueba `usuario.rol = 'A'` para rutas admin.

**Storage:** Supabase Storage bucket `productos`. Imágenes con soporte de galería ordenada (`producto_imagen` table, campo `orden`).

---

## Setup local

```bash
git clone https://github.com/Fomistock/Fomistock.git
cd Fomistock
nvm use
npm run install:all
cp .env.example .env
# completar variables en .env
npm run dev
```

Levanta el frontend en `http://localhost:5173` y el backend en `http://localhost:3000`.

---

## Variables de entorno

Archivo `.env` en la raíz del monorepo. Vite toma variables con prefijo `VITE_` y también `SUPABASE_*` (configurado en `client/vite.config.js`).

| Variable                    | Uso                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `SUPABASE_URL`              | URL del proyecto Supabase                                                          |
| `SUPABASE_ANON_KEY`         | Clave pública (frontend + backend)                                                 |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave privada solo para el backend                                                 |
| `PORT`                      | Puerto del servidor Express (default `3000`)                                       |
| `CLIENT_URL`                | URL del frontend permitida por CORS                                                |
| `VITE_WHATSAPP_NUMBER`      | Número para abrir WhatsApp desde el checkout (formato internacional, solo dígitos) |

---

## Scripts

| Comando                         | Descripción                      |
| ------------------------------- | -------------------------------- |
| `npm run dev`                   | Frontend + backend en paralelo   |
| `npm run dev:client`            | Solo Vite                        |
| `npm run dev:server`            | Solo Express                     |
| `npm run lint`                  | ESLint (Airbnb + Prettier)       |
| `npm run lint:fix`              | Corrige problemas de ESLint      |
| `npm run format`                | Formatea con Prettier            |
| `npm run format:check`          | Verifica formato (usado en CI)   |
| `npm --prefix client run build` | Build de producción del frontend |

---

## Workflow Git

- **Ramas:** `FS-{número}-{descripción-kebab}` (ej. `FS-42-nueva-venta`)
- **Commits:** Conventional commits con scope opcional (`feat(auth): ...`). Solo título, sin body.
- **PRs:** feature branch → `development` → `main`. 1 reviewer requerido; admins pueden bypass para demos.
- **CI:** GitHub Actions en PRs — lint + format:check + build.

Ver [CONTRIBUTING.md](CONTRIBUTING.md) para detalle completo.

---

## Equipo

| Nombre              | GitHub                                               |
| ------------------- | ---------------------------------------------------- |
| Emilio Aguirre      | [@emiliioaguirre](https://github.com/emiliioaguirre) |
| Balam Silva         | [@BalamEduardo](https://github.com/BalamEduardo)     |
| Gerardo Chelius     | [@G-Chelius-A](https://github.com/G-Chelius-A)       |
| Alejandro Ronquillo | [@Tronquillo](https://github.com/Tronquillo)         |
| Fernando Gutiérrez  | —                                                    |
