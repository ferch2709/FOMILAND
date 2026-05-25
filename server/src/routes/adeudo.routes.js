const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { getAdeudos } = require('../services/adeudo.service');

const router = express.Router();

/**
 * @swagger
 * /api/adeudos:
 *   get:
 *     tags: [Adeudos]
 *     summary: Listar clientes con adeudos pendientes
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Buscar por nombre de cliente
 *     responses:
 *       200:
 *         description: Lista de clientes con saldo pendiente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_cliente: { type: integer }
 *                       nombre: { type: string }
 *                       saldo_pendiente: { type: number }
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : undefined;
    const data = await getAdeudos({ q: q || undefined });
    res.json({ data });
  }),
);

module.exports = router;
