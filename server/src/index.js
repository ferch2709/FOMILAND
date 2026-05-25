const path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
});

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const catalogRoutes = require('./routes/catalog.routes');
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const ventaRoutes = require('./routes/venta.routes');
const clienteRoutes = require('./routes/cliente.routes');
const adeudoRoutes = require('./routes/adeudo.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const storageRoutes = require('./routes/storage.routes');
const customerAuthRoutes = require('./routes/customerAuth.routes');
const customerRoutes = require('./routes/customer.routes');
const requireAdminAuth = require('./middleware/requireAdminAuth');
const requireCustomerAuth = require('./middleware/requireCustomerAuth');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

const app = express();

// API pequena orientada al dashboard admin. El frontend consume contratos HTTP estables
// y el backend encapsula permisos, validacion y acceso a Supabase.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan('dev'));
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/docs-spec', (_req, res) => res.json(swaggerSpec));
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, { swaggerUrl: '/api/docs-spec' }),
);

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'fomistock-server',
    port: env.port,
    frontendUrl: env.clientUrl,
    apiBase: '/api',
    message: 'Backend activo. El frontend de desarrollo corre por separado en CLIENT_URL.',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/catalogo', catalogRoutes);
app.use('/api/auth', customerAuthRoutes);
app.use('/api/me', requireCustomerAuth, customerRoutes);
app.use('/api/admin/auth', requireAdminAuth, authRoutes);
app.use('/api/productos', requireAdminAuth, productRoutes);
app.use('/api/storage', requireAdminAuth, storageRoutes);
app.use('/api/ventas', requireAdminAuth, ventaRoutes);
app.use('/api/clientes', requireAdminAuth, clienteRoutes);
app.use('/api/adeudos', requireAdminAuth, adeudoRoutes);
app.use('/api/dashboard', requireAdminAuth, dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    process.stdout.write(`Server running on port ${env.port}\n`);
  });
}

module.exports = app;
