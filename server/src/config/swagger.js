const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Fomistock API',
      version: '1.0.0',
      description:
        'API del sistema de catálogo e inventario Fomiver. Requiere autenticación JWT de Supabase para los endpoints de administración.',
    },
    servers: [
      { url: 'https://fomiver.emilioaguirre.dev', description: 'Producción' },
      { url: 'http://localhost:3000', description: 'Desarrollo local' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT de Supabase Auth. Obtenlo desde el login de admin.',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Health', description: 'Estado del servidor' },
      { name: 'Auth', description: 'Autenticación de administrador' },
      { name: 'Productos', description: 'Gestión de inventario' },
      { name: 'Ventas', description: 'Registro y consulta de ventas' },
      { name: 'Clientes', description: 'Gestión de clientes' },
      { name: 'Adeudos', description: 'Consulta de adeudos pendientes' },
      { name: 'Dashboard', description: 'KPIs y estadísticas' },
      { name: 'Catálogo', description: 'Endpoints públicos del catálogo' },
      { name: 'Storage', description: 'Subida y eliminación de imágenes de productos' },
      { name: 'CustomerAuth', description: 'Registro de clientes' },
    ],
  },
  apis: [path.join(__dirname, '../routes/*.js')],
};

module.exports = swaggerJsdoc(options);
