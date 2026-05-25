const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

/**
 * @swagger
 * /api/admin/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener datos del admin autenticado
 *     responses:
 *       200:
 *         description: Datos del usuario admin
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     id_usuario: { type: integer }
 *                     correo: { type: string, format: email }
 *                     nombre: { type: string, nullable: true }
 *                     rol: { type: string, enum: [A] }
 *       401:
 *         description: Token inválido o ausente
 */
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    res.json({
      data: {
        id_usuario: req.admin.id_usuario,
        correo: req.admin.correo,
        nombre: req.admin.nombre,
        rol: req.admin.rol,
      },
    });
  }),
);

module.exports = router;
