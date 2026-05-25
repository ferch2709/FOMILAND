// Este archivo define las rutas para verificar la salud del servidor y la conexión a la base de datos.
//  La ruta raíz ('/') devuelve un mensaje simple indicando que el servidor está funcionando, mientras que la ruta '/db'
// intenta realizar una consulta a la base de datos para confirmar que la conexión es exitosa.
// Si hay algún error al conectarse a la base de datos, se maneja adecuadamente y se devuelve un error con el estado 500.

const express = require('express');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Estado del servidor
 *     security: []
 *     responses:
 *       200:
 *         description: Servidor activo
 */
router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is running',
  });
});

/**
 * @swagger
 * /api/health/db:
 *   get:
 *     tags: [Health]
 *     summary: Verifica conexión a la base de datos
 *     security: []
 *     responses:
 *       200:
 *         description: Conexión exitosa
 *       500:
 *         description: Error de conexión
 */
router.get('/db', async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin.from('producto').select('*').limit(1);

    if (error) {
      error.status = 500;
      throw error;
    }

    res.json({
      status: 'ok',
      message: 'Database connection successful',
      data,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
